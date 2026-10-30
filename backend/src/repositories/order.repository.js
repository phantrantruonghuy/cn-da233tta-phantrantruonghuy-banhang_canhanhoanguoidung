const { Order, OrderItem, sequelize } = require('../models');
const { Op } = require('sequelize');

class OrderRepository {
    async findById(id) {
        return await Order.findByPk(id, {
            include: [{ model: OrderItem, as: 'items' }]
        });
    }

    async findByCode(code) {
        return await Order.findOne({
            where: { code },
            include: [{ model: OrderItem, as: 'items' }]
        });
    }

    async findByCodeOrPhone(keyword) {
        return await Order.findOne({
            where: {
                [Op.or]: [
                    { code: keyword },
                    { customerPhone: keyword }
                ]
            },
            include: [{ model: OrderItem, as: 'items' }],
            order: [['createdAt', 'DESC']]
        });
    }

    async findByUserId(userId) {
        return await Order.findAll({
            where: { userId },
            include: [{ model: OrderItem, as: 'items' }],
            order: [['createdAt', 'DESC']]
        });
    }

    async findAll({ limit = 50, page = 1, status } = {}) {
        const where = {};
        if (status) where.status = status;

        return await Order.findAll({
            where,
            include: [{ model: OrderItem, as: 'items' }],
            order: [['createdAt', 'DESC']],
            limit: Number(limit),
            offset: (Number(page) - 1) * Number(limit)
        });
    }

    async createWithItems(orderData, items) {
        const transaction = await sequelize.transaction();
        try {
            const order = await Order.create(orderData, { transaction });

            const orderItems = items.map(item => {
                const price = Number(item.price || 0);
                const quantity = Number(item.quantity || 1);
                return {
                    orderId: order.id,
                    productId: item.productId || null,
                    productName: item.name,
                    productImage: item.image,
                    price,
                    quantity,
                    subtotal: price * quantity
                };
            });

            await OrderItem.bulkCreate(orderItems, { transaction });
            await transaction.commit();

            return await this.findById(order.id);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async updateStatus(id, status) {
        const order = await Order.findByPk(id);
        if (!order) return null;
        return await order.update({ status });
    }

    async count() {
        return await Order.count();
    }

    async sumRevenue() {
        return await Order.sum('total', {
            where: { status: 'completed' }
        }) || 0;
    }
}

module.exports = new OrderRepository();
