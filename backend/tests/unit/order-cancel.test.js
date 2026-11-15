const mockOrderRepository = {
    findById: jest.fn(),
    updateStatus: jest.fn()
};

jest.mock('../../src/repositories/order.repository', () => mockOrderRepository);

const orderService = require('../../src/services/order.service');
const { ORDER_STATUS } = require('../../src/constants');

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
