const orderService = require('../services/order.service');
const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS, MESSAGES } = require('../constants');

class OrderController {
    async create(req, res, next) {
        try {
            const userId = req.user ? req.user.id : null;
            const order = await orderService.createOrder(req.body, userId);
            return sendSuccess(res, order, MESSAGES.ORDER.CREATE_SUCCESS, HTTP_STATUS.CREATED);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async track(req, res, next) {
        try {
            const keyword = req.query.keyword || req.query.code || req.query.phone;
            if (!keyword) {
                return sendError(res, 'Vui lòng cung cấp mã đơn hoặc số điện thoại', HTTP_STATUS.BAD_REQUEST);
            }
            const order = await orderService.trackOrder(keyword);
            return sendSuccess(res, order);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.NOT_FOUND);
        }
    }

    async getById(req, res, next) {
        try {
            const order = await orderService.getOrderById(req.params.id);
            return sendSuccess(res, order);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.NOT_FOUND);
        }
    }

    async getMyOrders(req, res, next) {
        try {
            const orders = await orderService.getUserOrders(req.user.id);
            return sendSuccess(res, orders);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getAll(req, res, next) {
        try {
            const orders = await orderService.getAllOrders(req.query);
            return sendSuccess(res, orders);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async updateStatus(req, res, next) {
        try {
            const { status } = req.body;
            const order = await orderService.updateOrderStatus(req.params.id, status);
            return sendSuccess(res, order, MESSAGES.ORDER.UPDATE_STATUS_SUCCESS);
        } catch (error) {
            return sendError(res, error.message, error.statusCode || HTTP_STATUS.BAD_REQUEST);
        }
    }

    async cancel(req, res, next) {
        try {
            const reason = req.body && req.body.reason ? req.body.reason : '';
            const order = await orderService.cancelOrder(req.params.id, req.user.id, reason);
            return sendSuccess(res, order, 'Hủy đơn hàng thành công');
        } catch (error) {
            return sendError(res, error.message, error.statusCode || HTTP_STATUS.BAD_REQUEST);
        }
    }

    async getPaymentStatus(req, res, next) {
        try {
            const statusPayload = await orderService.getPaymentStatus(req.params.id);
            return sendSuccess(res, statusPayload);
        } catch (error) {
            return sendError(res, error.message, error.statusCode || HTTP_STATUS.NOT_FOUND);
        }
    }

    async confirmQrPayment(req, res, next) {
        try {
            const userId = req.user ? req.user.id : null;
            const orderCode = req.body?.orderCode || '';
            const transactionRef = req.body?.transactionRef || '';
            const result = await orderService.confirmQrPayment(req.params.id, {
                actor: 'customer',
                userId,
                orderCode,
                transactionRef
            });
            return sendSuccess(
                res,
                result.order,
                result.alreadyPaid ? 'Đơn hàng đã được thanh toán trước đó' : MESSAGES.ORDER.PAYMENT_SUCCESS
            );
        } catch (error) {
            return sendError(res, error.message, error.statusCode || HTTP_STATUS.BAD_REQUEST);
        }
    }

    async handlePaymentWebhook(req, res, next) {
        try {
            const result = await orderService.handlePaymentWebhook(req.body || {}, req.headers || {});
            return sendSuccess(
                res,
                result,
                result.processedCount > 0
                    ? `Đã đối soát và tự động xác nhận ${result.processedCount} đơn hàng thanh toán QR`
                    : 'Đã tiếp nhận Webhook thanh toán'
            );
        } catch (error) {
            return sendError(res, error.message, error.statusCode || HTTP_STATUS.BAD_REQUEST);
        }
    }
}

module.exports = new OrderController();
