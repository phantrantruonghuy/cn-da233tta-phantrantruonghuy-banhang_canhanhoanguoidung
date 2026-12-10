const crypto = require('crypto');
const orderRepository = require('../repositories/order.repository');
const notificationEventService = require('./notification-event.service');
const appConfig = require('../config/app.config');
const { generateOrderVietQr } = require('../utils/vietqr.util');
const {
    MESSAGES,
    ORDER_STATUS,
    PAYMENT_STATUS,
    QR_PAYMENT_METHODS,
    QR_PAYMENT_TIMEOUT_MS
} = require('../constants');

class OrderService {
    _isDemoQrConfirmAllowed() {
        return appConfig.isDemoQrConfirmAllowed();
    }

    async _expireStaleIfSupported() {
        if (typeof orderRepository.expireStaleQrOrders === 'function') {
            try {
                await orderRepository.expireStaleQrOrders(QR_PAYMENT_TIMEOUT_MS);
            } catch (err) {
                // Không làm gián đoạn luồng đọc đơn hàng nếu dọn đơn hết hạn gặp lỗi tạm thời
            }
        }
    }

    _isQrOrderExpired(order) {
        if (!order) return false;
        const isQr = QR_PAYMENT_METHODS.includes(String(order.paymentMethod || '').toLowerCase());
        if (!isQr || order.status !== ORDER_STATUS.PENDING || order.paymentStatus !== PAYMENT_STATUS.UNPAID) {
            return false;
        }
        if (!order.createdAt) return false;
        const createdMs = new Date(order.createdAt).getTime();
        if (Number.isNaN(createdMs)) return false;
        return Date.now() - createdMs > QR_PAYMENT_TIMEOUT_MS;
    }

    async _expireSingleOrderIfNeeded(order) {
        if (!this._isQrOrderExpired(order)) return order;
        const timeoutNote = 'Hệ thống tự động hủy đơn do quá hạn thanh toán QR (15 phút)';
        const updatedNote = order.note ? `${order.note} | ${timeoutNote}` : timeoutNote;
        const cancelled = await orderRepository.updateStatus(order.id, ORDER_STATUS.CANCELLED, { note: updatedNote });
        const result = cancelled || order;

        notificationEventService.emitAdminEvent('order_cancelled', {
            orderId: result.id,
            orderCode: result.code,
            customerName: result.customerName,
            total: Number(result.total || 0),
            reason: timeoutNote,
            source: 'qr_timeout'
        });

        return result;
    }

    async _attachQrPaymentInfo(order) {
        if (!order) return order;
        const plain = typeof order.toJSON === 'function' ? order.toJSON() : { ...order };
        const method = String(plain.paymentMethod || '').toLowerCase();
        const demoConfirmEnabled = this._isDemoQrConfirmAllowed();

        if (!QR_PAYMENT_METHODS.includes(method)) {
            plain.paymentInfo = {
                ...(plain.paymentInfo || {}),
                demoConfirmEnabled
            };
            return plain;
        }

        const qrData = await generateOrderVietQr({
            amount: Number(plain.total || 0),
            orderCode: plain.code || String(plain.id || ''),
            paymentMethod: method
        });
        plain.paymentInfo = {
            ...(plain.paymentInfo || {}),
            demoConfirmEnabled,
            qrData
        };
        plain.qrPayment = qrData;
        return plain;
    }

