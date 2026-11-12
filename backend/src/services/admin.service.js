const productRepository = require('../repositories/product.repository');
const orderRepository = require('../repositories/order.repository');
const userRepository = require('../repositories/user.repository');
const { Product, Accessory, sequelize } = require('../models');
const { ROLES } = require('../constants');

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
            laptop: { key: 'laptop', name: 'Laptop', count: 0, stock: 0, icon: 'fa-laptop', color: '#0dcaf0' },
            tablet: { key: 'tablet', name: 'Máy tính bảng', count: 0, stock: 0, icon: 'fa-tablet-alt', color: '#198754' },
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
}

module.exports = new AdminService();
