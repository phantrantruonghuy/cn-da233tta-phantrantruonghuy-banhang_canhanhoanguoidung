const { Op } = require('sequelize');
const reviewRepository = require('../repositories/review.repository');
const { Order, OrderItem, Product, User } = require('../models');
const { MESSAGES, ORDER_STATUS } = require('../constants');

class ReviewService {
    async getProductReviews(productId) {
        return await reviewRepository.findByProductId(productId);
    }

    /**
     * Lấy danh sách sản phẩm mà khách hàng đã mua trong các đơn hàng ĐÃ HOÀN THÀNH (status = 'completed')
     */
    async getPurchasedProductsForReview({ userId = null, email = '' } = {}) {
        const cleanEmail = (email || '').trim().toLowerCase();
        const matchedUserIds = new Set();
        const matchedEmails = new Set();
        const matchedPhones = new Set();

        if (userId && Number(userId) > 0) {
            matchedUserIds.add(Number(userId));
            const uById = await User.findByPk(Number(userId));
            if (uById) {
                if (uById.email) matchedEmails.add(uById.email.trim().toLowerCase());
                if (uById.phone) matchedPhones.add(uById.phone.trim());
            }
        }

        if (cleanEmail) {
            matchedEmails.add(cleanEmail);
            const uByEmail = await User.findOne({ where: { email: cleanEmail } });
            if (uByEmail) {
                matchedUserIds.add(Number(uByEmail.id));
                if (uByEmail.phone) matchedPhones.add(uByEmail.phone.trim());
            }
        }

        const orConditions = [];
        if (matchedUserIds.size > 0) {
            orConditions.push({ userId: { [Op.in]: Array.from(matchedUserIds) } });
        }
        if (matchedEmails.size > 0) {
            orConditions.push({ customerEmail: { [Op.in]: Array.from(matchedEmails) } });
        }
        if (matchedPhones.size > 0) {
            orConditions.push({ customerPhone: { [Op.in]: Array.from(matchedPhones) } });
        }

        if (orConditions.length === 0) {
            return [];
        }

        const [completedOrders, allProducts] = await Promise.all([
            Order.findAll({
                where: {
                    status: ORDER_STATUS.COMPLETED,
                    [Op.or]: orConditions
                },
                include: [{ model: OrderItem, as: 'items' }],
                order: [['createdAt', 'DESC']]
            }),
            Product.findAll({ attributes: ['id', 'name', 'brand', 'image', 'price'] })
        ]);

        const productById = new Map();
        const productByName = new Map();
        allProducts.forEach(p => {
            productById.set(Number(p.id), p);
            if (p.name) {
                productByName.set(p.name.trim().toLowerCase(), p);
            }
        });

        const purchasedMap = new Map();
        completedOrders.forEach(order => {
            const items = Array.isArray(order.items) ? order.items : [];
            items.forEach(item => {
                let prod = item.productId ? productById.get(Number(item.productId)) : null;
                if (!prod && item.productName) {
                    prod = productByName.get(item.productName.trim().toLowerCase()) || null;
                }
                const pid = prod ? Number(prod.id) : (item.productId ? Number(item.productId) : null);
                if (!pid) return;

                if (!purchasedMap.has(pid)) {
                    purchasedMap.set(pid, {
                        id: pid,
                        name: prod ? prod.name : (item.productName || `Sản phẩm #${pid}`),
                        brand: prod ? prod.brand : '',
                        image: prod ? prod.image : (item.productImage || ''),
                        orderCode: order.code,
                        completedAt: order.updatedAt || order.createdAt
                    });
                }
            });
        });

        return Array.from(purchasedMap.values());
    }

    async createReview(data) {
        const { productId, name, email, rating, comment, userId } = data;
        const cleanEmail = (email || '').trim().toLowerCase();

        // Tìm userId nếu khách nhập email trùng với tài khoản đã đăng ký
        let resolvedUserId = userId ? Number(userId) : null;
        if (!resolvedUserId && cleanEmail) {
            const matchedUser = await User.findOne({ where: { email: cleanEmail } });
            if (matchedUser) {
                resolvedUserId = Number(matchedUser.id);
            }
        }

        // Ràng buộc: Chỉ khách hàng đã mua sản phẩm trong đơn hàng ĐÃ HOÀN THÀNH mới được đánh giá
        const purchasedProducts = await this.getPurchasedProductsForReview({
            userId: resolvedUserId,
            email: cleanEmail
        });

        const hasPurchasedCompleted = purchasedProducts.some(p => Number(p.id) === Number(productId));
        if (!hasPurchasedCompleted) {
            throw new Error('Bạn chỉ có thể đánh giá sản phẩm sau khi đã mua và đơn hàng được xác nhận Hoàn thành!');
        }

        return await reviewRepository.create({
            productId: Number(productId),
            userId: resolvedUserId || null,
            name,
            email: cleanEmail || null,
            rating: Number(rating || 5),
            comment,
            status: 'pending'
        });
    }

    async getAllReviews(filter) {
        return await reviewRepository.findAll(filter);
    }

    async updateReviewStatus(id, status) {
        const review = await reviewRepository.updateStatus(id, status);
        if (!review) throw new Error('Không tìm thấy đánh giá');
        return review;
    }

    async deleteReview(id) {
        const success = await reviewRepository.delete(id);
        if (!success) throw new Error('Không tìm thấy đánh giá');
        return true;
    }
}

module.exports = new ReviewService();
