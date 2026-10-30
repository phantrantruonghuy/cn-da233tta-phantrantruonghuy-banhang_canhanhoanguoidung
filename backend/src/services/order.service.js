const orderRepository = require('../repositories/order.repository');
const { MESSAGES, ORDER_STATUS } = require('../constants');

class OrderService {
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
            status: ORDER_STATUS.PENDING,
            note: note || '',
            subtotal,
            shippingFee,
            discount,
            total
        };

        return await orderRepository.createWithItems(orderData, items);
    }

    async trackOrder(keyword) {
        const order = await orderRepository.findByCodeOrPhone(keyword);
        if (!order) {
            throw new Error(MESSAGES.ORDER.NOT_FOUND);
        }
        return order;
    }

    async getOrderById(id) {
        const order = await orderRepository.findById(id);
        if (!order) {
            throw new Error(MESSAGES.ORDER.NOT_FOUND);
        }
        return order;
    }

    async getUserOrders(userId) {
        return await orderRepository.findByUserId(userId);
    }

    async getAllOrders(filter) {
        return await orderRepository.findAll(filter);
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
}

module.exports = new OrderService();
