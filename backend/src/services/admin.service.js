const { Op } = require('sequelize');
const productRepository = require('../repositories/product.repository');
const orderRepository = require('../repositories/order.repository');
const userRepository = require('../repositories/user.repository');
const { Product, Accessory, Order, Review, Setting, sequelize } = require('../models');
const { ROLES, ORDER_STATUS, PAYMENT_STATUS, QR_PAYMENT_METHODS } = require('../constants');

const ADMIN_NOTIF_READ_KEY = 'admin_notifications_read_ids';

class AdminService {
    async getDashboardStats() {
        const [
            totalProducts,
            totalOrders,
            totalCustomers,
            totalRevenue,
            productCategories,
            totalAccessories,
            totalAccessoryStock
        ] = await Promise.all([
            productRepository.count(),
            orderRepository.count(),
            userRepository.findAll({ role: ROLES.USER }).then(users => users.length),
            orderRepository.sumRevenue(),
            Product.findAll({
                attributes: [
                    'category',
                    [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
                    [sequelize.fn('SUM', sequelize.col('stock')), 'totalStock']
                ],
                group: ['category'],
                raw: true
            }).catch(() => []),
            Accessory.count().catch(() => 0),
            Accessory.sum('stock').catch(() => 0)
        ]);

        const categoryMap = {
            phone: { key: 'phone', name: 'Điện thoại', count: 0, stock: 0, icon: 'fa-mobile-alt', color: '#0d6efd' },
            accessory: { key: 'accessory', name: 'Phụ kiện', count: totalAccessories || 0, stock: Number(totalAccessoryStock) || 0, icon: 'fa-headphones', color: '#fd7e14' },
            other: { key: 'other', name: 'Khác', count: 0, stock: 0, icon: 'fa-box', color: '#6c757d' }
        };

        if (Array.isArray(productCategories)) {
            productCategories.forEach(item => {
                const catKey = (item.category || '').toLowerCase();
                if (categoryMap[catKey]) {
                    categoryMap[catKey].count = Number(item.count) || 0;
                    categoryMap[catKey].stock = Number(item.totalStock) || 0;
                } else if (catKey) {
                    categoryMap.other.count += Number(item.count) || 0;
                    categoryMap.other.stock += Number(item.totalStock) || 0;
                }
            });
        }

        return {
            totalProducts,
            totalOrders,
            totalCustomers,
            totalRevenue: Number(totalRevenue),
            byCategory: categoryMap
        };
    }

    async _getReadNotificationIds() {
        try {
            const row = await Setting.findOne({ where: { key: ADMIN_NOTIF_READ_KEY } });
            if (!row || !row.value) return new Set();
            const parsed = JSON.parse(row.value);
            return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
        } catch (e) {
            return new Set();
        }
    }

    async _saveReadNotificationIds(idSet) {
        const list = Array.from(idSet).slice(-300);
        const valueStr = JSON.stringify(list);
        const existing = await Setting.findOne({ where: { key: ADMIN_NOTIF_READ_KEY } });
        if (existing) {
            await existing.update({ value: valueStr });
        } else {
            await Setting.create({ key: ADMIN_NOTIF_READ_KEY, value: valueStr });
        }
        return list;
    }

    /**
     * Tổng hợp thông báo quản trị cho Admin:
     * 1. Đơn hàng mới chờ xác nhận (pending)
     * 2. Đơn hàng QR đã thanh toán thành công (paid) & cảnh báo thanh toán QR (thiếu tiền / thanh toán trễ)
     * 3. Khách hàng tự hủy đơn hoặc quá hạn thanh toán QR tự hủy (cancelled)
     * 4. Đánh giá mới chờ duyệt (pending)
     * 5. Sản phẩm & Phụ kiện tồn kho thấp (stock <= threshold)
     */
    async getNotifications(lowStockThreshold = 5) {
        const threshold = Math.max(1, Number(lowStockThreshold) || 5);
        if (typeof orderRepository.expireStaleQrOrders === 'function') {
            await orderRepository.expireStaleQrOrders().catch(() => {});
        }

        const [
            pendingOrders,
            paidQrOrders,
            paymentWarningOrders,
            cancelledOrders,
            pendingReviews,
            lowStockProducts,
            lowStockAccessories,
            readIds
        ] = await Promise.all([
            Order.findAll({
                where: { status: ORDER_STATUS.PENDING },
                order: [['createdAt', 'DESC']],
                limit: 20,
                attributes: ['id', 'code', 'customerName', 'total', 'paymentMethod', 'paymentStatus', 'createdAt']
            }).catch(() => []),
            Order.findAll({
                where: {
                    paymentMethod: { [Op.in]: QR_PAYMENT_METHODS },
                    paymentStatus: PAYMENT_STATUS.PAID,
                    status: { [Op.ne]: ORDER_STATUS.CANCELLED }
                },
                order: [['updatedAt', 'DESC']],
                limit: 20,
                attributes: ['id', 'code', 'customerName', 'total', 'paymentMethod', 'paymentStatus', 'status', 'note', 'updatedAt', 'createdAt']
            }).catch(() => []),
            Order.findAll({
                where: {
                    note: { [Op.like]: '%CẢNH BÁO%' }
                },
                order: [['updatedAt', 'DESC']],
                limit: 15,
                attributes: ['id', 'code', 'customerName', 'total', 'paymentMethod', 'paymentStatus', 'status', 'note', 'updatedAt', 'createdAt']
            }).catch(() => []),
            Order.findAll({
                where: {
                    status: ORDER_STATUS.CANCELLED,
                    [Op.or]: [
                        { note: { [Op.like]: '%Khách hàng%' } },
                        { note: { [Op.like]: '%quá hạn thanh toán QR%' } },
                        { note: { [Op.like]: '%HỦY & HOÀN TIỀN%' } }
                    ]
                },
                order: [['updatedAt', 'DESC']],
                limit: 20,
                attributes: ['id', 'code', 'customerName', 'note', 'total', 'updatedAt', 'createdAt']
            }).catch(() => []),
            Review.findAll({
                where: { status: 'pending' },
                include: [{ model: Product, as: 'product', attributes: ['id', 'name'] }],
                order: [['createdAt', 'DESC']],
                limit: 20
            }).catch(() => []),
            Product.findAll({
                where: { stock: { [Op.lte]: threshold } },
                order: [['stock', 'ASC'], ['id', 'DESC']],
                limit: 30,
                attributes: ['id', 'name', 'brand', 'stock', 'updatedAt']
            }).catch(() => []),
            Accessory.findAll({
                where: { stock: { [Op.lte]: threshold } },
                order: [['stock', 'ASC'], ['id', 'DESC']],
                limit: 20,
                attributes: ['id', 'name', 'stock', 'updatedAt']
            }).catch(() => []),
            this._getReadNotificationIds()
        ]);

        const notifications = [];

        pendingOrders.forEach(o => {
            const id = `order:${o.id}`;
            const isQrPending = QR_PAYMENT_METHODS.includes(String(o.paymentMethod || '').toLowerCase()) && o.paymentStatus !== PAYMENT_STATUS.PAID;
            const statusHint = isQrPending ? `Chờ thanh toán QR ${(o.paymentMethod || '').toUpperCase()}` : 'Chờ xác nhận';
            notifications.push({
                id,
                kind: 'order',
                title: `Đơn hàng mới #${o.code || o.id}`,
                detail: `Khách: ${o.customerName || 'Khách hàng'} • ${Number(o.total || 0).toLocaleString('vi-VN')}₫ (${statusHint})`,
                targetSection: 'orders',
                createdAt: o.createdAt,
                unread: !readIds.has(id)
            });
        });

        const orderStatusLabelMap = {
            pending: 'Chờ xác nhận',
            processing: 'Đã xác nhận • Đang xử lý',
            shipping: 'Đang giao hàng',
            completed: 'Hoàn thành'
        };

        paidQrOrders.forEach(o => {
            const id = `payment:${o.id}`;
            const methodLabel = String(o.paymentMethod || 'QR').toUpperCase();
            const noteText = String(o.note || '');
            const sourceHint = noteText.includes('Webhook')
                ? 'Webhook tự động'
                : noteText.includes('Admin xác nhận')
                    ? 'Admin xác nhận'
                    : 'Đã đối soát QR';
            const stLabel = orderStatusLabelMap[o.status] || 'Đang xử lý';

            notifications.push({
                id,
                kind: 'payment',
                severity: 'success',
                title: `Thanh toán QR thành công #${o.code || o.id}`,
                detail: `${o.customerName || 'Khách hàng'} • +${Number(o.total || 0).toLocaleString('vi-VN')}₫ (${methodLabel} • ${sourceHint} • ${stLabel})`,
                targetSection: 'orders',
                createdAt: o.updatedAt || o.createdAt,
                unread: !readIds.has(id)
            });
        });

        paymentWarningOrders.forEach(o => {
            const noteText = String(o.note || '').trim();
            const warnSnippet = noteText.split('|').reverse().find(part => part.includes('CẢNH BÁO'))?.trim() || noteText;
            const id = `payment_warn:${o.id}:${new Date(o.updatedAt || o.createdAt || 0).getTime()}`;
            notifications.push({
                id,
                kind: 'payment',
                severity: 'warning',
                title: `Cảnh báo thanh toán QR #${o.code || o.id}`,
                detail: `${o.customerName || 'Khách hàng'} • ${warnSnippet}`,
                targetSection: 'orders',
                createdAt: o.updatedAt || o.createdAt,
                unread: !readIds.has(id)
            });
        });

        cancelledOrders.forEach(o => {
            const id = `cancel:${o.id}`;
            const noteText = String(o.note || '').trim();
            const isQrTimeout = noteText.includes('quá hạn thanh toán QR');
            const isAdminRefund = noteText.includes('HỦY & HOÀN TIỀN');
            const cancelSnippet = noteText.split('|').reverse().find(part =>
                part.includes('HỦY & HOÀN TIỀN') || part.includes('Khách hàng') || part.includes('quá hạn thanh toán QR')
            )?.trim()
                || (isQrTimeout ? 'Quá hạn thanh toán QR (15 phút)' : isAdminRefund ? 'Admin hủy & hoàn tiền' : 'Khách hàng tự hủy đơn');
            notifications.push({
                id,
                kind: 'cancel',
                title: isAdminRefund
                    ? `Hủy & hoàn tiền đơn #${o.code || o.id}`
                    : isQrTimeout
                        ? `Hủy đơn QR quá hạn #${o.code || o.id}`
                        : `Khách hủy đơn #${o.code || o.id}`,
                detail: `${o.customerName || 'Khách hàng'} • ${cancelSnippet}`,
                targetSection: 'orders',
                createdAt: o.updatedAt || o.createdAt,
                unread: !readIds.has(id)
            });
        });

        pendingReviews.forEach(r => {
            const id = `review:${r.id}`;
            const productName = r.product?.name || `Sản phẩm #${r.productId}`;
            notifications.push({
                id,
                kind: 'review',
                title: `Đánh giá mới chờ duyệt (${r.rating || 5}★)`,
                detail: `${productName} — "${String(r.comment || '').slice(0, 60)}"`,
                targetSection: 'reviews',
                createdAt: r.createdAt,
                unread: !readIds.has(id)
            });
        });

        lowStockProducts.forEach(p => {
            const stockNum = Number(p.stock || 0);
            const id = `product_stock:${p.id}:${stockNum}`;
            notifications.push({
                id,
                kind: 'stock',
                title: stockNum === 0 ? `Hết hàng: ${p.name}` : `Tồn kho gần hết: ${p.name}`,
                detail: stockNum === 0 ? 'Tồn kho: 0 máy — Cần nhập thêm hàng' : `Chỉ còn ${stockNum} máy trong kho (Ngưỡng ≤ ${threshold})`,
                targetSection: 'products',
                createdAt: p.updatedAt || new Date(),
                unread: !readIds.has(id)
            });
        });

        lowStockAccessories.forEach(a => {
            const stockNum = Number(a.stock || 0);
            const id = `accessory_stock:${a.id}:${stockNum}`;
            notifications.push({
                id,
                kind: 'stock',
                title: stockNum === 0 ? `Hết phụ kiện: ${a.name}` : `Phụ kiện sắp hết: ${a.name}`,
                detail: stockNum === 0 ? 'Tồn kho: 0 phụ kiện — Cần nhập thêm' : `Chỉ còn ${stockNum} phụ kiện trong kho (Ngưỡng ≤ ${threshold})`,
                targetSection: 'accessories',
                createdAt: a.updatedAt || new Date(),
                unread: !readIds.has(id)
            });
        });

        notifications.sort((a, b) => {
            if (Boolean(b.unread) !== Boolean(a.unread)) {
                return b.unread ? 1 : -1;
            }
            return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });

        const counts = {
            all: notifications.length,
            order: notifications.filter(n => n.kind === 'order').length,
            payment: notifications.filter(n => n.kind === 'payment').length,
            cancel: notifications.filter(n => n.kind === 'cancel').length,
            review: notifications.filter(n => n.kind === 'review').length,
            stock: notifications.filter(n => n.kind === 'stock').length
        };

        return {
            unreadCount: notifications.filter(n => n.unread).length,
            counts,
            notifications
        };
    }

    async markNotificationsRead(ids = []) {
        const readSet = await this._getReadNotificationIds();
        if (Array.isArray(ids) && ids.length > 0) {
            ids.forEach(id => {
                if (id) readSet.add(String(id));
            });
        } else {
            const current = await this.getNotifications();
            (current.notifications || []).forEach(n => readSet.add(String(n.id)));
        }
        await this._saveReadNotificationIds(readSet);
        return await this.getNotifications();
    }

    /**
     * Thống kê doanh thu thực tế từ đơn Hoàn thành hoặc đơn đã thanh toán QR (chưa hủy)
     * @param {'day'|'month'|'year'} period
     */
    async getRevenueStats(period = 'month') {
        const normalizedPeriod = ['day', 'month', 'year'].includes(String(period)) ? String(period) : 'month';

        const completedOrders = await Order.findAll({
            where: {
                [Op.or]: [
                    { status: ORDER_STATUS.COMPLETED },
                    {
                        paymentStatus: PAYMENT_STATUS.PAID,
                        status: { [Op.ne]: ORDER_STATUS.CANCELLED }
                    }
                ]
            },
            attributes: ['id', 'total', 'createdAt'],
            order: [['createdAt', 'ASC']],
            raw: true
        });

        const now = new Date();
        const currentYear = now.getFullYear();

        const toLocalDateKey = (d) => {
            const dt = new Date(d);
            const y = dt.getFullYear();
            const m = String(dt.getMonth() + 1).padStart(2, '0');
            const day = String(dt.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };

        let labels = [];
        let data = [];
        let orderCounts = [];

        if (normalizedPeriod === 'day') {
            const bucketMap = new Map();
            const keys = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
                const key = toLocalDateKey(d);
                const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
                keys.push(key);
                bucketMap.set(key, { label, revenue: 0, count: 0 });
            }

            completedOrders.forEach(o => {
                if (!o.createdAt) return;
                const key = toLocalDateKey(o.createdAt);
                const bucket = bucketMap.get(key);
                if (bucket) {
                    bucket.revenue += Number(o.total || 0);
                    bucket.count += 1;
                }
            });

            labels = keys.map(k => bucketMap.get(k).label);
            data = keys.map(k => Math.round(bucketMap.get(k).revenue));
            orderCounts = keys.map(k => bucketMap.get(k).count);
        } else if (normalizedPeriod === 'year') {
            const yearSet = new Set([currentYear - 2, currentYear - 1, currentYear]);
            const yearMap = new Map();

            completedOrders.forEach(o => {
                if (!o.createdAt) return;
                const y = new Date(o.createdAt).getFullYear();
                if (!Number.isNaN(y)) {
                    yearSet.add(y);
                    const prev = yearMap.get(y) || { revenue: 0, count: 0 };
                    prev.revenue += Number(o.total || 0);
                    prev.count += 1;
                    yearMap.set(y, prev);
                }
            });

            const sortedYears = Array.from(yearSet).sort((a, b) => a - b);
            labels = sortedYears.map(y => String(y));
            data = sortedYears.map(y => Math.round(yearMap.get(y)?.revenue || 0));
            orderCounts = sortedYears.map(y => yearMap.get(y)?.count || 0);
        } else {
            // month: 12 tháng của năm hiện tại
            const monthRevenues = Array(12).fill(0);
            const monthCounts = Array(12).fill(0);

            completedOrders.forEach(o => {
                if (!o.createdAt) return;
                const dt = new Date(o.createdAt);
                if (dt.getFullYear() === currentYear) {
                    const mIdx = dt.getMonth();
                    monthRevenues[mIdx] += Number(o.total || 0);
                    monthCounts[mIdx] += 1;
                }
            });

            labels = Array.from({ length: 12 }, (_, idx) => `T${idx + 1}`);
            data = monthRevenues.map(v => Math.round(v));
            orderCounts = monthCounts;
        }

        const totalRevenue = data.reduce((sum, v) => sum + v, 0);
        const totalOrders = orderCounts.reduce((sum, c) => sum + c, 0);

        return {
            period: normalizedPeriod,
            year: currentYear,
            labels,
            data,
            orderCounts,
            totalRevenue,
            totalOrders
        };
    }
}

module.exports = new AdminService();
