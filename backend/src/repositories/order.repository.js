const { Order, OrderItem, Product, Accessory, UserNotification, sequelize } = require('../models');
const { Op } = require('sequelize');
const { ORDER_STATUS, PAYMENT_STATUS, QR_PAYMENT_METHODS, QR_PAYMENT_TIMEOUT_MS } = require('../constants');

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

    async findByIdOrCode(idOrCode) {
        const raw = String(idOrCode ?? '').trim();
        if (!raw) return null;
        if (/^\d+$/.test(raw)) {
            const byId = await this.findById(Number(raw));
            if (byId) return byId;
        }
        return await this.findByCode(raw);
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

    async _resolveOrderTarget(item, transaction, withLock = false) {
        const queryOpts = { transaction };
        if (withLock && transaction && transaction.LOCK) {
            queryOpts.lock = transaction.LOCK.UPDATE;
        }

        const rawId = item.productId !== undefined && item.productId !== null
            ? String(item.productId)
            : (item.id !== undefined && item.id !== null ? String(item.id) : '');
        const itemName = item.productName || item.name || '';

        let product = null;
        let accessory = null;

        if (rawId) {
            if (!rawId.startsWith('acc_') && !isNaN(Number(rawId))) {
                product = await Product.findByPk(rawId, queryOpts);
            } else {
                const cleanAccId = rawId.replace(/^acc_/, '');
                if (!isNaN(Number(cleanAccId))) {
                    accessory = await Accessory.findByPk(cleanAccId, queryOpts);
                }
            }
        }

        if (!product && !accessory && itemName) {
            product = await Product.findOne({
                where: { name: itemName },
                ...queryOpts
            });
            if (!product) {
                accessory = await Accessory.findOne({
                    where: { name: itemName },
                    ...queryOpts
                });
            }
        }

        if (product) return { type: 'product', record: product };
        if (accessory) return { type: 'accessory', record: accessory };
        return null;
    }

    async _adjustStockForItems(items, mode, transaction) {
        // Gom tổng số lượng theo từng sản phẩm/phụ kiện để tránh đặt nhiều dòng vượt quá tồn kho
        const grouped = new Map();

        for (const item of (items || [])) {
            const qty = Math.floor(Number(item.quantity ?? 1));
            if (!Number.isFinite(qty) || qty <= 0) {
                throw new Error('Số lượng sản phẩm đặt mua phải lớn hơn 0');
            }

            const resolved = await this._resolveOrderTarget(item, transaction, true);
            if (!resolved) {
                if (mode === 'deduct') {
                    const label = item.productName || item.name || item.productId || 'không xác định';
                    throw new Error(`Sản phẩm "${label}" không tồn tại`);
                }
                continue;
            }

            const key = `${resolved.type}:${resolved.record.id}`;
            if (grouped.has(key)) {
                grouped.get(key).qty += qty;
            } else {
                grouped.set(key, { ...resolved, qty });
            }
        }

        for (const { record, qty } of grouped.values()) {
            const currentStock = Number(record.stock ?? 0);

            if (mode === 'deduct') {
                if (record.isActive === false || currentStock <= 0) {
                    throw new Error(`Sản phẩm "${record.name}" hiện tại đã hết hàng hoặc ngừng kinh doanh!`);
                }
                if (qty > currentStock) {
                    throw new Error(`Sản phẩm "${record.name}" chỉ còn ${currentStock} sản phẩm trong kho, không đủ cho số lượng ${qty} bạn đặt!`);
                }

                const newStock = currentStock - qty;
                const updateData = { stock: newStock };
                if (newStock === 0) {
                    updateData.isActive = false;
                }
                await record.update(updateData, { transaction });
            } else if (mode === 'restore') {
                const newStock = currentStock + qty;
                const updateData = { stock: newStock };
                if (newStock > 0 && !record.isActive) {
                    updateData.isActive = true;
                }
                await record.update(updateData, { transaction });
            }
        }
    }

    async createWithItems(orderData, items) {
        const transaction = await sequelize.transaction();
        try {
            // Kiểm tra và trừ tồn kho ngay khi tạo đơn hàng (có khóa FOR UPDATE chống đặt trùng vượt kho)
            await this._adjustStockForItems(items, 'deduct', transaction);

            const order = await Order.create(orderData, { transaction });

            const orderItems = items.map(item => {
                const price = Number(item.price || 0);
                const quantity = Math.floor(Number(item.quantity || 1));
                return {
                    orderId: order.id,
                    productId: (typeof item.productId === 'string' && (item.productId.startsWith('acc_') || isNaN(Number(item.productId)))) ? null : (item.productId || item.id || null),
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

            // Tồn kho đã được trừ ngay khi tạo đơn -> Hủy đơn sẽ hoàn lại tồn kho
            if (previousStatus !== 'cancelled' && nextStatus === 'cancelled') {
                await this._adjustStockForItems(order.items || [], 'restore', transaction);
            }
            // Nếu mở lại đơn từ trạng thái đã hủy -> Trừ lại tồn kho (có kiểm tra đủ hàng)
            else if (previousStatus === 'cancelled' && nextStatus !== 'cancelled') {
                await this._adjustStockForItems(order.items || [], 'deduct', transaction);
            }

            const updatePayload = {
                ...extraFields,
                status: nextStatus
            };
            if (previousStatus !== 'cancelled' && nextStatus === 'cancelled' && order.paymentStatus === PAYMENT_STATUS.PAID && extraFields.paymentStatus === undefined) {
                updatePayload.paymentStatus = PAYMENT_STATUS.REFUNDED;
            }

            await order.update(updatePayload, { transaction });

            await transaction.commit();
            return await this.findById(order.id);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async confirmPayment(id, { paymentStatus = PAYMENT_STATUS.PAID, status = ORDER_STATUS.PROCESSING, note } = {}) {
        const transaction = await sequelize.transaction();
        try {
            const queryOpts = {
                include: [{ model: OrderItem, as: 'items' }],
                transaction
            };
            if (transaction && transaction.LOCK) {
                queryOpts.lock = transaction.LOCK.UPDATE;
            }

            const order = await Order.findByPk(id, queryOpts);
            if (!order) {
                await transaction.rollback();
                return null;
            }

            if (order.status === ORDER_STATUS.CANCELLED && status !== ORDER_STATUS.CANCELLED) {
                await this._adjustStockForItems(order.items || [], 'deduct', transaction);
            }

            const updatePayload = {
                paymentStatus,
                status
            };
            if (note !== undefined) {
                updatePayload.note = note;
            }

            await order.update(updatePayload, { transaction });
            await transaction.commit();
            return await this.findById(order.id);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async createCustomerNotification({ userId, title, content, type = 'order', link = 'account.html' } = {}) {
        if (!userId || !UserNotification || typeof UserNotification.create !== 'function') {
            return null;
        }
        try {
            return await UserNotification.create({
                userId: Number(userId),
                title,
                content,
                type,
                link
            });
        } catch (err) {
            return null;
        }
    }

    async expireStaleQrOrders(timeoutMs = QR_PAYMENT_TIMEOUT_MS) {
        const cutoff = new Date(Date.now() - Number(timeoutMs || QR_PAYMENT_TIMEOUT_MS));
        const staleOrders = await Order.findAll({
            where: {
                paymentMethod: { [Op.in]: QR_PAYMENT_METHODS },
                status: ORDER_STATUS.PENDING,
                paymentStatus: PAYMENT_STATUS.UNPAID,
                createdAt: { [Op.lt]: cutoff }
            },
            attributes: ['id', 'note']
        });

        let expiredCount = 0;
        for (const stale of staleOrders) {
            const timeoutNote = 'Hệ thống tự động hủy đơn do quá hạn thanh toán QR (15 phút)';
            const updatedNote = stale.note ? `${stale.note} | ${timeoutNote}` : timeoutNote;
            await this.updateStatus(stale.id, ORDER_STATUS.CANCELLED, { note: updatedNote });
            expiredCount += 1;
        }
        return expiredCount;
    }

    async count() {
        return await Order.count();
    }

    async sumRevenue() {
        return await Order.sum('total', {
            where: {
                [Op.or]: [
                    { status: ORDER_STATUS.COMPLETED },
                    {
                        paymentStatus: PAYMENT_STATUS.PAID,
                        status: { [Op.ne]: ORDER_STATUS.CANCELLED }
                    }
                ]
            }
        }) || 0;
    }
}

module.exports = new OrderRepository();
