const mockOrderRepository = {
    findById: jest.fn(),
    findByIdOrCode: jest.fn(),
    updateStatus: jest.fn(),
    createCustomerNotification: jest.fn()
};

jest.mock('../../src/repositories/order.repository', () => mockOrderRepository);

const orderService = require('../../src/services/order.service');
const notificationEventService = require('../../src/services/notification-event.service');
const { ORDER_STATUS, PAYMENT_STATUS } = require('../../src/constants');

describe('OrderService.cancelOrder', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('cho phép chủ đơn hàng hủy khi đơn đang ở trạng thái pending và ghi nhận lý do', async () => {
        mockOrderRepository.findById.mockResolvedValue({
            id: 101,
            userId: 7,
            status: ORDER_STATUS.PENDING,
            note: ''
        });
        mockOrderRepository.updateStatus.mockResolvedValue({
            id: 101,
            status: ORDER_STATUS.CANCELLED
        });

        const result = await orderService.cancelOrder(101, 7, 'Đặt nhầm sản phẩm');

        expect(mockOrderRepository.updateStatus).toHaveBeenCalledWith(
            101,
            ORDER_STATUS.CANCELLED,
            { note: 'Khách hàng hủy: Đặt nhầm sản phẩm' }
        );
        expect(result.status).toBe(ORDER_STATUS.CANCELLED);
    });

    test('từ chối với lỗi 403 nếu người dùng không phải chủ đơn hàng', async () => {
        mockOrderRepository.findById.mockResolvedValue({
            id: 101,
            userId: 7,
            status: ORDER_STATUS.PENDING
        });

        await expect(orderService.cancelOrder(101, 99, 'Hủy nhầm'))
            .rejects.toMatchObject({
                message: 'Bạn không có quyền hủy đơn hàng này',
                statusCode: 403
            });

        expect(mockOrderRepository.updateStatus).not.toHaveBeenCalled();
    });

    test('từ chối nếu đơn hàng không còn ở trạng thái pending', async () => {
        mockOrderRepository.findById.mockResolvedValue({
            id: 102,
            userId: 7,
            status: ORDER_STATUS.SHIPPING
        });

        await expect(orderService.cancelOrder(102, 7, 'Không muốn mua nữa'))
            .rejects.toThrow('Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận');

        expect(mockOrderRepository.updateStatus).not.toHaveBeenCalled();
    });
});

