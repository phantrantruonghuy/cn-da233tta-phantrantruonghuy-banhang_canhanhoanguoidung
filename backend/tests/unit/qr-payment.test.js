const mockOrderRepository = {
    createWithItems: jest.fn(),
    findById: jest.fn(),
    findByIdOrCode: jest.fn(),
    findByCodeOrPhone: jest.fn(),
    findByUserId: jest.fn(),
    findAll: jest.fn(),
    updateStatus: jest.fn(),
    confirmPayment: jest.fn(),
    expireStaleQrOrders: jest.fn()
};

jest.mock('../../src/repositories/order.repository', () => mockOrderRepository);

const orderService = require('../../src/services/order.service');
const { ORDER_STATUS, PAYMENT_STATUS, MESSAGES } = require('../../src/constants');
const {
    crc16Ccitt,
    buildDynamicVietQrPayload,
    generateOrderVietQr
} = require('../../src/utils/vietqr.util');

describe('QR Payment & Order Lifecycle Logic', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockOrderRepository.expireStaleQrOrders.mockResolvedValue(0);
    });

    test('tạo đơn hàng QR (momo) khởi tạo status=pending và paymentStatus=unpaid', async () => {
        mockOrderRepository.createWithItems.mockImplementation(async (orderData) => ({
            id: 201,
            ...orderData
        }));

        const order = await orderService.createOrder({
            customer: { name: 'Nguyen Van A', phone: '0901234567', address: 'TP.HCM' },
            items: [{ productId: 1, name: 'iPhone 15', price: 20000000, quantity: 1 }],
            paymentMethod: 'momo'
        }, 7);

        expect(mockOrderRepository.createWithItems).toHaveBeenCalledWith(
            expect.objectContaining({
                paymentMethod: 'momo',
                paymentStatus: PAYMENT_STATUS.UNPAID,
                status: ORDER_STATUS.PENDING
            }),
            expect.any(Array)
        );
        expect(order.paymentStatus).toBe(PAYMENT_STATUS.UNPAID);
        expect(order.status).toBe(ORDER_STATUS.PENDING);
    });

    test('khách hàng xác nhận chuyển khoản QR thành công -> cập nhật paid & completed', async () => {
        const freshOrder = {
            id: 201,
            code: 'TGDD123456',
            userId: 7,
            paymentMethod: 'momo',
            paymentStatus: PAYMENT_STATUS.UNPAID,
            status: ORDER_STATUS.PENDING,
            note: '',
            createdAt: new Date().toISOString()
        };
        mockOrderRepository.findByIdOrCode.mockResolvedValue(freshOrder);
        mockOrderRepository.confirmPayment.mockResolvedValue({
            ...freshOrder,
            paymentStatus: PAYMENT_STATUS.PAID,
            status: ORDER_STATUS.COMPLETED
        });

        const result = await orderService.confirmQrPayment('TGDD123456', {
            actor: 'customer',
            userId: 7,
            orderCode: 'TGDD123456'
        });

        expect(mockOrderRepository.confirmPayment).toHaveBeenCalledWith(
            201,
            expect.objectContaining({
                paymentStatus: PAYMENT_STATUS.PAID,
                status: ORDER_STATUS.COMPLETED,
                note: expect.stringContaining('MOMO')
            })
        );
        expect(result.alreadyPaid).toBe(false);
        expect(result.order.status).toBe(ORDER_STATUS.COMPLETED);
        expect(result.order.paymentStatus).toBe(PAYMENT_STATUS.PAID);
    });

    test('từ chối xác nhận QR với lỗi 403 nếu không phải chủ đơn hàng', async () => {
        mockOrderRepository.findByIdOrCode.mockResolvedValue({
            id: 201,
            code: 'TGDD123456',
            userId: 7,
            paymentMethod: 'banking',
            paymentStatus: PAYMENT_STATUS.UNPAID,
            status: ORDER_STATUS.PENDING,
            createdAt: new Date().toISOString()
        });

        await expect(orderService.confirmQrPayment(201, {
            actor: 'customer',
            userId: 99
        })).rejects.toMatchObject({
            statusCode: 403
        });

        expect(mockOrderRepository.confirmPayment).not.toHaveBeenCalled();
    });

    test('từ chối xác nhận QR nếu đơn hàng dùng COD', async () => {
        mockOrderRepository.findByIdOrCode.mockResolvedValue({
            id: 202,
            code: 'TGDD999999',
            userId: 7,
            paymentMethod: 'cod',
            paymentStatus: PAYMENT_STATUS.UNPAID,
            status: ORDER_STATUS.PENDING,
            createdAt: new Date().toISOString()
        });

        await expect(orderService.confirmQrPayment(202, {
            actor: 'customer',
            userId: 7
        })).rejects.toMatchObject({
            statusCode: 400
        });
    });

    test('tự động hủy đơn & hoàn kho khi quá hạn thanh toán QR 15 phút', async () => {
        const expiredTime = new Date(Date.now() - 16 * 60 * 1000).toISOString();
        const expiredOrder = {
            id: 203,
            code: 'TGDD888888',
            userId: 7,
            paymentMethod: 'banking',
            paymentStatus: PAYMENT_STATUS.UNPAID,
            status: ORDER_STATUS.PENDING,
            note: '',
            createdAt: expiredTime
        };
        mockOrderRepository.findByIdOrCode.mockResolvedValue(expiredOrder);
        mockOrderRepository.updateStatus.mockResolvedValue({
            ...expiredOrder,
            status: ORDER_STATUS.CANCELLED
        });

        await expect(orderService.confirmQrPayment('TGDD888888', {
            actor: 'customer',
            userId: 7
        })).rejects.toThrow(MESSAGES.ORDER.PAYMENT_EXPIRED);

        expect(mockOrderRepository.updateStatus).toHaveBeenCalledWith(
            203,
            ORDER_STATUS.CANCELLED,
            expect.objectContaining({
                note: expect.stringContaining('quá hạn thanh toán QR')
            })
        );
        expect(mockOrderRepository.confirmPayment).not.toHaveBeenCalled();
    });

    test('trả về alreadyPaid=true (idempotent) nếu đơn đã thanh toán hoàn thành trước đó', async () => {
        mockOrderRepository.findByIdOrCode.mockResolvedValue({
            id: 204,
            code: 'TGDD777777',
            userId: 7,
            paymentMethod: 'momo',
            paymentStatus: PAYMENT_STATUS.PAID,
            status: ORDER_STATUS.COMPLETED,
            createdAt: new Date().toISOString()
        });

        const result = await orderService.confirmQrPayment(204, {
            actor: 'customer',
            userId: 7
        });

        expect(result.alreadyPaid).toBe(true);
        expect(mockOrderRepository.confirmPayment).not.toHaveBeenCalled();
    });

    test('admin xác nhận đã nhận tiền QR -> chuyển sang paid & completed', async () => {
        const order = {
            id: 205,
            code: 'TGDD666666',
            userId: 7,
            paymentMethod: 'banking',
            paymentStatus: PAYMENT_STATUS.UNPAID,
            status: ORDER_STATUS.PENDING,
            note: '',
            createdAt: new Date().toISOString()
        };
        mockOrderRepository.findByIdOrCode.mockResolvedValue(order);
        mockOrderRepository.confirmPayment.mockResolvedValue({
            ...order,
            paymentStatus: PAYMENT_STATUS.PAID,
            status: ORDER_STATUS.COMPLETED
        });

        const result = await orderService.confirmQrPayment(205, {
            actor: 'admin',
            userId: 1
        });

        expect(mockOrderRepository.confirmPayment).toHaveBeenCalledWith(
            205,
            expect.objectContaining({
                paymentStatus: PAYMENT_STATUS.PAID,
                status: ORDER_STATUS.COMPLETED,
                note: expect.stringContaining('Admin xác nhận')
            })
        );
        expect(result.order.status).toBe(ORDER_STATUS.COMPLETED);
    });

    test('getPaymentStatus trả về trạng thái chờ và tự động đánh dấu hết hạn khi quá 15 phút', async () => {
        const fresh = {
            id: 206,
            code: 'TGDD555555',
            paymentMethod: 'momo',
            paymentStatus: PAYMENT_STATUS.UNPAID,
            status: ORDER_STATUS.PENDING,
            total: 10000000,
            createdAt: new Date().toISOString()
        };
        mockOrderRepository.findByIdOrCode.mockResolvedValueOnce(fresh);

        const freshStatus = await orderService.getPaymentStatus('TGDD555555');
        expect(freshStatus.isQrPayment).toBe(true);
        expect(freshStatus.isPaid).toBe(false);
        expect(freshStatus.isExpired).toBe(false);
        expect(freshStatus.remainingSeconds).toBeGreaterThan(0);

        const stale = {
            ...fresh,
            createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString()
        };
        mockOrderRepository.findByIdOrCode.mockResolvedValueOnce(stale);
        mockOrderRepository.updateStatus.mockResolvedValueOnce({
            ...stale,
            status: ORDER_STATUS.CANCELLED
        });

        const expiredStatus = await orderService.getPaymentStatus('TGDD555555');
        expect(expiredStatus.status).toBe(ORDER_STATUS.CANCELLED);
        expect(expiredStatus.isExpired).toBe(true);
        expect(expiredStatus.remainingSeconds).toBe(0);
    });

    test('không cho phép khách hàng tự hủy đơn đã thanh toán thành công', async () => {
        mockOrderRepository.findById.mockResolvedValue({
            id: 207,
            userId: 7,
            paymentMethod: 'momo',
            paymentStatus: PAYMENT_STATUS.PAID,
            status: ORDER_STATUS.PENDING
        });

        await expect(orderService.cancelOrder(207, 7, 'Đổi ý'))
            .rejects.toThrow('Đơn hàng đã thanh toán thành công, không thể tự hủy');
        expect(mockOrderRepository.updateStatus).not.toHaveBeenCalled();
    });

    test('thuật toán EMVCo VietQR TLV + CRC-16 khớp chính xác mã QR tĩnh của chủ tài khoản', () => {
        const staticQr = '00020101021138540010A00000072701240006971025011009611571020208QRIBFTTA53037045802VN62190515MOMOW2W855439676304AC2C';
        const computed = crc16Ccitt(staticQr.slice(0, -4));
        expect(computed).toBe('AC2C');
    });

    test('sinh chuỗi VietQR động gắn đúng tài khoản 0961157102, số tiền và mã đơn hàng', async () => {
        const payload = buildDynamicVietQrPayload({
            amount: 24990000,
            description: 'TT TGDD12345678'
        });

        expect(payload.startsWith('000201010212')).toBe(true);
        expect(payload).toContain('97102501100961157102');
        expect(payload).toContain('5303704');
        expect(payload).toContain('540824990000');
        expect(payload).toContain('0515MOMOW2W85543967');
        expect(payload).toContain('0815TT TGDD12345678');

        const crcInPayload = payload.slice(-4);
        const recomputed = crc16Ccitt(payload.slice(0, -4));
        expect(crcInPayload).toBe(recomputed);

        const qrResult = await generateOrderVietQr({
            amount: 24990000,
            orderCode: 'TGDD12345678',
            paymentMethod: 'momo'
        });
        expect(qrResult.qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
        expect(qrResult.accountNumber).toBe('0961157102');
        expect(qrResult.accountName).toBe('PHAN TRAN TRUONG HUY');
        expect(qrResult.amount).toBe(24990000);
    });
});
