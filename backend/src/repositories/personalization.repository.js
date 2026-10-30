const {
    UserAddress,
    UserWishlist,
    UserBrowsingHistory,
    UserPreference,
    UserNotification,
    Product,
    Accessory,
    Order,
    OrderItem
} = require('../models');
const { Op } = require('sequelize');

class PersonalizationRepository {
    // ==========================================
    // 1. SỔ ĐỊA CHỈ (User Addresses)
    // ==========================================
    async getAddresses(userId) {
        return await UserAddress.findAll({
            where: { userId },
            order: [['isDefault', 'DESC'], ['id', 'DESC']]
        });
    }

    async getAddressById(id, userId) {
        return await UserAddress.findOne({
            where: { id, userId }
        });
    }

    async createAddress(addressData) {
        return await UserAddress.create(addressData);
    }

    async updateAddress(id, userId, data) {
        const address = await this.getAddressById(id, userId);
        if (!address) return null;
        return await address.update(data);
    }

    async resetDefaultAddresses(userId) {
        return await UserAddress.update({ isDefault: false }, { where: { userId } });
    }

    async deleteAddress(id, userId) {
        const address = await this.getAddressById(id, userId);
        if (!address) return false;
        await address.destroy();
        return true;
    }

    // ==========================================
    // 2. SẢN PHẨM YÊU THÍCH (Wishlist)
    // ==========================================
    async getWishlist(userId) {
        return await UserWishlist.findAll({
            where: { userId },
            include: [{
                model: Product,
                as: 'product',
                attributes: ['id', 'name', 'brand', 'price', 'oldPrice', 'discount', 'image', 'rating', 'hot', 'bestSelling']
            }],
            order: [['id', 'DESC']]
        });
    }

    async checkWishlist(userId, productId) {
        return await UserWishlist.findOne({
            where: { userId, productId }
        });
    }

    async addWishlist(userId, productId) {
        return await UserWishlist.findOrCreate({
            where: { userId, productId }
        });
    }

    async removeWishlist(userId, productId) {
        return await UserWishlist.destroy({
            where: { userId, productId }
        });
    }

    // ==========================================
    // 3. LỊCH SỬ XEM & LƯỢT XEM (Browsing History)
    // ==========================================
    async recordView(userId, productId) {
        // Tăng viewCount trong bảng Product
        await Product.increment('viewCount', { by: 1, where: { id: productId } });

        const existing = await UserBrowsingHistory.findOne({
            where: { userId, productId }
        });

        if (existing) {
            existing.viewCount += 1;
            existing.lastViewedAt = new Date();
            return await existing.save();
        }

        return await UserBrowsingHistory.create({
            userId,
            productId,
            viewCount: 1,
            lastViewedAt: new Date()
        });
    }

    async getBrowsingHistory(userId, limit = 10) {
        return await UserBrowsingHistory.findAll({
            where: { userId },
            include: [{
                model: Product,
                as: 'product',
                attributes: ['id', 'name', 'brand', 'price', 'oldPrice', 'discount', 'image', 'rating', 'hot', 'bestSelling']
            }],
            order: [['lastViewedAt', 'DESC']],
            limit
        });
    }

    async clearBrowsingHistory(userId) {
        return await UserBrowsingHistory.destroy({
            where: { userId }
        });
    }

    // ==========================================
    // 4. SỞ THÍCH & THIẾT LẬP (User Preferences)
    // ==========================================
    async getPreference(userId) {
        let pref = await UserPreference.findOne({ where: { userId } });
        if (!pref) {
            pref = await UserPreference.create({
                userId,
                favoriteBrands: [],
                surveyData: null,
                onboardingCompleted: false,
                themeMode: 'light',
                receivePromotions: true
            });
        }
        return pref;
    }

    async updatePreference(userId, data) {
        let pref = await UserPreference.findOne({ where: { userId } });
        if (pref) {
            return await pref.update(data);
        }
        return await UserPreference.create({
            userId,
            ...data
        });
    }

