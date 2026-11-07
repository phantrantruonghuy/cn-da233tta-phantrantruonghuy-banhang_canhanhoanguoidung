const { Order, OrderItem, Product, sequelize } = require('../models');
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
                    productId: item.productId || item.id || null,
                    productName: item.name || item.productName,
                    productImage: item.image || item.productImage,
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

    async updateStatus(id, status, extraFields = {}) {
        const transaction = await sequelize.transaction();
        try {
            const order = await Order.findByPk(id, {
                include: [{ model: OrderItem, as: 'items' }],
                transaction
            });
            if (!order) {
                await transaction.rollback();
                return null;
            }

            const previousStatus = order.status;
            const nextStatus = status !== undefined ? status : previousStatus;

            // Khi đơn hàng chuyển sang 'completed' (Hoàn thành) -> Trừ tồn kho theo số sản phẩm khách đặt
            if (previousStatus !== 'completed' && nextStatus === 'completed') {
                for (const item of (order.items || [])) {
                    const qty = Math.max(1, Number(item.quantity || 1));
                    let product = null;
                    if (item.productId) {
                        product = await Product.findByPk(item.productId, { transaction });
                    }
                    if (!product && item.productName) {
                        product = await Product.findOne({
                            where: { name: item.productName },
                            transaction
                        });
                    }
                    if (product) {
                        const currentStock = Number(product.stock ?? 20);
                        const newStock = Math.max(0, currentStock - qty);
                        await product.update({ stock: newStock }, { transaction });
                    }
                }
            }
            // Nếu đơn hàng đã 'completed' nhưng bị chuyển sang 'cancelled' -> Hoàn lại tồn kho
            else if (previousStatus === 'completed' && nextStatus === 'cancelled') {
                for (const item of (order.items || [])) {
                    const qty = Math.max(1, Number(item.quantity || 1));
                    let product = null;
                    if (item.productId) {
                        product = await Product.findByPk(item.productId, { transaction });
                    }
                    if (!product && item.productName) {
                        product = await Product.findOne({
                            where: { name: item.productName },
                            transaction
                        });
                    }
                    if (product) {
                        const currentStock = Number(product.stock ?? 20);
                        const totalStock = Number(product.totalStock || 30);
                        const newStock = Math.min(totalStock, currentStock + qty);
                        await product.update({ stock: newStock }, { transaction });
                    }
                }
            }

            await order.update({
                ...extraFields,
                status: nextStatus
            }, { transaction });

            await transaction.commit();
            return await this.findById(order.id);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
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