    async _buildPaymentStatusPayload(order) {
        const plain = typeof order.toJSON === 'function' ? order.toJSON() : { ...order };
        const isQrPayment = QR_PAYMENT_METHODS.includes(String(plain.paymentMethod || '').toLowerCase());
        const isPaid = plain.paymentStatus === PAYMENT_STATUS.PAID;
        const createdMs = plain.createdAt ? new Date(plain.createdAt).getTime() : null;
        const expiresAt = isQrPayment && createdMs && !Number.isNaN(createdMs)
            ? new Date(createdMs + QR_PAYMENT_TIMEOUT_MS).toISOString()
            : null;
        const isAwaitingPayment = isQrPayment && plain.status === ORDER_STATUS.PENDING && plain.paymentStatus === PAYMENT_STATUS.UNPAID;
        const remainingMs = isAwaitingPayment && expiresAt ? Math.max(0, new Date(expiresAt).getTime() - Date.now()) : 0;
        const isExpired = plain.status === ORDER_STATUS.CANCELLED && !isPaid;
        const demoConfirmEnabled = this._isDemoQrConfirmAllowed();

        let qrData = null;
        if (isQrPayment && !isPaid && !isExpired) {
            qrData = await generateOrderVietQr({
                amount: Number(plain.total || 0),
                orderCode: plain.code || String(plain.id || ''),
                paymentMethod: plain.paymentMethod
            });
        }

        return {
            id: plain.id,
            code: plain.code,
            status: plain.status,
            paymentMethod: plain.paymentMethod,
            paymentStatus: plain.paymentStatus,
            total: Number(plain.total || 0),
            createdAt: plain.createdAt,
            expiresAt,
            remainingSeconds: Math.ceil(remainingMs / 1000),
            isQrPayment,
            isPaid,
            isExpired,
            demoConfirmEnabled,
            qrData
        };
    }

    _verifyWebhookSecret(headers = {}) {
        const expectedSecret = appConfig.getPaymentWebhookSecret();
        if (!expectedSecret) {
            const err = new Error('Chưa cấu hình PAYMENT_WEBHOOK_SECRET trên máy chủ');
            err.statusCode = 503;
            throw err;
        }

        const normalizedHeaders = {};
        Object.keys(headers || {}).forEach(k => {
            normalizedHeaders[String(k).toLowerCase()] = headers[k];
        });

        let provided = '';
        const authHeader = String(normalizedHeaders['authorization'] || '').trim();
        if (authHeader) {
            const match = authHeader.match(/^(?:apikey|bearer)\s+(.+)$/i);
            provided = match ? match[1].trim() : authHeader;
        }
        if (!provided) {
            provided = String(
                normalizedHeaders['secure-token'] ||
                normalizedHeaders['x-webhook-secret'] ||
                normalizedHeaders['x-api-key'] ||
                ''
            ).trim();
        }

        const expectedBuf = Buffer.from(expectedSecret, 'utf8');
        const providedBuf = Buffer.from(provided, 'utf8');
        const isValid = provided.length > 0 &&
            expectedBuf.length === providedBuf.length &&
            crypto.timingSafeEqual(expectedBuf, providedBuf);

        if (!isValid) {
            const err = new Error('Xác thực Webhook thanh toán thất bại (API Key / Secret không hợp lệ)');
            err.statusCode = 401;
            throw err;
        }
    }

    _normalizeWebhookTransactions(payload = {}) {
        // Casso format: { error: 0, data: [ { id, tid, description, amount, ... } ] }
        if (Array.isArray(payload?.data)) {
            return payload.data.map(item => {
                const rawAmount = Number(item?.amount ?? item?.transferAmount ?? 0);
                const transferType = String(item?.transferType || (rawAmount >= 0 ? 'in' : 'out')).toLowerCase();
                return {
                    amount: Number.isFinite(rawAmount) ? Math.abs(rawAmount) : 0,
                    signedAmount: Number.isFinite(rawAmount) ? rawAmount : 0,
                    transferType,
                    content: String(item?.description || item?.content || '').trim(),
                    transactionRef: String(item?.tid || item?.referenceCode || item?.transactionRef || item?.id || '').trim(),
                    gateway: String(item?.gateway || item?.bankName || 'CASSO').trim(),
                    explicitOrderCode: String(item?.orderCode || item?.code || '').trim()
                };
            });
        }

        // SePay / Generic format: single transaction object
        const rawAmount = Number(payload?.transferAmount ?? payload?.amount ?? 0);
        const transferType = String(payload?.transferType || (rawAmount >= 0 ? 'in' : 'out')).toLowerCase();
        return [{
            amount: Number.isFinite(rawAmount) ? Math.abs(rawAmount) : 0,
            signedAmount: Number.isFinite(rawAmount) ? rawAmount : 0,
            transferType,
            content: String(payload?.content || payload?.description || '').trim(),
            transactionRef: String(payload?.referenceCode || payload?.transactionRef || payload?.tid || payload?.id || '').trim(),
            gateway: String(payload?.gateway || payload?.bankName || 'SEPAY').trim(),
            explicitOrderCode: String(payload?.orderCode || payload?.code || '').trim()
        }];
    }

