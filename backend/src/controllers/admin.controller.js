const adminService = require('../services/admin.service');
const userRepository = require('../repositories/user.repository');
const { sendSuccess, sendError } = require('../utils/response.util');
const { ROLES } = require('../constants');

class AdminController {
    async getStats(req, res, next) {
        try {
            const stats = await adminService.getDashboardStats();
            return sendSuccess(res, stats);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getCustomers(req, res, next) {
        try {
            const customers = await userRepository.findAll({ role: ROLES.USER });
            return sendSuccess(res, customers);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async deleteCustomer(req, res, next) {
        try {
            await userRepository.delete(req.params.id);
            return sendSuccess(res, null, 'Xóa khách hàng thành công');
        } catch (error) {
            return sendError(res, error.message);
        }
    }
}

module.exports = new AdminController();
