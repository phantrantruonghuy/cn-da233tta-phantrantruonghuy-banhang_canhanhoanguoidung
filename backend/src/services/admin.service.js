const productRepository = require('../repositories/product.repository');
const orderRepository = require('../repositories/order.repository');
const userRepository = require('../repositories/user.repository');
const { ROLES } = require('../constants');

class AdminService {
    async getDashboardStats() {
        const [totalProducts, totalOrders, totalCustomers, totalRevenue] = await Promise.all([
            productRepository.count(),
            orderRepository.count(),
            userRepository.findAll({ role: ROLES.USER }).then(users => users.length),
            orderRepository.sumRevenue()
        ]);

        return {
            totalProducts,
            totalOrders,
            totalCustomers,
            totalRevenue: Number(totalRevenue)
        };
    }
}

module.exports = new AdminService();