    _extractOrderCodeFromTransfer(explicitOrderCode = '', content = '') {
        const cleanExplicit = String(explicitOrderCode || '').trim();
        if (/^(?:THT|TGDD)[A-Z0-9]{4,24}$/i.test(cleanExplicit)) {
            return cleanExplicit.toUpperCase();
        }

        const rawContent = String(content || '').trim();
        const directMatch = rawContent.match(/\b((?:THT|TGDD)[A-Z0-9]{4,24})\b/i);
        if (directMatch) {
            return directMatch[1].toUpperCase();
        }

        const compact = rawContent.replace(/[^a-zA-Z0-9]/g, '');
        const compactMatch = compact.match(/((?:THT|TGDD)\d{6,16})/i);
        if (compactMatch) {
            return compactMatch[1].toUpperCase();
        }

        return '';
    }

    async createOrder(orderPayload, userId = null) {
        const { customer, items, paymentMethod, note } = orderPayload;

        if (!items || items.length === 0) {
            throw new Error('Đơn hàng phải có ít nhất một sản phẩm');
        }

        const subtotal = items.reduce((sum, item) => sum + (Number(item.price) * (item.quantity || 1)), 0);
        const shippingFee = 0;
        const discount = orderPayload.discount || 0;
        const total = Math.max(0, subtotal - discount + shippingFee);

        // Tạo mã đơn hàng duy nhất (TH Tech -> tiền tố THT)
        const code = `THT${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;

        const orderData = {
            code,
            userId,
            customerName: customer.name,
            customerPhone: customer.phone,
            customerEmail: customer.email || null,
            customerAddress: customer.address,
            paymentMethod: paymentMethod || 'cod',
            paymentStatus: PAYMENT_STATUS.UNPAID,
            status: ORDER_STATUS.PENDING,
            note: note || '',
            subtotal,
            shippingFee,
            discount,
            total
        };

        const created = await orderRepository.createWithItems(orderData, items);
        const enriched = await this._attachQrPaymentInfo(created);

        notificationEventService.emitAdminEvent('order_created', {
            orderId: enriched.id,
            orderCode: enriched.code,
            customerName: enriched.customerName || customer.name,
            total: Number(enriched.total || total),
            paymentMethod: enriched.paymentMethod,
            paymentStatus: enriched.paymentStatus,
            status: enriched.status
        });

        return enriched;
    }

    async trackOrder(keyword) {
        await this._expireStaleIfSupported();
        const order = await orderRepository.findByCodeOrPhone(keyword);
        if (!order) {
            throw new Error(MESSAGES.ORDER.NOT_FOUND);
        }
        const checked = await this._expireSingleOrderIfNeeded(order);
        return await this._attachQrPaymentInfo(checked);
    }

    async getOrderById(id) {
        const order = typeof orderRepository.findByIdOrCode === 'function'
            ? await orderRepository.findByIdOrCode(id)
            : await orderRepository.findById(id);
        if (!order) {
            throw new Error(MESSAGES.ORDER.NOT_FOUND);
        }
        const checked = await this._expireSingleOrderIfNeeded(order);
        return await this._attachQrPaymentInfo(checked);
    }

    async getUserOrders(userId) {
        await this._expireStaleIfSupported();
        return await orderRepository.findByUserId(userId);
    }

    async getAllOrders(filter) {
        await this._expireStaleIfSupported();
        return await orderRepository.findAll(filter);
    }

    async getPaymentStatus(idOrCode) {
        const order = await this.getOrderById(idOrCode);
        return await this._buildPaymentStatusPayload(order);
    }

    async confirmQrPayment(idOrCode, {
        actor = 'customer',
        userId = null,
        orderCode = '',
        transactionRef = '',
        paidAmount = null,
        gateway = ''
    } = {}) {
        if (actor === 'customer' && !this._isDemoQrConfirmAllowed()) {
            const err = new Error(MESSAGES.ORDER.DEMO_CONFIRM_DISABLED);
            err.statusCode = 403;
            throw err;
        }

        const found = typeof orderRepository.findByIdOrCode === 'function'
            ? await orderRepository.findByIdOrCode(idOrCode)
            : await orderRepository.findById(idOrCode);
        if (!found) {
            const err = new Error(MESSAGES.ORDER.NOT_FOUND);
            err.statusCode = 404;
            throw err;
        }

        const order = actor === 'webhook' ? found : await this._expireSingleOrderIfNeeded(found);
        const method = String(order.paymentMethod || '').toLowerCase();

        if (!QR_PAYMENT_METHODS.includes(method)) {
            const err = new Error('Đơn hàng này không sử dụng phương thức thanh toán bằng mã QR');
            err.statusCode = 400;
            throw err;
        }

        if (actor === 'customer') {
            if (order.userId) {
                if (!userId || Number(order.userId) !== Number(userId)) {
                    const err = new Error('Bạn không có quyền xác nhận thanh toán cho đơn hàng này');
                    err.statusCode = 403;
                    throw err;
                }
            } else {
                const providedCode = String(orderCode || idOrCode || '').trim();
                if (!providedCode || providedCode !== String(order.code).trim()) {
                    const err = new Error('Mã đơn hàng xác nhận thanh toán không hợp lệ');
                    err.statusCode = 403;
                    throw err;
                }
            }

            if (order.status === ORDER_STATUS.CANCELLED) {
                const err = new Error(MESSAGES.ORDER.PAYMENT_EXPIRED);
                err.statusCode = 400;
                throw err;
            }
        }

        if (order.paymentStatus === PAYMENT_STATUS.PAID && order.status !== ORDER_STATUS.CANCELLED) {
            return { order, alreadyPaid: true };
        }

        // Chuyển sang Đang xử lý (tự động xác nhận đơn) nếu đơn đang Chờ xác nhận hoặc khôi phục từ Đã hủy
        const targetStatus = (order.status === ORDER_STATUS.PENDING || order.status === ORDER_STATUS.CANCELLED)
            ? ORDER_STATUS.PROCESSING
            : order.status;

        const timeLabel = new Date().toLocaleString('vi-VN');
        const cleanGateway = String(gateway || method).toUpperCase();
        const actorLabel = actor === 'webhook'
            ? `Hệ thống tự động xác nhận thanh toán QR qua Webhook [${cleanGateway}]`
            : actor === 'admin'
                ? `Admin xác nhận đã nhận tiền chuyển khoản QR [${method.toUpperCase()}]`
                : `Khách hàng xác nhận chuyển khoản QR (Mô phỏng) [${method.toUpperCase()}]`;
        const amountLabel = paidAmount !== null && Number.isFinite(Number(paidAmount))
            ? ` (+${Number(paidAmount).toLocaleString('vi-VN')}₫)`
            : '';
        const cleanRef = String(transactionRef || '').trim();
        const refLabel = cleanRef ? ` (Mã GD: ${cleanRef})` : '';
        const restoreLabel = order.status === ORDER_STATUS.CANCELLED ? ' [Khôi phục đơn quá hạn]' : '';
        const paymentNote = `${actorLabel}${amountLabel} lúc ${timeLabel}${refLabel}${restoreLabel}`;
        const updatedNote = order.note ? `${order.note} | ${paymentNote}` : paymentNote;

        const updatedOrder = await orderRepository.confirmPayment(order.id, {
            paymentStatus: PAYMENT_STATUS.PAID,
            status: targetStatus,
            note: updatedNote
        });

        const finalOrder = updatedOrder || order;

        notificationEventService.emitAdminEvent('payment_confirmed', {
            orderId: finalOrder.id,
            orderCode: finalOrder.code,
            customerName: finalOrder.customerName,
            total: Number(finalOrder.total || 0),
            paidAmount: paidAmount !== null ? Number(paidAmount) : Number(finalOrder.total || 0),
            paymentMethod: method,
            paymentStatus: finalOrder.paymentStatus,
            status: finalOrder.status,
            actor,
            gateway: cleanGateway,
            transactionRef: cleanRef
        });

        if (finalOrder.userId && typeof orderRepository.createCustomerNotification === 'function') {
            await orderRepository.createCustomerNotification({
                userId: finalOrder.userId,
                title: `Thanh toán QR thành công đơn #${finalOrder.code || finalOrder.id}`,
                content: `Hệ thống đã nhận ${Number(finalOrder.total || 0).toLocaleString('vi-VN')}₫ và tự động xác nhận đơn hàng. Cửa hàng đang chuẩn bị hàng để giao cho bạn.`,
                type: 'order',
                link: 'account.html'
            });
        }

        return { order: finalOrder, alreadyPaid: false };
    }

    /**
     * Nhận Webhook biến động số dư từ SePay / Casso / Cổng chuyển khoản QR để tự động đối soát
     */
    async handlePaymentWebhook(payload, headers = {}) {
        this._verifyWebhookSecret(headers);

        const transactions = this._normalizeWebhookTransactions(payload);
        const results = [];

        for (const tx of transactions) {
            // Bỏ qua giao dịch tiền ra hoặc số tiền <= 0
            if (tx.transferType !== 'in' || tx.signedAmount <= 0 || tx.amount <= 0) {
                results.push({
                    status: 'ignored',
                    reason: 'not_incoming_transfer',
                    transactionRef: tx.transactionRef
                });
                continue;
            }

            const orderCode = this._extractOrderCodeFromTransfer(tx.explicitOrderCode, tx.content);
            if (!orderCode) {
                results.push({
                    status: 'ignored',
                    reason: 'order_code_not_found_in_content',
                    transactionRef: tx.transactionRef
                });
                continue;
            }

            const order = typeof orderRepository.findByIdOrCode === 'function'
                ? await orderRepository.findByIdOrCode(orderCode)
                : await orderRepository.findById(orderCode);

            if (!order) {
                results.push({
                    status: 'ignored',
                    reason: 'order_not_found',
                    orderCode,
                    transactionRef: tx.transactionRef
                });
                continue;
            }

            const method = String(order.paymentMethod || '').toLowerCase();
            if (!QR_PAYMENT_METHODS.includes(method)) {
                results.push({
                    status: 'ignored',
                    reason: 'not_qr_order',
                    orderCode: order.code,
                    transactionRef: tx.transactionRef
                });
                continue;
            }

            // Chống xử lý trùng giao dịch (Idempotency)
            if (order.paymentStatus === PAYMENT_STATUS.PAID && order.status !== ORDER_STATUS.CANCELLED) {
                results.push({
                    status: 'already_paid',
                    orderId: order.id,
                    orderCode: order.code,
                    transactionRef: tx.transactionRef
                });
                continue;
            }

            if (tx.transactionRef && String(order.note || '').includes(`Mã GD: ${tx.transactionRef}`)) {
                results.push({
                    status: 'duplicate_transaction',
                    orderId: order.id,
                    orderCode: order.code,
                    transactionRef: tx.transactionRef
                });
                continue;
            }

            const expectedTotal = Math.round(Number(order.total || 0));
            const receivedAmount = Math.round(Number(tx.amount || 0));

            // Kiểm tra chuyển thiếu tiền -> Không duyệt đơn, ghi cảnh báo và thông báo ngay cho Admin
            if (receivedAmount < expectedTotal) {
                const deficit = expectedTotal - receivedAmount;
                const timeLabel = new Date().toLocaleString('vi-VN');
                const refSuffix = tx.transactionRef ? ` (Mã GD: ${tx.transactionRef})` : '';
                const warningNote = `[CẢNH BÁO THIẾU TIỀN] Webhook [${tx.gateway}] nhận ${receivedAmount.toLocaleString('vi-VN')}₫ / cần ${expectedTotal.toLocaleString('vi-VN')}₫ (thiếu ${deficit.toLocaleString('vi-VN')}₫)${refSuffix} lúc ${timeLabel}`;
                const updatedNote = order.note ? `${order.note} | ${warningNote}` : warningNote;

                await orderRepository.updateStatus(order.id, order.status, { note: updatedNote });

                notificationEventService.emitAdminEvent('payment_warning', {
                    orderId: order.id,
                    orderCode: order.code,
                    customerName: order.customerName,
                    expectedAmount: expectedTotal,
                    receivedAmount,
                    deficit,
                    transactionRef: tx.transactionRef,
                    message: warningNote
                });

                results.push({
                    status: 'underpaid',
                    orderId: order.id,
                    orderCode: order.code,
                    expectedAmount: expectedTotal,
                    receivedAmount,
                    deficit,
                    transactionRef: tx.transactionRef
                });
                continue;
            }

            // Giao dịch đủ tiền -> Tự động xác nhận thanh toán (và xử lý khôi phục nếu đơn vừa quá hạn 15 phút)
            try {
                const confirmed = await this.confirmQrPayment(order.code || order.id, {
                    actor: 'webhook',
                    transactionRef: tx.transactionRef,
                    paidAmount: receivedAmount,
                    gateway: tx.gateway
                });

                results.push({
                    status: confirmed.alreadyPaid ? 'already_paid' : 'confirmed',
                    orderId: confirmed.order.id,
                    orderCode: confirmed.order.code,
                    orderStatus: confirmed.order.status,
                    paymentStatus: confirmed.order.paymentStatus,
                    receivedAmount,
                    transactionRef: tx.transactionRef
                });
            } catch (err) {
                // Nếu đơn quá hạn 15 phút bị hủy và hiện tại hết tồn kho -> vẫn ghi nhận đã nhận tiền để Admin xử lý hoàn tiền/nhập kho
                if (order.status === ORDER_STATUS.CANCELLED) {
                    const timeLabel = new Date().toLocaleString('vi-VN');
                    const refSuffix = tx.transactionRef ? ` (Mã GD: ${tx.transactionRef})` : '';
                    const lateWarning = `[CẢNH BÁO THANH TOÁN TRỄ - HẾT KHO] Webhook [${tx.gateway}] đã nhận ${receivedAmount.toLocaleString('vi-VN')}₫ sau khi đơn quá hạn hủy nhưng không đủ tồn kho (${err.message})${refSuffix} lúc ${timeLabel}`;
                    const updatedNote = order.note ? `${order.note} | ${lateWarning}` : lateWarning;

                    await orderRepository.confirmPayment(order.id, {
                        paymentStatus: PAYMENT_STATUS.PAID,
                        status: ORDER_STATUS.CANCELLED,
                        note: updatedNote
                    });

                    notificationEventService.emitAdminEvent('payment_warning', {
                        orderId: order.id,
                        orderCode: order.code,
                        customerName: order.customerName,
                        expectedAmount: expectedTotal,
                        receivedAmount,
                        transactionRef: tx.transactionRef,
                        message: lateWarning
                    });

                    results.push({
                        status: 'late_payment_out_of_stock',
                        orderId: order.id,
                        orderCode: order.code,
                        receivedAmount,
                        transactionRef: tx.transactionRef,
                        message: err.message
                    });
                } else {
                    throw err;
                }
            }
        }

        return {
            processedCount: results.filter(r => r.status === 'confirmed').length,
            totalTransactions: results.length,
            results
        };
    }

    getAllowedAdminNextStatuses(order) {
        const currentStatus = String(order?.status || ORDER_STATUS.PENDING);
        const isPaid = order?.paymentStatus === PAYMENT_STATUS.PAID;

        if (currentStatus === ORDER_STATUS.PENDING) {
            return isPaid
                ? [ORDER_STATUS.PROCESSING]
                : [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED];
        }
        if (currentStatus === ORDER_STATUS.PROCESSING) {
            return isPaid
                ? [ORDER_STATUS.SHIPPING]
                : [ORDER_STATUS.SHIPPING, ORDER_STATUS.CANCELLED];
        }
        if (currentStatus === ORDER_STATUS.SHIPPING) {
            return [ORDER_STATUS.COMPLETED];
        }
        return [];
    }

    validateAdminStatusTransition(order, nextStatus) {
        if (!order) {
            const err = new Error(MESSAGES.ORDER.NOT_FOUND);
            err.statusCode = 404;
            throw err;
        }
        if (nextStatus === undefined || nextStatus === null || nextStatus === '' || nextStatus === order.status) {
            return true;
        }

        const validStatuses = Object.values(ORDER_STATUS);
        if (!validStatuses.includes(nextStatus)) {
            const err = new Error('Trạng thái đơn hàng không hợp lệ');
            err.statusCode = 400;
            throw err;
        }

        if (order.status === ORDER_STATUS.COMPLETED) {
            const err = new Error('Đơn hàng đã hoàn thành, không thể thay đổi trạng thái');
            err.statusCode = 400;
            throw err;
        }

        if (order.status === ORDER_STATUS.CANCELLED) {
            const err = new Error('Đơn hàng đã bị hủy, không thể khôi phục trạng thái trực tiếp');
            err.statusCode = 400;
            throw err;
        }

        if (nextStatus === ORDER_STATUS.CANCELLED && order.paymentStatus === PAYMENT_STATUS.PAID) {
            const msg = order.status === ORDER_STATUS.SHIPPING
                ? 'Đơn hàng đã thanh toán và đang giao hàng, không thể hủy'
                : 'Đơn hàng đã thanh toán thành công, không thể hủy trực tiếp! Vui lòng mở Chi tiết đơn hàng và dùng chức năng "Hủy & Xác nhận hoàn tiền" kèm lý do và mã giao dịch chuyển hoàn.';
            const err = new Error(msg);
            err.statusCode = 400;
            throw err;
        }

        const allowed = this.getAllowedAdminNextStatuses(order);
        if (!allowed.includes(nextStatus)) {
            const err = new Error('Không thể chuyển ngược hoặc nhảy cóc trạng thái đơn hàng (chỉ hỗ trợ chuyển 1 chiều: Chờ xác nhận → Đã xác nhận • Đang xử lý → Đang giao → Hoàn thành)');
            err.statusCode = 400;
            throw err;
        }

        return true;
    }

    async updateOrderStatus(id, status) {
        const validStatuses = Object.values(ORDER_STATUS);
        if (!validStatuses.includes(status)) {
            const err = new Error('Trạng thái đơn hàng không hợp lệ');
            err.statusCode = 400;
            throw err;
        }

        const existing = await orderRepository.findById(id);
        if (!existing) {
            const err = new Error(MESSAGES.ORDER.NOT_FOUND);
            err.statusCode = 404;
            throw err;
        }

        this.validateAdminStatusTransition(existing, status);

        const order = await orderRepository.updateStatus(existing.id, status);
        if (!order) {
            const err = new Error(MESSAGES.ORDER.NOT_FOUND);
            err.statusCode = 404;
            throw err;
        }

        if (existing.status !== ORDER_STATUS.CANCELLED && order.status === ORDER_STATUS.CANCELLED) {
            notificationEventService.emitAdminEvent('order_cancelled', {
                orderId: order.id,
                orderCode: order.code,
                customerName: order.customerName,
                total: Number(order.total || 0),
                reason: 'Admin hủy đơn hàng chưa thanh toán',
                source: 'admin'
            });
        } else {
            notificationEventService.emitAdminEvent('order_updated', {
                orderId: order.id,
                orderCode: order.code,
                status: order.status,
                paymentStatus: order.paymentStatus
            });
        }

        return order;
    }

    async refundAndCancelPaidOrder(id, { reason = '', refundTransactionRef = '', adminUser = null } = {}) {
        const order = typeof orderRepository.findByIdOrCode === 'function'
            ? await orderRepository.findByIdOrCode(id)
            : await orderRepository.findById(id);
        if (!order) {
            const err = new Error(MESSAGES.ORDER.NOT_FOUND);
            err.statusCode = 404;
            throw err;
        }

        if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
            const err = new Error('Chỉ áp dụng quy trình "Hủy & Hoàn tiền" cho đơn hàng đã thanh toán');
            err.statusCode = 400;
            throw err;
        }

        if (order.status !== ORDER_STATUS.PROCESSING && order.status !== ORDER_STATUS.PENDING) {
            const err = new Error('Chỉ có thể hủy & hoàn tiền khi đơn hàng chưa bàn giao vận chuyển (trước trạng thái Đang giao)');
            err.statusCode = 400;
            throw err;
        }

        const cleanReason = String(reason || '').trim();
        if (cleanReason.length < 5) {
            const err = new Error('Vui lòng nhập lý do hủy đơn (tối thiểu 5 ký tự)');
            err.statusCode = 400;
            throw err;
        }

        const cleanRef = String(refundTransactionRef || '').trim();
        if (cleanRef.length < 4) {
            const err = new Error('Vui lòng nhập mã giao dịch chuyển hoàn ngân hàng (tối thiểu 4 ký tự) để đối soát');
            err.statusCode = 400;
            throw err;
        }

        const timeLabel = new Date().toLocaleString('vi-VN');
        const adminLabel = adminUser?.email || adminUser?.name || 'Admin';
        const amountFormatted = `${Number(order.total || 0).toLocaleString('vi-VN')}₫`;
        const refundNote = `[ADMIN HỦY & HOÀN TIỀN] Lý do: ${cleanReason} | Mã GD hoàn tiền: ${cleanRef} | Đã hoàn ${amountFormatted} bởi ${adminLabel} lúc ${timeLabel}`;
        const updatedNote = order.note ? `${order.note} | ${refundNote}` : refundNote;

        const cancelled = await orderRepository.updateStatus(order.id, ORDER_STATUS.CANCELLED, {
            paymentStatus: PAYMENT_STATUS.REFUNDED,
            note: updatedNote
        });
        const finalOrder = cancelled || order;

        notificationEventService.emitAdminEvent('order_cancelled', {
            orderId: finalOrder.id,
            orderCode: finalOrder.code,
            customerName: finalOrder.customerName,
            total: Number(finalOrder.total || 0),
            paymentStatus: finalOrder.paymentStatus,
            refundTransactionRef: cleanRef,
            reason: refundNote,
            source: 'admin_refund'
        });

        if (finalOrder.userId && typeof orderRepository.createCustomerNotification === 'function') {
            await orderRepository.createCustomerNotification({
                userId: finalOrder.userId,
                title: `Đơn hàng #${finalOrder.code || finalOrder.id} đã hủy & hoàn tiền`,
                content: `Cửa hàng đã hủy đơn hàng và xác nhận chuyển hoàn ${amountFormatted} (Mã GD hoàn tiền: ${cleanRef}). Lý do: ${cleanReason}.`,
                type: 'order',
                link: 'account.html'
            });
        }

        return finalOrder;
    }

    async cancelOrder(id, userId, reason = '') {
        const order = await orderRepository.findById(id);
        if (!order) {
            throw new Error(MESSAGES.ORDER.NOT_FOUND);
        }

        if (Number(order.userId) !== Number(userId)) {
            const err = new Error('Bạn không có quyền hủy đơn hàng này');
            err.statusCode = 403;
            throw err;
        }

        if (order.paymentStatus === PAYMENT_STATUS.PAID) {
            throw new Error('Đơn hàng đã thanh toán thành công, không thể tự hủy');
        }

        if (order.status !== ORDER_STATUS.PENDING) {
            throw new Error('Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận');
        }

        const cleanReason = String(reason || '').trim();
        const cancelNote = cleanReason ? `Khách hàng hủy: ${cleanReason}` : 'Khách hàng tự hủy đơn';
        const updatedNote = order.note ? `${order.note} | ${cancelNote}` : cancelNote;

        const cancelled = await orderRepository.updateStatus(order.id, ORDER_STATUS.CANCELLED, { note: updatedNote });

        notificationEventService.emitAdminEvent('order_cancelled', {
            orderId: cancelled?.id || order.id,
            orderCode: cancelled?.code || order.code,
            customerName: cancelled?.customerName || order.customerName,
            total: Number(cancelled?.total || order.total || 0),
            reason: cancelNote,
            source: 'customer'
        });

        return cancelled;
    }
}

module.exports = new OrderService();