describe('Admin Order State Machine & Refund-Cancel (Phương án B)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockOrderRepository.createCustomerNotification.mockResolvedValue({ id: 1 });
    });

    test('CHẶN Admin hủy trực tiếp đơn hàng đã thanh toán qua updateOrderStatus', async () => {
        mockOrderRepository.findById.mockResolvedValue({
            id: 501,
            code: 'THT8493481069',
            status: ORDER_STATUS.PROCESSING,
            paymentStatus: PAYMENT_STATUS.PAID,
            total: 2000
        });

        await expect(orderService.updateOrderStatus(501, ORDER_STATUS.CANCELLED))
            .rejects.toMatchObject({
                statusCode: 400,
                message: expect.stringContaining('Hủy & Xác nhận hoàn tiền')
            });

        expect(mockOrderRepository.updateStatus).not.toHaveBeenCalled();
    });

    test('CHẶN Admin lùi trạng thái ngược (processing -> pending) hoặc nhảy cóc (pending -> completed)', async () => {
        mockOrderRepository.findById.mockResolvedValueOnce({
            id: 502,
            status: ORDER_STATUS.PROCESSING,
            paymentStatus: PAYMENT_STATUS.PAID
        });
        await expect(orderService.updateOrderStatus(502, ORDER_STATUS.PENDING))
            .rejects.toMatchObject({ statusCode: 400 });

        mockOrderRepository.findById.mockResolvedValueOnce({
            id: 503,
            status: ORDER_STATUS.PENDING,
            paymentStatus: PAYMENT_STATUS.UNPAID
        });
        await expect(orderService.updateOrderStatus(503, ORDER_STATUS.COMPLETED))
            .rejects.toMatchObject({ statusCode: 400 });

        expect(mockOrderRepository.updateStatus).not.toHaveBeenCalled();
    });

    test('CHẶN Admin thay đổi trạng thái đơn đã Hoàn thành hoặc Đã hủy', async () => {
        mockOrderRepository.findById.mockResolvedValueOnce({
            id: 504,
            status: ORDER_STATUS.COMPLETED,
            paymentStatus: PAYMENT_STATUS.PAID
        });
        await expect(orderService.updateOrderStatus(504, ORDER_STATUS.CANCELLED))
            .rejects.toMatchObject({ statusCode: 400 });

        mockOrderRepository.findById.mockResolvedValueOnce({
            id: 505,
            status: ORDER_STATUS.CANCELLED,
            paymentStatus: PAYMENT_STATUS.REFUNDED
        });
        await expect(orderService.updateOrderStatus(505, ORDER_STATUS.PROCESSING))
            .rejects.toMatchObject({ statusCode: 400 });
    });

    test('CHO PHÉP Admin chuyển đơn đã thanh toán theo đúng luồng 1 chiều processing -> shipping -> completed', async () => {
        mockOrderRepository.findById.mockResolvedValueOnce({
            id: 506,
            code: 'THT506',
            status: ORDER_STATUS.PROCESSING,
            paymentStatus: PAYMENT_STATUS.PAID
        });
        mockOrderRepository.updateStatus.mockResolvedValueOnce({
            id: 506,
            code: 'THT506',
            status: ORDER_STATUS.SHIPPING,
            paymentStatus: PAYMENT_STATUS.PAID
        });

        const shipped = await orderService.updateOrderStatus(506, ORDER_STATUS.SHIPPING);
        expect(shipped.status).toBe(ORDER_STATUS.SHIPPING);

        mockOrderRepository.findById.mockResolvedValueOnce({
            id: 506,
            code: 'THT506',
            status: ORDER_STATUS.SHIPPING,
            paymentStatus: PAYMENT_STATUS.PAID
        });
        mockOrderRepository.updateStatus.mockResolvedValueOnce({
            id: 506,
            code: 'THT506',
            status: ORDER_STATUS.COMPLETED,
            paymentStatus: PAYMENT_STATUS.PAID
        });

        const done = await orderService.updateOrderStatus(506, ORDER_STATUS.COMPLETED);
        expect(done.status).toBe(ORDER_STATUS.COMPLETED);
    });

    test('refundAndCancelPaidOrder từ chối nếu thiếu lý do, thiếu mã GD hoàn tiền, đơn chưa paid hoặc đã giao hàng', async () => {
        // Chưa thanh toán
        mockOrderRepository.findByIdOrCode.mockResolvedValueOnce({
            id: 510,
            status: ORDER_STATUS.PROCESSING,
            paymentStatus: PAYMENT_STATUS.UNPAID
        });
        await expect(orderService.refundAndCancelPaidOrder(510, {
            reason: 'Hết hàng đột xuất',
            refundTransactionRef: 'FT123456'
        })).rejects.toMatchObject({ statusCode: 400 });

        // Đang giao hàng
        mockOrderRepository.findByIdOrCode.mockResolvedValueOnce({
            id: 511,
            status: ORDER_STATUS.SHIPPING,
            paymentStatus: PAYMENT_STATUS.PAID
        });
        await expect(orderService.refundAndCancelPaidOrder(511, {
            reason: 'Khách yêu cầu hủy',
            refundTransactionRef: 'FT123456'
        })).rejects.toMatchObject({ statusCode: 400 });

        // Thiếu mã GD chuyển hoàn
        mockOrderRepository.findByIdOrCode.mockResolvedValueOnce({
            id: 512,
            status: ORDER_STATUS.PROCESSING,
            paymentStatus: PAYMENT_STATUS.PAID
        });
        await expect(orderService.refundAndCancelPaidOrder(512, {
            reason: 'Khách yêu cầu hủy đơn',
            refundTransactionRef: ''
        })).rejects.toMatchObject({ statusCode: 400 });

        expect(mockOrderRepository.updateStatus).not.toHaveBeenCalled();
    });

    test('refundAndCancelPaidOrder thành công với đơn paid + processing kèm lý do & mã GD hoàn tiền, phát SSE và thông báo khách', async () => {
        const emitSpy = jest.spyOn(notificationEventService, 'emitAdminEvent');
        mockOrderRepository.findByIdOrCode.mockResolvedValue({
            id: 520,
            code: 'THT8493481069',
            userId: 9,
            customerName: 'Huy Trường',
            total: 2000,
            status: ORDER_STATUS.PROCESSING,
            paymentStatus: PAYMENT_STATUS.PAID,
            note: 'Webhook [MBBANK]'
        });
        mockOrderRepository.updateStatus.mockResolvedValue({
            id: 520,
            code: 'THT8493481069',
            userId: 9,
            customerName: 'Huy Trường',
            total: 2000,
            status: ORDER_STATUS.CANCELLED,
            paymentStatus: PAYMENT_STATUS.REFUNDED
        });

        const result = await orderService.refundAndCancelPaidOrder(520, {
            reason: 'Khách liên hệ đổi ý trước khi giao hàng',
            refundTransactionRef: 'FT26343998877',
            adminUser: { email: 'truonghuyy2005@gmail.com' }
        });

        expect(mockOrderRepository.updateStatus).toHaveBeenCalledWith(
            520,
            ORDER_STATUS.CANCELLED,
            expect.objectContaining({
                paymentStatus: PAYMENT_STATUS.REFUNDED,
                note: expect.stringContaining('Mã GD hoàn tiền: FT26343998877')
            })
        );
        expect(result.status).toBe(ORDER_STATUS.CANCELLED);
        expect(result.paymentStatus).toBe(PAYMENT_STATUS.REFUNDED);
        expect(emitSpy).toHaveBeenCalledWith('order_cancelled', expect.objectContaining({
            orderCode: 'THT8493481069',
            refundTransactionRef: 'FT26343998877',
            source: 'admin_refund'
        }));
        expect(mockOrderRepository.createCustomerNotification).toHaveBeenCalledWith(
            expect.objectContaining({
                userId: 9,
                title: expect.stringContaining('THT8493481069'),
                content: expect.stringContaining('FT26343998877')
            })
        );
        emitSpy.mockRestore();
    });
});
