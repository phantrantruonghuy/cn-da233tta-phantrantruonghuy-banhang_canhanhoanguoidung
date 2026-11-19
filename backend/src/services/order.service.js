const orderRepository = require('../repositories/order.repository');
const { generateOrderVietQr } = require('../utils/vietqr.util');
const {
    MESSAGES,
    ORDER_STATUS,
    PAYMENT_STATUS,
    QR_PAYMENT_METHODS,
    QR_PAYMENT_TIMEOUT_MS
} = require('../constants');

class OrderService {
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
        return cancelled || order;
    }

    async _attachQrPaymentInfo(order) {
        if (!order) return order;
        const plain = typeof order.toJSON === 'function' ? order.toJSON() : { ...order };
        const method = String(plain.paymentMethod || '').toLowerCase();
        if (!QR_PAYMENT_METHODS.includes(method)) {
            return plain;
        }
        const qrData = await generateOrderVietQr({
            amount: Number(plain.total || 0),
            orderCode: plain.code || String(plain.id || ''),
            paymentMethod: method
        });
        plain.paymentInfo = {
            ...(plain.paymentInfo || {}),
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
            qrData
        };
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

        // Tạo mã đơn hàng duy nhất
        const code = `TGDD${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;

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
        return await this._attachQrPaymentInfo(created);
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

    async confirmQrPayment(idOrCode, { actor = 'customer', userId = null, orderCode = '', transactionRef = '' } = {}) {
        const found = typeof orderRepository.findByIdOrCode === 'function'
            ? await orderRepository.findByIdOrCode(idOrCode)
            : await orderRepository.findById(idOrCode);
        if (!found) {
            const err = new Error(MESSAGES.ORDER.NOT_FOUND);
            err.statusCode = 404;
            throw err;
        }

        const order = await this._expireSingleOrderIfNeeded(found);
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

        if (order.paymentStatus === PAYMENT_STATUS.PAID && order.status === ORDER_STATUS.COMPLETED) {
            return { order, alreadyPaid: true };
        }

        const timeLabel = new Date().toLocaleString('vi-VN');
        const actorLabel = actor === 'admin'
            ? 'Admin xác nhận đã nhận tiền chuyển khoản QR'
            : 'Khách hàng xác nhận chuyển khoản QR thành công';
        const refLabel = String(transactionRef || '').trim() ? ` (Mã GD: ${String(transactionRef).trim()})` : '';
        const paymentNote = `${actorLabel} [${method.toUpperCase()}] lúc ${timeLabel}${refLabel}`;
        const updatedNote = order.note ? `${order.note} | ${paymentNote}` : paymentNote;

        const updatedOrder = await orderRepository.confirmPayment(order.id, {
            paymentStatus: PAYMENT_STATUS.PAID,
            status: ORDER_STATUS.COMPLETED,
            note: updatedNote
        });

        return { order: updatedOrder, alreadyPaid: false };
    }

    async updateOrderStatus(id, status) {
        const validStatuses = Object.values(ORDER_STATUS);
        if (!validStatuses.includes(status)) {
            throw new Error('Trạng thái đơn hàng không hợp lệ');
        }

        const order = await orderRepository.updateStatus(id, status);
        if (!order) {
            throw new Error(MESSAGES.ORDER.NOT_FOUND);
        }
        return order;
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

        return await orderRepository.updateStatus(order.id, ORDER_STATUS.CANCELLED, { note: updatedNote });
    }
}

module.exports = new OrderService();
