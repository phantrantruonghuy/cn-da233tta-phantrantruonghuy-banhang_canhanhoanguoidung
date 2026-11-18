const {
    UserAddress,
    UserWishlist,
    UserBrowsingHistory,
    UserPreference,
    UserNotification,
    Product,
    Accessory,
    Order,
    OrderItem,
    Review,
    Setting
} = require('../models');
const { Op } = require('sequelize');
const { filterAndRankAccessoriesForBrands } = require('../utils/accessory-compatibility.util');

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
    /**
     * Tự động xóa bỏ lịch sử tương tác đã quá 30 ngày không có tác động (Quy tắc 30 ngày)
     */
    async pruneExpiredInteractions(userId, days = 30) {
        if (!userId) return;
        const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        await UserBrowsingHistory.destroy({
            where: {
                userId,
                lastViewedAt: { [Op.lt]: cutoffDate }
            }
        });
    }

    async recordView(userId, productId, options = {}) {
        const dwellSeconds = Number(options?.dwellSeconds || 0);
        const isLongView50s = dwellSeconds >= 50;

        // Chỉ tăng viewCount chung của Product ở lượt mở trang đầu tiên (tránh tăng trùng khi gửi mốc 50s)
        if (!isLongView50s) {
            await Product.increment('viewCount', { by: 1, where: { id: productId } });
        }

        const existing = await UserBrowsingHistory.findOne({
            where: { userId, productId }
        });

        if (existing) {
            // Nếu người dùng xem lâu >= 50s ("xem nhiều (50s)"), cộng trọng số lượt xem mạnh hơn (+2)
            existing.viewCount += isLongView50s ? 2 : 1;
            existing.lastViewedAt = new Date();
            return await existing.save();
        }

        return await UserBrowsingHistory.create({
            userId,
            productId,
            viewCount: isLongView50s ? 3 : 1,
            lastViewedAt: new Date()
        });
    }

    async getBrowsingHistory(userId, limit = 10) {
        await this.pruneExpiredInteractions(userId, 30);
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
     * Đọc/lưu bộ đếm Tìm kiếm (Search: 1.5đ) và Thêm giỏ hàng (Cart: 3.0đ) phục vụ Bộ lọc Độ phổ biến
     */
    async getPopularityMetrics() {
        try {
            const row = await Setting.findOne({ where: { key: 'popularity_interaction_metrics' } });
            if (!row || !row.value) return { searchCounts: {}, cartCounts: {} };
            const parsed = JSON.parse(row.value);
            return {
                searchCounts: parsed.searchCounts || {},
                cartCounts: parsed.cartCounts || {}
            };
        } catch (e) {
            return { searchCounts: {}, cartCounts: {} };
        }
    }

    async savePopularityMetrics(metrics) {
        try {
            const valueStr = JSON.stringify({
                searchCounts: metrics.searchCounts || {},
                cartCounts: metrics.cartCounts || {}
            });
            const existing = await Setting.findOne({ where: { key: 'popularity_interaction_metrics' } });
            if (existing) {
                await existing.update({ value: valueStr });
            } else {
                await Setting.create({ key: 'popularity_interaction_metrics', value: valueStr });
            }
        } catch (e) {
            // Không làm gián đoạn luồng chính nếu bảng settings bận
        }
    }

    async recordSearchHits(productIds = []) {
        if (!Array.isArray(productIds) || productIds.length === 0) return;
        const metrics = await this.getPopularityMetrics();
        productIds.forEach(id => {
            const key = String(id);
            metrics.searchCounts[key] = Number(metrics.searchCounts[key] || 0) + 1;
        });
        await this.savePopularityMetrics(metrics);
    }

    async recordCartAdd(productId, count = 1) {
        if (!productId) return;
        const metrics = await this.getPopularityMetrics();
        const key = String(productId);
        metrics.cartCounts[key] = Number(metrics.cartCounts[key] || 0) + Math.max(1, Number(count) || 1);
        await this.savePopularityMetrics(metrics);
    }

    /**
     * BỘ LỌC 1: ĐỘ PHỔ BIẾN (Popularity-based)
     * Chấm điểm và lọc sản phẩm phổ biến theo đúng thang trọng số:
     * - Xem sản phẩm (View): 1.0 điểm / lượt
     * - Tìm kiếm sản phẩm (Search): 1.5 điểm / lượt
     * - Thêm vào danh sách yêu thích (Wishlist / Thả tim / Thích): 2.0 điểm / lượt
     * - Thêm vào giỏ hàng (Cart): 3.0 điểm / lượt
     * - Mua hàng (Purchase): 5.0 điểm / lượt (số lượng bán ra)
     * - Đánh giá sản phẩm (Rating): Lấy giá trị điểm đánh giá thực tế của người dùng (1.0 - 5.0 điểm)
     */
    async getPopularProducts(limit = 8) {
        const [products, browsingRows, wishlistRows, orders, reviews, metrics] = await Promise.all([
            Product.findAll({ where: { isActive: true } }),
            UserBrowsingHistory.findAll({ attributes: ['productId', 'viewCount'] }),
            UserWishlist.findAll({ attributes: ['productId'] }),
            Order.findAll({
                where: { status: { [Op.ne]: 'cancelled' } },
                include: [{ model: OrderItem, as: 'items', attributes: ['productId', 'quantity'] }]
            }),
            Review.findAll({
                where: { status: 'approved' },
                attributes: ['productId', 'rating']
            }),
            this.getPopularityMetrics()
        ]);

        // 1. Tổng hợp lượt xem từ lịch sử duyệt web
        const historyViewMap = new Map();
        browsingRows.forEach(row => {
            const pid = Number(row.productId);
            historyViewMap.set(pid, (historyViewMap.get(pid) || 0) + Number(row.viewCount || 1));
        });

        // 2. Tổng hợp lượt thả tim / yêu thích (Wishlist)
        const wishlistCountMap = new Map();
        wishlistRows.forEach(row => {
            const pid = Number(row.productId);
            wishlistCountMap.set(pid, (wishlistCountMap.get(pid) || 0) + 1);
        });

        // 3. Tổng hợp lượt mua hàng thực tế (Purchase)
        const purchaseCountMap = new Map();
        orders.forEach(order => {
            (order.items || []).forEach(item => {
                if (item.productId) {
                    const pid = Number(item.productId);
                    purchaseCountMap.set(pid, (purchaseCountMap.get(pid) || 0) + Number(item.quantity || 1));
                }
            });
        });

        // 4. Tổng hợp điểm đánh giá thực tế của người dùng (1.0 đến 5.0 điểm)
        const reviewRatingsMap = new Map();
        reviews.forEach(r => {
            const pid = Number(r.productId);
            const actualRating = Math.min(5.0, Math.max(1.0, Number(r.rating || 5.0)));
            if (!reviewRatingsMap.has(pid)) {
                reviewRatingsMap.set(pid, { sum: 0, count: 0 });
            }
            const entry = reviewRatingsMap.get(pid);
            entry.sum += actualRating;
            entry.count += 1;
        });

        const scoredProducts = products.map(prod => {
            const p = typeof prod.toJSON === 'function' ? prod.toJSON() : { ...prod };
            const pid = Number(p.id);

            // (1) Xem sản phẩm (View): 1.0 điểm
            const totalViews = Math.max(Number(p.viewCount || 0), historyViewMap.get(pid) || 0);
            const viewScore = totalViews * 1.0;

            // (2) Tìm kiếm sản phẩm (Search): 1.5 điểm
            const searchCount = Number(metrics.searchCounts[String(pid)] || 0);
            const searchScore = searchCount * 1.5;

            // (3) Thêm vào danh sách yêu thích (Wishlist): 2.0 điểm
            const wishlistCount = wishlistCountMap.get(pid) || 0;
            const wishlistScore = wishlistCount * 2.0;

            // (4) Thêm vào giỏ hàng (Cart): 3.0 điểm
            const cartCount = Number(metrics.cartCounts[String(pid)] || 0);
            const cartScore = cartCount * 3.0;

            // (5) Mua hàng (Purchase): 5.0 điểm
            const purchaseCount = purchaseCountMap.get(pid) || 0;
            const purchaseScore = purchaseCount * 5.0;

            // (6) Đánh giá sản phẩm (Rating): Giá trị điểm đánh giá thực tế của người dùng (từ 1.0 đến 5.0 điểm)
            const reviewStat = reviewRatingsMap.get(pid);
            const fallbackProductRating = Math.min(5.0, Math.max(1.0, Number(p.rating || 5.0)));
            const actualRatingValue = reviewStat && reviewStat.count > 0
                ? Number((reviewStat.sum / reviewStat.count).toFixed(2))
                : fallbackProductRating;
            // Tổng điểm đánh giá thực tế từ các lượt review (hoặc điểm rating thực tế 1.0 - 5.0 của sản phẩm)
            const ratingScore = reviewStat && reviewStat.count > 0
                ? Number(reviewStat.sum.toFixed(2))
                : actualRatingValue;

            const popularityScore = Number(
                (viewScore + searchScore + wishlistScore + cartScore + purchaseScore + ratingScore).toFixed(2)
            );

            return {
                ...p,
                popularityScore,
                popularityBreakdown: {
                    views: totalViews,
                    viewScore,
                    searches: searchCount,
                    searchScore,
                    wishlists: wishlistCount,
                    wishlistScore,
                    cartAdds: cartCount,
                    cartScore,
                    purchases: purchaseCount,
                    purchaseScore,
                    actualRating: actualRatingValue,
                    ratingScore
                }
            };
        });

        // Sắp xếp theo tổng điểm Độ phổ biến giảm dần (nếu bằng điểm thì ưu tiên bestSelling -> hot -> rating -> viewCount)
        scoredProducts.sort((a, b) => {
            if (b.popularityScore !== a.popularityScore) {
                return b.popularityScore - a.popularityScore;
            }
            if (Boolean(b.bestSelling) !== Boolean(a.bestSelling)) {
                return Boolean(b.bestSelling) ? 1 : -1;
            }
            if (Boolean(b.hot) !== Boolean(a.hot)) {
                return Boolean(b.hot) ? 1 : -1;
            }
            return Number(b.rating || 0) - Number(a.rating || 0);
        });

        return scoredProducts.slice(0, Number(limit) || 8);
    }

    /**
     * Lấy toàn bộ ID sản phẩm mà một người dùng đã từng tương tác tích cực:
     * - Đã mua SP này rồi (Orders)
     * - Đánh giá tốt 5 sao / Bình luận tốt (Reviews rating >= 4)
     * - Xem nhiều / Xem lâu >= 50s (UserBrowsingHistory còn hạn trong 30 ngày)
     * - Thả tim, lưu, thả cảm xúc (UserWishlist còn hạn trong 30 ngày)
     * Đồng thời tự động xóa bỏ lịch sử quá 30 ngày không có tác động.
     */
    async getUserInteractedProductIds(userId) {
        if (!userId) return [];

        // Quy tắc 30 ngày: Tự động xóa bỏ lịch sử xem quá 30 ngày chưa có tác động
        await this.pruneExpiredInteractions(userId, 30);
        const cutoffDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

        const [viewedItems, wishlistItems, orders, goodReviews] = await Promise.all([
            UserBrowsingHistory.findAll({
                where: {
                    userId,
                    lastViewedAt: { [Op.gte]: cutoffDate }
                },
                attributes: ['productId', 'viewCount', 'lastViewedAt'],
                order: [['viewCount', 'DESC'], ['lastViewedAt', 'DESC']]
            }),
            UserWishlist.findAll({
                where: {
                    userId,
                    createdAt: { [Op.gte]: cutoffDate }
                },
                attributes: ['productId']
            }),
            Order.findAll({
                where: { userId },
                include: [{ model: OrderItem, as: 'items', attributes: ['productId'] }]
            }),
            Review.findAll({
                where: {
                    userId,
                    rating: { [Op.gte]: 4 },
                    status: { [Op.ne]: 'rejected' }
                },
                attributes: ['productId', 'rating']
            })
        ]);

        // Chấm điểm mức độ tương tác tích cực cho từng sản phẩm để ưu tiên SP mua / 5 sao / thả tim / xem >= 50s
        const scoreMap = new Map();
        const addScore = (prodId, pts) => {
            const id = Number(prodId);
            if (!id) return;
            scoreMap.set(id, (scoreMap.get(id) || 0) + pts);
        };

        orders.forEach(o => {
            (o.items || []).forEach(item => {
                if (item.productId) addScore(item.productId, 6); // Đã mua SP
            });
        });

        goodReviews.forEach(r => {
            addScore(r.productId, Number(r.rating) === 5 ? 5 : 4); // Đánh giá tốt 5 sao / Bình luận tốt
        });

        wishlistItems.forEach(w => {
            addScore(w.productId, 4); // Thả tim, lưu
        });

        viewedItems.forEach(v => {
            // viewCount >= 3 tương ứng đã xem lâu >= 50s hoặc xem lặp lại nhiều lần
            const isDeepView50s = Number(v.viewCount || 1) >= 3;
            addScore(v.productId, isDeepView50s ? 4 : 1);
        });

        return Array.from(scoreMap.entries())
            .sort((a, b) => b[1] - a[1])
            .map(entry => entry[0]);
    }

    /**
     * Lấy các sản phẩm mà người dùng đã tương tác tích cực nhất để trích xuất đặc trưng Hãng yêu thích (Content)
     */
    async getUserInteractedProducts(userId, limit = 8) {
        const interactedIds = await this.getUserInteractedProductIds(userId);
        if (interactedIds.length === 0) return [];

        const topIds = interactedIds.slice(0, limit);
        const products = await Product.findAll({
            where: {
                id: { [Op.in]: topIds },
                isActive: true
            }
        });

        // Giữ nguyên thứ tự ưu tiên theo mức độ tương tác tích cực (Mua -> 5 sao -> Thả tim -> Xem 50s)
        const productMap = new Map(products.map(p => [Number(p.id), p]));
        return topIds.map(id => productMap.get(Number(id))).filter(Boolean);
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
     * BỘ LỌC 3: LỌC CỘNG TÁC (User-Based Collaborative Filtering + Cosine Similarity)
     * Xây dựng vector hành vi mua sắm cho từng User từ 4 nguồn:
     * - Mua hàng (Order/OrderItem): 5.0 điểm
     * - Đánh giá sản phẩm (Review): 1.0 - 5.0 điểm thực tế
     * - Yêu thích / Thả tim (UserWishlist): 2.0 điểm
     * - Xem sản phẩm (UserBrowsingHistory): 1.0 điểm (xem lâu >= 50s: 2.0 điểm)
     */
    async buildUserItemInteractionMatrix() {
        const [views, wishlists, orders, reviews] = await Promise.all([
            UserBrowsingHistory.findAll({
                attributes: ['userId', 'productId', 'viewCount']
            }),
            UserWishlist.findAll({
                attributes: ['userId', 'productId']
            }),
            Order.findAll({
                where: {
                    userId: { [Op.ne]: null },
                    status: { [Op.ne]: 'cancelled' }
                },
                include: [{ model: OrderItem, as: 'items', attributes: ['productId', 'quantity'] }]
            }),
            Review.findAll({
                where: {
                    userId: { [Op.ne]: null },
                    status: 'approved'
                },
                attributes: ['userId', 'productId', 'rating']
            })
        ]);

        // userMatrix: Map<userId, Map<productId, weight>>
        const userMatrix = new Map();
        const addWeight = (uIdRaw, pIdRaw, weight) => {
            const uId = Number(uIdRaw);
            const pId = Number(pIdRaw);
            if (!uId || !pId || weight <= 0) return;
            if (!userMatrix.has(uId)) {
                userMatrix.set(uId, new Map());
            }
            const itemMap = userMatrix.get(uId);
            itemMap.set(pId, Number(((itemMap.get(pId) || 0) + weight).toFixed(2)));
        };

        // 1. Xem sản phẩm (View): 1.0 điểm (hoặc 2.0 điểm nếu xem sâu >= 50s)
        views.forEach(v => {
            const viewWeight = Number(v.viewCount || 1) >= 3 ? 2.0 : 1.0;
            addWeight(v.userId, v.productId, viewWeight);
        });

        // 2. Yêu thích / Thả tim (Wishlist): 2.0 điểm
        wishlists.forEach(w => {
            addWeight(w.userId, w.productId, 2.0);
        });

        // 3. Mua hàng (Purchase): 5.0 điểm * số lượng
        orders.forEach(o => {
            (o.items || []).forEach(item => {
                if (item.productId) {
                    const qty = Math.min(3, Math.max(1, Number(item.quantity || 1)));
                    addWeight(o.userId, item.productId, 5.0 * qty);
                }
            });
        });

        // 4. Đánh giá thực tế (Rating): 1.0 đến 5.0 điểm
        reviews.forEach(r => {
            const actualRating = Math.min(5.0, Math.max(1.0, Number(r.rating || 5.0)));
            addWeight(r.userId, r.productId, actualRating);
        });

        return userMatrix;
    }

    /**
     * Tính độ tương đồng Cosine (Cosine Similarity) giữa 2 vector người dùng u và v:
     * cos(u, v) = (u . v) / (||u|| * ||v||)
     */
    computeCosineSimilarity(vectorU, vectorV) {
        if (!vectorU || !vectorV || vectorU.size === 0 || vectorV.size === 0) return 0;

        let dotProduct = 0;
        let normUSq = 0;
        let normVSq = 0;

        for (const [prodId, weightU] of vectorU.entries()) {
            normUSq += weightU * weightU;
            if (vectorV.has(prodId)) {
                dotProduct += weightU * vectorV.get(prodId);
            }
        }

        if (dotProduct === 0 || normUSq === 0) return 0;

        for (const weightV of vectorV.values()) {
            normVSq += weightV * weightV;
        }

        if (normVSq === 0) return 0;

        return dotProduct / (Math.sqrt(normUSq) * Math.sqrt(normVSq));
    }

    /**
     * Bước 1: Tìm danh sách người dùng có hành vi mua sắm tương tự bằng Cosine Similarity
     */
    async findSimilarUsersWithCosine(targetUserId, topK = 20) {
        const uId = Number(targetUserId);
        if (!uId) return { similarUsers: [], userMatrix: new Map() };

        const userMatrix = await this.buildUserItemInteractionMatrix();
        const targetVector = userMatrix.get(uId);

        if (!targetVector || targetVector.size === 0) {
            return { similarUsers: [], userMatrix };
        }

        const similarities = [];
        for (const [otherUserId, otherVector] of userMatrix.entries()) {
            if (otherUserId === uId) continue;
            const cosineSim = this.computeCosineSimilarity(targetVector, otherVector);
            if (cosineSim > 0) {
                similarities.push({
                    userId: otherUserId,
                    similarity: Number(cosineSim.toFixed(4))
                });
            }
        }

        similarities.sort((a, b) => b.similarity - a.similarity);
        return {
            similarUsers: similarities.slice(0, topK),
            userMatrix
        };
    }

    /**
     * Giữ tương thích ngược cho hàm findSimilarUserIds
     */
    async findSimilarUserIds(targetUserId) {
        const { similarUsers } = await this.findSimilarUsersWithCosine(targetUserId, 20);
        return similarUsers.map(u => u.userId);
    }

    /**
     * Bước 2: Dự đoán điểm sản phẩm theo trọng số Cosine Similarity từ tập người dùng tương đồng:
     * Score(u, i) = Sum(sim(u, v) * R(v, i)) / Sum(sim(u, v))
     */
    async getCollaborativeRecommendationsByCosine(targetUserId, excludeProductIds = [], limit = 8) {
        const { similarUsers, userMatrix } = await this.findSimilarUsersWithCosine(targetUserId, 20);
        if (!similarUsers || similarUsers.length === 0) return [];

        const excludeSet = new Set((excludeProductIds || []).map(id => Number(id)));
        const candidateScores = new Map(); // Map<productId, { weightedSum, simSum, maxSim }>

        similarUsers.forEach(({ userId: neighborId, similarity }) => {
            const neighborVector = userMatrix.get(neighborId);
            if (!neighborVector) return;

            for (const [prodId, ratingV] of neighborVector.entries()) {
                // Bỏ qua các sản phẩm mà targetUser đã tương tác/mua rồi và chỉ xét tương tác tích cực (ratingV >= 2.0)
                if (excludeSet.has(prodId) || ratingV < 2.0) continue;

                if (!candidateScores.has(prodId)) {
                    candidateScores.set(prodId, { weightedSum: 0, simSum: 0, maxSim: 0 });
                }
                const stat = candidateScores.get(prodId);
                stat.weightedSum += similarity * ratingV;
                stat.simSum += similarity;
                if (similarity > stat.maxSim) stat.maxSim = similarity;
            }
        });

        if (candidateScores.size === 0) return [];

        const rankedCandidates = Array.from(candidateScores.entries())
            .map(([productId, stat]) => {
                const predictedRating = stat.simSum > 0 ? stat.weightedSum / stat.simSum : 0;
                return {
                    productId,
                    collaborativeScore: Number(stat.weightedSum.toFixed(3)),
                    predictedRating: Number(predictedRating.toFixed(2)),
                    cosineSimilarity: Number(stat.maxSim.toFixed(4))
                };
            })
            .sort((a, b) => {
                if (b.collaborativeScore !== a.collaborativeScore) {
                    return b.collaborativeScore - a.collaborativeScore;
                }
                return b.predictedRating - a.predictedRating;
            })
            .slice(0, limit);

        const topProductIds = rankedCandidates.map(c => c.productId);
        const products = await Product.findAll({
            where: {
                id: { [Op.in]: topProductIds },
                isActive: true
            }
        });

        const productMap = new Map(products.map(p => [Number(p.id), p]));
        return rankedCandidates
            .map(c => {
                const prod = productMap.get(c.productId);
                if (!prod) return null;
                const pJson = typeof prod.toJSON === 'function' ? prod.toJSON() : { ...prod };
                const simPercent = Math.min(99, Math.max(65, Math.round(c.cosineSimilarity * 100)));
                return {
                    ...pJson,
                    cosineSimilarity: c.cosineSimilarity,
                    collaborativeScore: c.collaborativeScore,
                    matchScore: simPercent,
                    matchReasons: [`Người dùng tương đồng (${simPercent}%) đã mua & yêu thích`]
                };
            })
            .filter(Boolean);
    }

    /**
     * Giữ tương thích ngược cho getProductsFromSimilarUsers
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
            where: { isActive: true, stock: { [Op.gt]: 0 } },
            order: [['hot', 'DESC'], ['bestSelling', 'DESC'], ['rating', 'DESC']]
        });
    }

    /**
     * Lấy danh sách phụ kiện gợi ý theo loại phụ kiện trong khảo sát (Câu 6)
     */
    async getRecommendedAccessories(types = [], limit = 4, favoriteBrands = []) {
        const where = { isActive: true, stock: { [Op.gt]: 0 } };
        if (Array.isArray(types) && types.length > 0) {
            where.type = { [Op.in]: types };
        }
        let items = await Accessory.findAll({
            where,
            order: [['rating', 'DESC'], ['id', 'DESC']]
        });
        if (items.length < limit && Array.isArray(types) && types.length > 0) {
            const existingIds = items.map(a => a.id);
            const fallbackWhere = { isActive: true, stock: { [Op.gt]: 0 } };
            if (existingIds.length > 0) {
                fallbackWhere.id = { [Op.notIn]: existingIds };
            }
            const more = await Accessory.findAll({
                where: fallbackWhere,
                order: [['rating', 'DESC'], ['id', 'DESC']]
            });
            items = [...items, ...more];
        }

        if (Array.isArray(favoriteBrands) && favoriteBrands.length > 0) {
            return filterAndRankAccessoriesForBrands(items, favoriteBrands, limit);
        }
        return items.slice(0, limit);
    }
}

module.exports = new PersonalizationRepository();
