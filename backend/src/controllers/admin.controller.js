const adminService = require('../services/admin.service');
const userRepository = require('../repositories/user.repository');
const orderRepository = require('../repositories/order.repository');
const personalizationService = require('../services/personalization.service');
const { Order, OrderItem, Review, Product, UserWishlist, UserBrowsingHistory, UserPreference } = require('../models');
const { hashPassword } = require('../utils/password.util');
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
            const [customers, orders, wishlists, views, prefs] = await Promise.all([
                userRepository.findAll({ role: ROLES.USER }),
                Order.findAll({ attributes: ['id', 'userId', 'total', 'status'] }),
                UserWishlist.findAll({ attributes: ['userId', 'productId'] }),
                UserBrowsingHistory.findAll({ attributes: ['userId', 'productId', 'viewCount'] }),
                UserPreference.findAll({ attributes: ['userId', 'favoriteBrands', 'onboardingCompleted'] })
            ]);

            const orderCountMap = new Map();
            orders.forEach(o => {
                if (o.userId) {
                    const uid = Number(o.userId);
                    orderCountMap.set(uid, (orderCountMap.get(uid) || 0) + 1);
                }
            });

            const wishlistCountMap = new Map();
            wishlists.forEach(w => {
                const uid = Number(w.userId);
                wishlistCountMap.set(uid, (wishlistCountMap.get(uid) || 0) + 1);
            });

            const viewCountMap = new Map();
            views.forEach(v => {
                const uid = Number(v.userId);
                viewCountMap.set(uid, (viewCountMap.get(uid) || 0) + 1);
            });

            const prefMap = new Map();
            prefs.forEach(p => {
                prefMap.set(Number(p.userId), p);
            });

            const enriched = customers.map(c => {
                const json = typeof c.toJSON === 'function' ? c.toJSON() : { ...c };
                const uid = Number(json.id);
                const pref = prefMap.get(uid);
                let favBrands = pref?.favoriteBrands || [];
                if (typeof favBrands === 'string') {
                    try { favBrands = JSON.parse(favBrands); } catch (e) { favBrands = []; }
                }
                return {
                    ...json,
                    ordersCount: orderCountMap.get(uid) || 0,
                    wishlistCount: wishlistCountMap.get(uid) || 0,
                    viewedProductsCount: viewCountMap.get(uid) || 0,
                    favoriteBrands: Array.isArray(favBrands) ? favBrands : [],
                    hasSurvey: Boolean(json.isSurveyCompleted || pref?.onboardingCompleted || (Array.isArray(favBrands) && favBrands.length > 0))
                };
            });

            return sendSuccess(res, enriched);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getCustomerDetail(req, res, next) {
        try {
            const userId = Number(req.params.id);
            const user = await userRepository.findById(userId);
            if (!user) {
                return sendError(res, 'Không tìm thấy khách hàng', 404);
            }

            const [preference, wishlist, browsingHistory, orders, reviews] = await Promise.all([
                personalizationService.getPreference(userId),
                personalizationService.getWishlist(userId),
                personalizationService.getRecentlyViewed(userId, 20),
                orderRepository.findByUserId(userId),
                Review.findAll({
                    where: { userId },
                    include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'brand', 'image', 'price'] }],
                    order: [['createdAt', 'DESC']]
                })
            ]);

            const userJson = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
            delete userJson.password;

            return sendSuccess(res, {
                ...userJson,
                preference,
                wishlist,
                browsingHistory,
                orders,
                reviews
            });
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async createCustomer(req, res, next) {
        try {
            const { name, email, phone, address, password } = req.body || {};
            if (!name || !phone) {
                return sendError(res, 'Vui lòng nhập họ tên và số điện thoại', 400);
            }
            const existingPhone = await userRepository.findByPhone(phone);
            if (existingPhone) {
                return sendError(res, 'Số điện thoại này đã được đăng ký', 400);
            }
            if (email) {
                const existingEmail = await userRepository.findByEmail(email);
                if (existingEmail) {
                    return sendError(res, 'Email này đã được đăng ký', 400);
                }
            }
            const hashedPassword = await hashPassword(password || '123456');
            const created = await userRepository.create({
                name,
                email: email || `${phone}@khachhang.vn`,
                phone,
                address: address || '',
                password: hashedPassword,
                role: ROLES.USER
            });
            const json = typeof created.toJSON === 'function' ? created.toJSON() : { ...created };
            delete json.password;
            return sendSuccess(res, json, 'Thêm khách hàng thành công', 201);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async updateCustomer(req, res, next) {
        try {
            const { name, email, phone, address } = req.body || {};
            const updated = await userRepository.update(req.params.id, {
                ...(name !== undefined ? { name } : {}),
                ...(email !== undefined ? { email } : {}),
                ...(phone !== undefined ? { phone } : {}),
                ...(address !== undefined ? { address } : {})
            });
            if (!updated) {
                return sendError(res, 'Không tìm thấy khách hàng', 404);
            }
            const json = typeof updated.toJSON === 'function' ? updated.toJSON() : { ...updated };
            delete json.password;
            return sendSuccess(res, json, 'Cập nhật thông tin khách hàng thành công');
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

    async updateOrder(req, res, next) {
        try {
            const order = await Order.findByPk(req.params.id);
            if (!order) {
                return sendError(res, 'Không tìm thấy đơn hàng', 404);
            }
            const { customerName, customerPhone, customerAddress, status, total, note } = req.body || {};
            await order.update({
                ...(customerName !== undefined ? { customerName } : {}),
                ...(customerPhone !== undefined ? { customerPhone } : {}),
                ...(customerAddress !== undefined ? { customerAddress } : {}),
                ...(status !== undefined ? { status } : {}),
                ...(total !== undefined ? { total: Number(total) } : {}),
                ...(note !== undefined ? { note } : {})
            });
            const updated = await orderRepository.findById(order.id);
            return sendSuccess(res, updated, 'Cập nhật đơn hàng thành công');
        } catch (error) {
            return sendError(res, error.message);
        }
    }
}

module.exports = new AdminController();
