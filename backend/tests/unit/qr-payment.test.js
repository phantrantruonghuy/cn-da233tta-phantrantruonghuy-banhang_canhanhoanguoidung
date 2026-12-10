const mockOrderRepository = {
    createWithItems: jest.fn(),
    findById: jest.fn(),
    findByIdOrCode: jest.fn(),
    findByCodeOrPhone: jest.fn(),
    findByUserId: jest.fn(),
    findAll: jest.fn(),
    updateStatus: jest.fn(),
    confirmPayment: jest.fn(),
    expireStaleQrOrders: jest.fn(),
    createCustomerNotification: jest.fn()
};

jest.mock('../../src/repositories/order.repository', () => mockOrderRepository);

const orderService = require('../../src/services/order.service');
const notificationEventService = require('../../src/services/notification-event.service');
const { ORDER_STATUS, PAYMENT_STATUS, MESSAGES } = require('../../src/constants');
const {
    crc16Ccitt,
    buildDynamicVietQrPayload,
    generateOrderVietQr
} = require('../../src/utils/vietqr.util');

describe('QR Payment, Webhook & Order Lifecycle Logic', () => {
    const originalEnv = { ...process.env };

    beforeEach(() => {
        jest.clearAllMocks();
        process.env = { ...originalEnv };
        process.env.ALLOW_DEMO_QR_CONFIRM = 'true';
        process.env.PAYMENT_WEBHOOK_SECRET = 'test_webhook_secret_2027';
        mockOrderRepository.expireStaleQrOrders.mockResolvedValue(0);
        mockOrderRepository.createCustomerNotification.mockResolvedValue({ id: 1 });
    });

    afterAll(() => {
        process.env = originalEnv;
    });

    test('tạo đơn hàng QR (momo) khởi tạo status=pending, paymentStatus=unpaid và phát SSE order_created', async () => {
        const emitSpy = jest.spyOn(notificationEventService, 'emitAdminEvent');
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
        expect(order.code).toMatch(/^THT\d{10}$/);
        expect(order.paymentStatus).toBe(PAYMENT_STATUS.UNPAID);
        expect(order.status).toBe(ORDER_STATUS.PENDING);
        expect(order.paymentInfo.demoConfirmEnabled).toBe(true);
        expect(emitSpy).toHaveBeenCalledWith('order_created', expect.objectContaining({
            orderId: 201,
            paymentMethod: 'momo'
        }));
        emitSpy.mockRestore();
    });

    test('khách hàng xác nhận mô phỏng (khi bật ALLOW_DEMO_QR_CONFIRM=true) -> cập nhật paid & processing, gửi SSE và thông báo khách', async () => {
        const emitSpy = jest.spyOn(notificationEventService, 'emitAdminEvent');
        const freshOrder = {
            id: 201,
            code: 'TGDD123456',
            userId: 7,
            customerName: 'Nguyen Van A',
            total: 20000000,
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
            status: ORDER_STATUS.PROCESSING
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
                status: ORDER_STATUS.PROCESSING,
                note: expect.stringContaining('MOMO')
            })
        );
        expect(result.alreadyPaid).toBe(false);
        expect(result.order.status).toBe(ORDER_STATUS.PROCESSING);
        expect(result.order.paymentStatus).toBe(PAYMENT_STATUS.PAID);
        expect(emitSpy).toHaveBeenCalledWith('payment_confirmed', expect.objectContaining({
            orderId: 201,
            orderCode: 'TGDD123456',
            actor: 'customer',
            status: ORDER_STATUS.PROCESSING
        }));
        expect(mockOrderRepository.createCustomerNotification).toHaveBeenCalledWith(
            expect.objectContaining({ userId: 7, type: 'order' })
        );
        emitSpy.mockRestore();
    });

    test('khóa nút xác nhận mô phỏng của khách hàng với lỗi 403 khi ALLOW_DEMO_QR_CONFIRM=false', async () => {
        process.env.ALLOW_DEMO_QR_CONFIRM = 'false';

        await expect(orderService.confirmQrPayment('TGDD123456', {
            actor: 'customer',
            userId: 7,
            orderCode: 'TGDD123456'
        })).rejects.toMatchObject({
            statusCode: 403,
            message: MESSAGES.ORDER.DEMO_CONFIRM_DISABLED
        });

        expect(mockOrderRepository.confirmPayment).not.toHaveBeenCalled();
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

    test('trả về alreadyPaid=true (idempotent) nếu đơn đã thanh toán trước đó (đang processing/shipping/completed)', async () => {
        mockOrderRepository.findByIdOrCode.mockResolvedValue({
            id: 204,
            code: 'TGDD777777',
            userId: 7,
            paymentMethod: 'momo',
            paymentStatus: PAYMENT_STATUS.PAID,
            status: ORDER_STATUS.PROCESSING,
            createdAt: new Date().toISOString()
        });

        const result = await orderService.confirmQrPayment(204, {
            actor: 'customer',
            userId: 7
        });

        expect(result.alreadyPaid).toBe(true);
        expect(mockOrderRepository.confirmPayment).not.toHaveBeenCalled();
    });

    test('admin xác nhận đã nhận tiền QR -> chuyển sang paid & processing (tự động xác nhận đơn)', async () => {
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
            status: ORDER_STATUS.PROCESSING
        });

        const result = await orderService.confirmQrPayment(205, {
            actor: 'admin',
            userId: 1
        });

        expect(mockOrderRepository.confirmPayment).toHaveBeenCalledWith(
            205,
            expect.objectContaining({
                paymentStatus: PAYMENT_STATUS.PAID,
                status: ORDER_STATUS.PROCESSING,
                note: expect.stringContaining('Admin xác nhận')
            })
        );
        expect(result.order.status).toBe(ORDER_STATUS.PROCESSING);
    });

    test('getPaymentStatus trả về demoConfirmEnabled đúng theo cấu hình .env và tự đánh dấu hết hạn sau 15 phút', async () => {
        process.env.ALLOW_DEMO_QR_CONFIRM = 'false';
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
        expect(freshStatus.demoConfirmEnabled).toBe(false);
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

    describe('Webhook đối soát thanh toán QR (SePay / Casso)', () => {
        test('từ chối Webhook với lỗi 503 khi chưa cấu hình PAYMENT_WEBHOOK_SECRET', async () => {
            delete process.env.PAYMENT_WEBHOOK_SECRET;

            await expect(orderService.handlePaymentWebhook({}, {}))
                .rejects.toMatchObject({ statusCode: 503 });
        });

        test('từ chối Webhook với lỗi 401 khi sai API Key / Secret', async () => {
            await expect(orderService.handlePaymentWebhook(
                { content: 'TT TGDD123456', transferAmount: 20000000, transferType: 'in' },
                { authorization: 'Apikey wrong_key' }
            )).rejects.toMatchObject({ statusCode: 401 });
        });

        test('SePay Webhook hợp lệ (mã đơn THT, đủ tiền) -> tự động đối soát, chuyển paid & processing và phát SSE payment_confirmed', async () => {
            const emitSpy = jest.spyOn(notificationEventService, 'emitAdminEvent');
            const order = {
                id: 301,
                code: 'THT20260001',
                userId: 12,
                customerName: 'Tran Thi B',
                total: 24990000,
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
                status: ORDER_STATUS.PROCESSING
            });

            const res = await orderService.handlePaymentWebhook(
                {
                    id: 99123,
                    gateway: 'MBBank',
                    transferType: 'in',
                    transferAmount: 24990000,
                    content: 'MBVCB TT THT20260001 GD',
                    referenceCode: 'FT26335001122'
                },
                { Authorization: 'Apikey test_webhook_secret_2027' }
            );

            expect(res.processedCount).toBe(1);
            expect(res.results[0]).toMatchObject({
                status: 'confirmed',
                orderCode: 'THT20260001',
                orderStatus: ORDER_STATUS.PROCESSING,
                paymentStatus: PAYMENT_STATUS.PAID
            });
            expect(mockOrderRepository.confirmPayment).toHaveBeenCalledWith(
                301,
                expect.objectContaining({
                    paymentStatus: PAYMENT_STATUS.PAID,
                    status: ORDER_STATUS.PROCESSING,
                    note: expect.stringContaining('Mã GD: FT26335001122')
                })
            );
            expect(emitSpy).toHaveBeenCalledWith('payment_confirmed', expect.objectContaining({
                orderCode: 'THT20260001',
                actor: 'webhook',
                transactionRef: 'FT26335001122'
            }));
            emitSpy.mockRestore();
        });

        test('Casso Webhook (mảng data + secure-token) -> xử lý đơn hợp lệ và bỏ qua giao dịch không liên quan', async () => {
            const order = {
                id: 302,
                code: 'TGDD20260002',
                userId: null,
                customerName: 'Le Van C',
                total: 15000000,
                paymentMethod: 'momo',
                paymentStatus: PAYMENT_STATUS.UNPAID,
                status: ORDER_STATUS.PENDING,
                note: '',
                createdAt: new Date().toISOString()
            };
            mockOrderRepository.findByIdOrCode.mockResolvedValue(order);
            mockOrderRepository.confirmPayment.mockResolvedValue({
                ...order,
                paymentStatus: PAYMENT_STATUS.PAID,
                status: ORDER_STATUS.PROCESSING
            });

            const res = await orderService.handlePaymentWebhook(
                {
                    error: 0,
                    data: [
                        { id: 1, tid: 'TX1', description: 'Chuyen tien an trua', amount: 50000 },
                        { id: 2, tid: 'TX2', description: 'TT TGDD20260002', amount: 15000000 }
                    ]
                },
                { 'secure-token': 'test_webhook_secret_2027' }
            );

            expect(res.processedCount).toBe(1);
            expect(res.totalTransactions).toBe(2);
            expect(res.results[0].status).toBe('ignored');
            expect(res.results[1].status).toBe('confirmed');
        });

        test('Webhook nhận thiếu tiền -> KHÔNG duyệt đơn, ghi [CẢNH BÁO THIẾU TIỀN] và phát SSE payment_warning', async () => {
            const emitSpy = jest.spyOn(notificationEventService, 'emitAdminEvent');
            const order = {
                id: 303,
                code: 'TGDD20260003',
                customerName: 'Pham Van D',
                total: 20000000,
                paymentMethod: 'banking',
                paymentStatus: PAYMENT_STATUS.UNPAID,
                status: ORDER_STATUS.PENDING,
                note: '',
                createdAt: new Date().toISOString()
            };
            mockOrderRepository.findByIdOrCode.mockResolvedValue(order);
            mockOrderRepository.updateStatus.mockResolvedValue(order);

            const res = await orderService.handlePaymentWebhook(
                {
                    gateway: 'MBBank',
                    transferType: 'in',
                    transferAmount: 19000000,
                    content: 'TT TGDD20260003',
                    referenceCode: 'FT_UNDER_01'
                },
                { 'x-webhook-secret': 'test_webhook_secret_2027' }
            );

            expect(res.processedCount).toBe(0);
            expect(res.results[0]).toMatchObject({
                status: 'underpaid',
                expectedAmount: 20000000,
                receivedAmount: 19000000,
                deficit: 1000000
            });
            expect(mockOrderRepository.confirmPayment).not.toHaveBeenCalled();
            expect(mockOrderRepository.updateStatus).toHaveBeenCalledWith(
                303,
                ORDER_STATUS.PENDING,
                expect.objectContaining({
                    note: expect.stringContaining('[CẢNH BÁO THIẾU TIỀN]')
                })
            );
            expect(emitSpy).toHaveBeenCalledWith('payment_warning', expect.objectContaining({
                orderCode: 'TGDD20260003',
                deficit: 1000000
            }));
            emitSpy.mockRestore();
        });

        test('Webhook thanh toán trễ sau khi đơn hủy và hết tồn kho -> vẫn ghi nhận paid + cảnh báo Admin (không mất tiền khách)', async () => {
            const emitSpy = jest.spyOn(notificationEventService, 'emitAdminEvent');
            const cancelledOrder = {
                id: 304,
                code: 'TGDD20260004',
                customerName: 'Hoang E',
                total: 10000000,
                paymentMethod: 'banking',
                paymentStatus: PAYMENT_STATUS.UNPAID,
                status: ORDER_STATUS.CANCELLED,
                note: 'Hệ thống tự động hủy đơn do quá hạn thanh toán QR (15 phút)',
                createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString()
            };
            mockOrderRepository.findByIdOrCode.mockResolvedValue(cancelledOrder);
            mockOrderRepository.confirmPayment
                .mockRejectedValueOnce(new Error('Sản phẩm hiện tại đã hết hàng'))
                .mockResolvedValueOnce({ ...cancelledOrder, paymentStatus: PAYMENT_STATUS.PAID });

            const res = await orderService.handlePaymentWebhook(
                {
                    gateway: 'ACB',
                    transferType: 'in',
                    transferAmount: 10000000,
                    content: 'TT TGDD20260004',
                    referenceCode: 'FT_LATE_01'
                },
                { authorization: 'Bearer test_webhook_secret_2027' }
            );

            expect(res.results[0].status).toBe('late_payment_out_of_stock');
            expect(mockOrderRepository.confirmPayment).toHaveBeenLastCalledWith(
                304,
                expect.objectContaining({
                    paymentStatus: PAYMENT_STATUS.PAID,
                    status: ORDER_STATUS.CANCELLED,
                    note: expect.stringContaining('[CẢNH BÁO THANH TOÁN TRỄ - HẾT KHO]')
                })
            );
            expect(emitSpy).toHaveBeenCalledWith('payment_warning', expect.objectContaining({
                orderCode: 'TGDD20260004'
            }));
            emitSpy.mockRestore();
        });

        test('Webhook chống xử lý trùng (idempotent) nếu đơn đã paid trước đó', async () => {
            mockOrderRepository.findByIdOrCode.mockResolvedValue({
                id: 305,
                code: 'TGDD20260005',
                total: 5000000,
                paymentMethod: 'banking',
                paymentStatus: PAYMENT_STATUS.PAID,
                status: ORDER_STATUS.PROCESSING,
                note: 'Đã nhận'
            });

            const res = await orderService.handlePaymentWebhook(
                {
                    transferType: 'in',
                    transferAmount: 5000000,
                    content: 'TT TGDD20260005',
                    referenceCode: 'FT_DUP_01'
                },
                { authorization: 'Apikey test_webhook_secret_2027' }
            );

            expect(res.processedCount).toBe(0);
            expect(res.results[0].status).toBe('already_paid');
            expect(mockOrderRepository.confirmPayment).not.toHaveBeenCalled();
        });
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
        delete process.env.VIETQR_BANK_BIN;
        delete process.env.VIETQR_MOMO_REF;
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

    test('sinh chuỗi VietQR ngân hàng thương mại (không phải MoMo) với mã đơn THT không gắn nhầm ref MOMOW2W', () => {
        const payload = buildDynamicVietQrPayload({
            amount: 15000000,
            description: 'TT THT99887766',
            bankBin: '970422',
            accountNumber: '0123456789'
        });

        expect(payload).toContain('97042201100123456789');
        expect(payload).not.toContain('MOMOW2W');
        expect(payload).toContain('TT THT99887766');
        expect(payload.slice(-4)).toBe(crc16Ccitt(payload.slice(0, -4)));
    });
});