    // ==========================================
    // 5. THÔNG BÁO CÁ NHÂN (Notifications)
    // ==========================================
    async getNotifications(userId, limit = 20) {
        return await UserNotification.findAll({
            where: { userId },
            order: [['createdAt', 'DESC']],
            limit
        });
    }

    async getUnreadCount(userId) {
        return await UserNotification.count({
            where: { userId, isRead: false }
        });
    }

    async markNotificationAsRead(id, userId) {
        return await UserNotification.update(
            { isRead: true },
            { where: { id, userId } }
        );
    }

    async markAllNotificationsAsRead(userId) {
        return await UserNotification.update(
            { isRead: true },
            { where: { userId } }
        );
    }

    async createNotification(data) {
        return await UserNotification.create(data);
    }

    // =========================================================================
    // 6. TRUY VẤN DỮ LIỆU CHO 3 BỘ LỌC CÁ NHÂN HÓA (RECOMMENDER QUERIES)
    // =========================================================================

    /**
     * BỘ LỌC 1: ĐỘ PHỔ BIẾN (Popularity-based)
     * Lấy top sản phẩm bán chạy nhất, hot nhất, lượt xem nhiều và điểm rating cao nhất
     */
    async getPopularProducts(limit = 8) {
        return await Product.findAll({
            where: { isActive: true },
            order: [
                ['bestSelling', 'DESC'],
                ['hot', 'DESC'],
                ['rating', 'DESC'],
                ['viewCount', 'DESC'],
                ['id', 'DESC']
            ],
            limit
        });
    }

    /**
     * Lấy toàn bộ ID sản phẩm mà một người dùng đã từng tương tác (xem, thả tim, hoặc đã mua)
     */
    async getUserInteractedProductIds(userId) {
        const [viewedItems, wishlistItems, orders] = await Promise.all([
            UserBrowsingHistory.findAll({
                where: { userId },
                attributes: ['productId']
            }),
            UserWishlist.findAll({
                where: { userId },
                attributes: ['productId']
            }),
            Order.findAll({
                where: { userId },
                include: [{ model: OrderItem, as: 'items', attributes: ['productId'] }]
            })
        ]);

        const ids = new Set();
        viewedItems.forEach(v => ids.add(Number(v.productId)));
        wishlistItems.forEach(w => ids.add(Number(w.productId)));
        orders.forEach(o => {
            (o.items || []).forEach(item => {
                if (item.productId) ids.add(Number(item.productId));
            });
        });

        return Array.from(ids);
    }

    /**
     * Lấy các sản phẩm mà người dùng đã tương tác gần đây nhất để trích xuất đặc trưng (Content)
     */
    async getUserInteractedProducts(userId, limit = 5) {
        const interactedIds = await this.getUserInteractedProductIds(userId);
        if (interactedIds.length === 0) return [];

        return await Product.findAll({
            where: {
                id: { [Op.in]: interactedIds },
                isActive: true
            },
            limit
        });
    }

    /**
     * BỘ LỌC 2: NỘI DUNG (Content-based Candidates)
     * Tìm các sản phẩm có cùng thuộc tính (hãng, danh mục, phân khúc giá) nhưng loại trừ các sản phẩm đã tương tác
     */
    async getContentBasedProducts({ brands, minPrice, maxPrice, excludeIds, limit = 8 }) {
        const where = { isActive: true };

        if (excludeIds && excludeIds.length > 0) {
            where.id = { [Op.notIn]: excludeIds };
        }

        if (brands && brands.length > 0) {
            where.brand = { [Op.in]: brands };
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            where.price = {};
            if (minPrice !== undefined) where.price[Op.gte] = minPrice;
            if (maxPrice !== undefined) where.price[Op.lte] = maxPrice;
        }

        return await Product.findAll({
            where,
            order: [
                ['rating', 'DESC'],
                ['hot', 'DESC'],
                ['bestSelling', 'DESC']
            ],
            limit
        });
    }

