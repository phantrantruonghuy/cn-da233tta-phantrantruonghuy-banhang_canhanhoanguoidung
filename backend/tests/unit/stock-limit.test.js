const mockTransaction = {
    LOCK: { UPDATE: 'UPDATE' },
    commit: jest.fn(),
    rollback: jest.fn()
};

const mockModels = {
    Product: {
        findByPk: jest.fn(),
        findOne: jest.fn()
    },
    Accessory: {
        findByPk: jest.fn(),
        findOne: jest.fn()
    },
    CartItem: {
        findAll: jest.fn(),
        findOne: jest.fn(),
        create: jest.fn(),
        destroy: jest.fn()
    },
    Order: {
        create: jest.fn(),
        findByPk: jest.fn()
    },
    OrderItem: {
        bulkCreate: jest.fn()
    },
    sequelize: {
        transaction: jest.fn(async () => mockTransaction)
    }
};

jest.mock('../../src/models', () => mockModels);

const cartController = require('../../src/controllers/cart.controller');
const orderRepository = require('../../src/repositories/order.repository');

describe('Stock Limit Enforcement (stock = 20)', () => {
    let mockRes;
    let mockNext;

    beforeEach(() => {
        jest.clearAllMocks();
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };
        mockNext = jest.fn();
    });

    describe('CartController.addItem', () => {
        test('từ chối khi thêm 21 sản phẩm vào giỏ lúc tồn kho chỉ còn 20', async () => {
            mockModels.Product.findByPk.mockResolvedValue({
                id: 1,
                name: 'iPhone 15 Pro',
                stock: 20,
                isActive: true
            });
            mockModels.CartItem.findOne.mockResolvedValue(null);

            const req = {
                user: { id: 10 },
                body: { productId: 1, quantity: 21 }
            };

            await cartController.addItem(req, mockRes, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    message: expect.stringContaining('chỉ còn 20 sản phẩm trong kho')
                })
            );
            expect(mockModels.CartItem.create).not.toHaveBeenCalled();
        });

        test('từ chối khi giỏ đã có 15 sản phẩm và thêm tiếp 6 sản phẩm (tổng 21 > 20)', async () => {
            mockModels.Product.findByPk.mockResolvedValue({
                id: 1,
                name: 'iPhone 15 Pro',
                stock: 20,
                isActive: true
            });
            const existingItem = { quantity: 15, save: jest.fn() };
            mockModels.CartItem.findOne.mockResolvedValue(existingItem);

            const req = {
                user: { id: 10 },
                body: { productId: 1, quantity: 6 }
            };

            await cartController.addItem(req, mockRes, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(existingItem.save).not.toHaveBeenCalled();
        });

        test('cho phép thêm đủ 20 sản phẩm khi tồn kho còn 20', async () => {
            mockModels.Product.findByPk.mockResolvedValue({
                id: 1,
                name: 'iPhone 15 Pro',
                stock: 20,
                isActive: true
            });
            mockModels.CartItem.findOne.mockResolvedValue(null);
            mockModels.CartItem.create.mockResolvedValue({ id: 99, productId: 1, quantity: 20 });
            mockModels.CartItem.findAll.mockResolvedValue([]);

            const req = {
                user: { id: 10 },
                body: { productId: 1, quantity: 20 }
            };

            await cartController.addItem(req, mockRes, mockNext);

            expect(mockModels.CartItem.create).toHaveBeenCalledWith(
                expect.objectContaining({ quantity: 20 })
            );
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({ success: true })
            );
        });
    });

    describe('CartController.updateQuantity', () => {
        test('từ chối cập nhật số lượng trong giỏ lên 21 khi tồn kho còn 20', async () => {
            const cartItem = {
                id: 5,
                productId: 1,
                quantity: 10,
                product: { id: 1, name: 'iPhone 15 Pro', stock: 20, isActive: true },
                save: jest.fn()
            };
            mockModels.CartItem.findOne.mockResolvedValue(cartItem);

            const req = {
                user: { id: 10 },
                params: { id: '1' },
                body: { quantity: 21 }
            };

            await cartController.updateQuantity(req, mockRes, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(cartItem.save).not.toHaveBeenCalled();
        });
    });

    describe('OrderRepository.createWithItems', () => {
        test('từ chối và rollback transaction khi đặt 21 sản phẩm lúc tồn kho còn 20', async () => {
            const productRecord = {
                id: 1,
                name: 'iPhone 15 Pro',
                stock: 20,
                isActive: true,
                update: jest.fn()
            };
            mockModels.Product.findByPk.mockResolvedValue(productRecord);

            await expect(
                orderRepository.createWithItems(
                    { code: 'TGDD001', total: 1000 },
                    [{ productId: 1, name: 'iPhone 15 Pro', price: 100, quantity: 21 }]
                )
            ).rejects.toThrow('chỉ còn 20 sản phẩm trong kho');

            expect(productRecord.update).not.toHaveBeenCalled();
            expect(mockModels.Order.create).not.toHaveBeenCalled();
            expect(mockTransaction.rollback).toHaveBeenCalled();
            expect(mockTransaction.commit).not.toHaveBeenCalled();
        });

        test('từ chối khi cùng 1 sản phẩm nằm ở 2 dòng có tổng 12 + 10 = 22 > 20', async () => {
            const productRecord = {
                id: 1,
                name: 'iPhone 15 Pro',
                stock: 20,
                isActive: true,
                update: jest.fn()
            };
            mockModels.Product.findByPk.mockResolvedValue(productRecord);

            await expect(
                orderRepository.createWithItems(
                    { code: 'TGDD002', total: 2200 },
                    [
                        { productId: 1, name: 'iPhone 15 Pro', price: 100, quantity: 12 },
                        { productId: 1, name: 'iPhone 15 Pro', price: 100, quantity: 10 }
                    ]
                )
            ).rejects.toThrow('chỉ còn 20 sản phẩm trong kho');

            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        test('trừ tồn kho ngay khi đặt đúng 20 sản phẩm và tự động tắt isActive khi stock về 0', async () => {
            const productRecord = {
                id: 1,
                name: 'iPhone 15 Pro',
                stock: 20,
                isActive: true,
                update: jest.fn().mockResolvedValue(true)
            };
            mockModels.Product.findByPk.mockResolvedValue(productRecord);
            mockModels.Order.create.mockResolvedValue({ id: 50, code: 'TGDD003' });
            mockModels.OrderItem.bulkCreate.mockResolvedValue([]);
            mockModels.Order.findByPk.mockResolvedValue({ id: 50, code: 'TGDD003', items: [] });

            await orderRepository.createWithItems(
                { code: 'TGDD003', total: 2000 },
                [{ productId: 1, name: 'iPhone 15 Pro', price: 100, quantity: 20 }]
            );

            expect(productRecord.update).toHaveBeenCalledWith(
                { stock: 0, isActive: false },
                { transaction: mockTransaction }
            );
            expect(mockTransaction.commit).toHaveBeenCalled();
        });
    });

    describe('OrderRepository.updateStatus', () => {
        test('hoàn lại tồn kho và mở lại isActive khi hủy đơn hàng', async () => {
            const orderRecord = {
                id: 50,
                status: 'pending',
                items: [{ productId: 1, productName: 'iPhone 15 Pro', quantity: 5 }],
                update: jest.fn().mockResolvedValue(true)
            };
            const productRecord = {
                id: 1,
                name: 'iPhone 15 Pro',
                stock: 0,
                isActive: false,
                update: jest.fn().mockResolvedValue(true)
            };
            mockModels.Order.findByPk.mockResolvedValue(orderRecord);
            mockModels.Product.findByPk.mockResolvedValue(productRecord);

            await orderRepository.updateStatus(50, 'cancelled');

            expect(productRecord.update).toHaveBeenCalledWith(
                { stock: 5, isActive: true },
                { transaction: mockTransaction }
            );
            expect(mockTransaction.commit).toHaveBeenCalled();
        });

        test('không trừ tồn kho lần thứ 2 khi chuyển từ pending sang completed', async () => {
            const orderRecord = {
                id: 50,
                status: 'pending',
                items: [{ productId: 1, productName: 'iPhone 15 Pro', quantity: 5 }],
                update: jest.fn().mockResolvedValue(true)
            };
            mockModels.Order.findByPk.mockResolvedValue(orderRecord);

            await orderRepository.updateStatus(50, 'completed');

            expect(mockModels.Product.findByPk).not.toHaveBeenCalled();
            expect(mockTransaction.commit).toHaveBeenCalled();
        });
    });
});
