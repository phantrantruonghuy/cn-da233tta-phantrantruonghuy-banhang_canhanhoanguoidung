const mockOrderRepo = {
    expireStaleQrOrders: jest.fn().mockResolvedValue(0),
    count: jest.fn(),
    sumRevenue: jest.fn()
};

const mockModels = {
    Product: { findAll: jest.fn() },
    Accessory: { findAll: jest.fn() },
    Order: { findAll: jest.fn() },
    Review: { findAll: jest.fn() },
    Setting: { findOne: jest.fn(), create: jest.fn() },
    sequelize: { fn: jest.fn(), col: jest.fn() }
};

jest.mock('../../src/repositories/order.repository', () => mockOrderRepo);
jest.mock('../../src/repositories/product.repository', () => ({ count: jest.fn() }));
jest.mock('../../src/repositories/user.repository', () => ({ findAll: jest.fn() }));
jest.mock('../../src/models', () => mockModels);

const adminService = require('../../src/services/admin.service');
const notificationEventService = require('../../src/services/notification-event.service');

describe('Admin QR Payment Notifications & SSE Stream', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockModels.Review.findAll.mockResolvedValue([]);
        mockModels.Product.findAll.mockResolvedValue([]);
        mockModels.Accessory.findAll.mockResolvedValue([]);
        mockModels.Setting.findOne.mockResolvedValue(null);
    });

    test('getNotifications tổng hợp đầy đủ đơn QR đã thanh toán (kind=payment), cảnh báo thiếu tiền và đơn QR quá hạn hủy', async () => {
        const now = new Date().toISOString();
        mockModels.Order.findAll
            // 1. pendingOrders
            .mockResolvedValueOnce([
                {
                    id: 1,
                    code: 'TGDD_PENDING',
                    customerName: 'Khách A',
                    total: 10000000,
                    paymentMethod: 'momo',
                    paymentStatus: 'unpaid',
                    createdAt: now
                }
            ])
            // 2. paidQrOrders
            .mockResolvedValueOnce([
                {
                    id: 2,
                    code: 'TGDD_PAID_QR',
                    customerName: 'Khách B',
                    total: 24990000,
                    paymentMethod: 'banking',
                    paymentStatus: 'paid',
                    status: 'processing',
                    note: 'Hệ thống tự động xác nhận thanh toán QR qua Webhook [MBBANK] lúc 23:50',
                    updatedAt: now,
                    createdAt: now
                }
            ])
            // 3. paymentWarningOrders
            .mockResolvedValueOnce([
                {
                    id: 3,
                    code: 'TGDD_UNDERPAID',
                    customerName: 'Khách C',
                    total: 20000000,
                    paymentMethod: 'banking',
                    paymentStatus: 'unpaid',
                    status: 'pending',
                    note: '[CẢNH BÁO THIẾU TIỀN] Webhook nhận 19.000.000₫ / cần 20.000.000₫',
                    updatedAt: now,
                    createdAt: now
                }
            ])
            // 4. cancelledOrders
            .mockResolvedValueOnce([
                {
                    id: 4,
                    code: 'TGDD_EXPIRED',
                    customerName: 'Khách D',
                    total: 12000000,
                    note: 'Hệ thống tự động hủy đơn do quá hạn thanh toán QR (15 phút)',
                    updatedAt: now,
                    createdAt: now
                }
            ]);

        const res = await adminService.getNotifications(5);

        expect(res.counts.order).toBe(1);
        expect(res.counts.payment).toBe(2);
        expect(res.counts.cancel).toBe(1);
        expect(res.unreadCount).toBe(4);

        const paidNotif = res.notifications.find(n => n.id === 'payment:2');
        expect(paidNotif).toBeDefined();
        expect(paidNotif.kind).toBe('payment');
        expect(paidNotif.severity).toBe('success');
        expect(paidNotif.title).toContain('TGDD_PAID_QR');
        expect(paidNotif.detail).toContain('Webhook tự động');
        expect(paidNotif.detail).toContain('Đã xác nhận • Đang xử lý');

        const warnNotif = res.notifications.find(n => n.id.startsWith('payment_warn:3:'));
        expect(warnNotif).toBeDefined();
        expect(warnNotif.severity).toBe('warning');
        expect(warnNotif.detail).toContain('CẢNH BÁO THIẾU TIỀN');

        const timeoutCancel = res.notifications.find(n => n.id === 'cancel:4');
        expect(timeoutCancel).toBeDefined();
        expect(timeoutCancel.title).toContain('Hủy đơn QR quá hạn');
    });

    test('SSE notificationEventService gửi sự kiện payment_confirmed tới client Admin và dọn kết nối khi đóng', () => {
        const writes = [];
        let closeCb = null;
        const fakeRes = {
            setHeader: jest.fn(),
            flushHeaders: jest.fn(),
            write: jest.fn((chunk) => writes.push(chunk)),
            end: jest.fn(),
            on: jest.fn((ev, cb) => {
                if (ev === 'close') closeCb = cb;
            })
        };

        notificationEventService.addAdminClient(fakeRes, { id: 1 });
        expect(notificationEventService.getClientCount()).toBe(1);

        notificationEventService.emitAdminEvent('payment_confirmed', {
            orderCode: 'TGDD999001',
            total: 18500000,
            actor: 'webhook'
        });

        const joined = writes.join('');
        expect(joined).toContain('event: connected');
        expect(joined).toContain('event: payment_confirmed');
        expect(joined).toContain('TGDD999001');

        closeCb();
        expect(notificationEventService.getClientCount()).toBe(0);
    });
});