    /**
     * BỘ LỌC 3: CỘNG TÁC (Collaborative Filtering)
     * Bước 1: Tìm danh sách các User khác cũng từng tương tác với cùng tập sản phẩm targetProductIds
     */
    async findSimilarUserIds(targetUserId, productIds) {
        if (!productIds || productIds.length === 0) return [];

        // Tìm từ wishlist và browsing history của người khác
        const [otherWishlists, otherViews] = await Promise.all([
            UserWishlist.findAll({
                where: {
                    productId: { [Op.in]: productIds },
                    userId: { [Op.ne]: targetUserId }
                },
                attributes: ['userId']
            }),
            UserBrowsingHistory.findAll({
                where: {
                    productId: { [Op.in]: productIds },
                    userId: { [Op.ne]: targetUserId }
                },
                attributes: ['userId']
            })
        ]);

        const userScoreMap = new Map();
        otherWishlists.forEach(w => {
            const uId = Number(w.userId);
            userScoreMap.set(uId, (userScoreMap.get(uId) || 0) + 2); // Wishlist trọng số 2
        });
        otherViews.forEach(v => {
            const uId = Number(v.userId);
            userScoreMap.set(uId, (userScoreMap.get(uId) || 0) + 1); // View trọng số 1
        });

        // Sắp xếp các user có điểm tương đồng cao nhất
        return Array.from(userScoreMap.entries())
            .sort((a, b) => b[1] - a[1])
            .map(entry => entry[0])
            .slice(0, 20); // Top 20 user tương đồng
    }

    /**
     * BỘ LỌC 3: CỘNG TÁC (Collaborative Candidates)
     * Bước 2: Lấy các sản phẩm mà những similar users này yêu thích/đã xem mà targetUser chưa có
     */
    async getProductsFromSimilarUsers(similarUserIds, excludeProductIds, limit = 8) {
        if (!similarUserIds || similarUserIds.length === 0) return [];

        const where = {
            userId: { [Op.in]: similarUserIds }
        };
        if (excludeProductIds && excludeProductIds.length > 0) {
            where.productId = { [Op.notIn]: excludeProductIds };
        }

        const candidateWishlists = await UserWishlist.findAll({
            where,
            attributes: ['productId']
        });

        const productCounts = new Map();
        candidateWishlists.forEach(w => {
            const pId = Number(w.productId);
            productCounts.set(pId, (productCounts.get(pId) || 0) + 1);
        });

        const sortedProductIds = Array.from(productCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .map(e => e[0])
            .slice(0, limit);

        if (sortedProductIds.length === 0) return [];

        return await Product.findAll({
            where: {
                id: { [Op.in]: sortedProductIds },
                isActive: true
            }
        });
    }

    /**
     * Lấy toàn bộ sản phẩm đang kinh doanh để chấm điểm đa tiêu chí theo 6 câu hỏi khảo sát
     */
    async getAllActiveProducts() {
        return await Product.findAll({
            where: { isActive: true },
            order: [['hot', 'DESC'], ['bestSelling', 'DESC'], ['rating', 'DESC']]
        });
    }

    /**
     * Lấy danh sách phụ kiện gợi ý theo loại phụ kiện trong khảo sát (Câu 6)
     */
    async getRecommendedAccessories(types = [], limit = 4) {
        const where = { isActive: true };
        if (Array.isArray(types) && types.length > 0) {
            where.type = { [Op.in]: types };
        }
        let items = await Accessory.findAll({
            where,
            order: [['rating', 'DESC'], ['id', 'DESC']],
            limit
        });
        if (items.length < limit && Array.isArray(types) && types.length > 0) {
            const existingIds = items.map(a => a.id);
            const fallbackWhere = { isActive: true };
            if (existingIds.length > 0) {
                fallbackWhere.id = { [Op.notIn]: existingIds };
            }
            const more = await Accessory.findAll({
                where: fallbackWhere,
                order: [['rating', 'DESC']],
                limit: limit - items.length
            });
            items = [...items, ...more];
        }
        return items;
    }
}

module.exports = new PersonalizationRepository();
