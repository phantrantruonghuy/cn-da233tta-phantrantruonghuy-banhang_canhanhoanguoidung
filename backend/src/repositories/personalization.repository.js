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
        const rawDwell = Number(options?.dwellSeconds || 0);
        const dwellDelta = Number.isFinite(rawDwell) && rawDwell > 0
            ? Math.min(3600, Math.round(rawDwell))
            : 0;
        const isDwellUpdate = dwellDelta > 0;

        // Tách riêng hoàn toàn:
        // - Mở/click vào sản phẩm (dwellDelta === 0): chỉ tăng số lần click (viewCount +1)
        // - Cập nhật thời gian xem (dwellDelta > 0): chỉ cộng số giây xem (dwellSeconds +dwellDelta), KHÔNG tăng viewCount
        if (!isDwellUpdate) {
            await Product.increment('viewCount', { by: 1, where: { id: productId } });
        }

        const existing = await UserBrowsingHistory.findOne({
            where: { userId, productId }
        });

        if (existing) {
            if (isDwellUpdate) {
                existing.dwellSeconds = Number(existing.dwellSeconds || 0) + dwellDelta;
            } else {
                existing.viewCount = Number(existing.viewCount || 0) + 1;
            }
            existing.lastViewedAt = new Date();
            return await existing.save();
        }

        return await UserBrowsingHistory.create({
            userId,
            productId,
            viewCount: 1,
            dwellSeconds: dwellDelta,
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
     * Chấm điểm và lọc sản phẩm còn hàng (isActive = true, stock > 0) theo thang trọng số đã chống nhiễu:
     * - Xem sản phẩm (View): 1.0 điểm / lượt (giảm biên log cho lượt xem lớn)
     * - Tìm kiếm sản phẩm cụ thể (Search): 1.5 điểm / lượt
     * - Yêu thích (Wishlist): 2.0 điểm / lượt
     * - Thêm vào giỏ hàng (Cart): 3.0 điểm cho 3 lượt đầu, giảm biên log từ lượt thứ 4 để chống spam
     * - Mua hàng (Purchase): 5.0 điểm / khách hàng mua khác nhau + 2.0 * log2(1 + tổng SL đã giới hạn 3/đơn)
     *   -> Tránh 1 đơn sỉ 20 máy áp đảo sản phẩm được nhiều khách hàng khác nhau tin mua
     * - Đánh giá sản phẩm (Rating): Chuẩn hóa theo chất lượng sao trung bình (trừ điểm sao thấp < 3★, thưởng >= 4★)
     */
    async getPopularProducts(limit = 8) {
        const [products, browsingRows, wishlistRows, orders, reviews, metrics] = await Promise.all([
            Product.findAll({ where: { isActive: true, stock: { [Op.gt]: 0 } } }),
            UserBrowsingHistory.findAll({ attributes: ['productId', 'viewCount'] }),
            UserWishlist.findAll({ attributes: ['productId'] }),
            Order.findAll({
                where: { status: 'completed' },
                attributes: ['id', 'userId'],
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

        // 3. Tổng hợp lượt mua hàng thực tế: tách biệt số khách hàng mua khác nhau & số lượng có giới hạn trần/đơn
        const purchaseStatMap = new Map(); // pid -> { buyers: Set, cappedUnits: number, rawUnits: number }
        orders.forEach(order => {
            const buyerKey = order.userId ? `u:${order.userId}` : `o:${order.id}`;
            (order.items || []).forEach(item => {
                if (item.productId) {
                    const pid = Number(item.productId);
                    const rawQty = Math.max(1, Number(item.quantity || 1));
                    const cappedQty = Math.min(3, rawQty);
                    if (!purchaseStatMap.has(pid)) {
                        purchaseStatMap.set(pid, { buyers: new Set(), cappedUnits: 0, rawUnits: 0 });
                    }
                    const stat = purchaseStatMap.get(pid);
                    stat.buyers.add(buyerKey);
                    stat.cappedUnits += cappedQty;
                    stat.rawUnits += rawQty;
                }
            });
        });

        // 4. Tổng hợp điểm đánh giá thực tế của người dùng (1.0 đến 5.0 sao)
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

            // (1) Xem sản phẩm (View): 1.0 điểm/lượt (tối đa 10 lượt tuyến tính, phần dư lấy log)
            const totalViews = Math.max(Number(p.viewCount || 0), historyViewMap.get(pid) || 0);
            const viewScore = Number(
                (Math.min(totalViews, 10) * 1.0 + Math.log2(1 + Math.max(0, totalViews - 10)) * 2.0).toFixed(2)
            );

            // (2) Tìm kiếm sản phẩm cụ thể (Search): 1.5 điểm/lượt (giảm biên nhẹ sau 5 lượt)
            const searchCount = Number(metrics.searchCounts[String(pid)] || 0);
            const searchScore = Number(
                (Math.min(searchCount, 5) * 1.5 + Math.log2(1 + Math.max(0, searchCount - 5)) * 1.5).toFixed(2)
            );

            // (3) Yêu thích (Wishlist): 2.0 điểm/lượt
            const wishlistCount = wishlistCountMap.get(pid) || 0;
            const wishlistScore = Number((wishlistCount * 2.0).toFixed(2));

            // (4) Thêm vào giỏ hàng (Cart): 3.0 điểm cho 3 lượt đầu, giảm biên log từ lượt 4 để tránh nhiễu spam
            const cartCount = Number(metrics.cartCounts[String(pid)] || 0);
            const cartScore = Number(
                (Math.min(cartCount, 3) * 3.0 + Math.log2(1 + Math.max(0, cartCount - 3)) * 1.5).toFixed(2)
            );

            // (5) Mua hàng (Purchase): 5.0 điểm/khách mua khác nhau + thưởng log theo số lượng (chống nhiễu đơn sỉ 20 máy)
            const purchaseStat = purchaseStatMap.get(pid);
            const distinctBuyers = purchaseStat ? purchaseStat.buyers.size : 0;
            const cappedUnits = purchaseStat ? purchaseStat.cappedUnits : 0;
            const purchaseCount = purchaseStat ? purchaseStat.rawUnits : 0;
            const purchaseScore = distinctBuyers > 0
                ? Number((distinctBuyers * 5.0 + Math.log2(1 + cappedUnits) * 2.0).toFixed(2))
                : 0;

            // (6) Đánh giá sản phẩm (Rating): Chuẩn hóa chất lượng sao (SP có review tốt >= 4★ cao hơn SP chưa có review; review xấu < 3★ bị trừ điểm)
            const reviewStat = reviewRatingsMap.get(pid);
            const fallbackProductRating = Math.min(5.0, Math.max(1.0, Number(p.rating || 5.0)));
            const actualRatingValue = reviewStat && reviewStat.count > 0
                ? Number((reviewStat.sum / reviewStat.count).toFixed(2))
                : fallbackProductRating;
            let ratingScore;
            if (reviewStat && reviewStat.count > 0) {
                const reviewWeight = Math.log2(1 + reviewStat.count) * 1.5;
                ratingScore = actualRatingValue >= 3.0
                    ? Number((actualRatingValue + (actualRatingValue - 3.0) * reviewWeight).toFixed(2))
                    : Number(Math.max(0, actualRatingValue - (3.0 - actualRatingValue) * reviewWeight).toFixed(2));
            } else {
                // Chưa có lượt đánh giá thực tế -> lấy 80% điểm sao mặc định để không đè lên sản phẩm có đánh giá thật
                ratingScore = Number((fallbackProductRating * 0.8).toFixed(2));
            }

            const popularityScore = Number(
                (viewScore + searchScore + wishlistScore + cartScore + purchaseScore + ratingScore).toFixed(2)
            );

            return {
                ...p,
                popularityScore,
                recommendationSource: 'popularity',
                recommendationLabel: 'Độ phổ biến',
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
                    distinctBuyers,
                    purchaseScore,
                    actualRating: actualRatingValue,
                    reviewCount: reviewStat ? reviewStat.count : 0,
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
                attributes: ['productId', 'viewCount', 'dwellSeconds', 'lastViewedAt'],
                order: [['viewCount', 'DESC'], ['dwellSeconds', 'DESC'], ['lastViewedAt', 'DESC']]
            }),
            UserWishlist.findAll({
                where: {
                    userId,
                    createdAt: { [Op.gte]: cutoffDate }
                },
                attributes: ['productId']
            }),
            Order.findAll({
                where: {
                    userId,
                    status: 'completed'
                },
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
            // Tách riêng: click xem >= 3 lần HOẶC tổng thời gian xem >= 50 giây đều là tín hiệu quan tâm mạnh
            const isStrongView = Number(v.viewCount || 1) >= 3 || Number(v.dwellSeconds || 0) >= 50;
            addScore(v.productId, isStrongView ? 4 : 1);
        });

        return Array.from(scoreMap.entries())
            .sort((a, b) => b[1] - a[1])
            .map(entry => entry[0]);
    }

    /**
     * Lấy các sản phẩm người dùng thực sự quan tâm/thích (điểm tương tác >= 4):
     * - Đã mua hàng (+6), Đánh giá tốt >= 4★ (+4/+5), Thả tim (+4), hoặc Click xem >= 3 lần / Thời gian xem >= 50 giây (+4)
     * Loại trừ các lượt click lướt qua chỉ 1-2 lần và xem dưới 50 giây để tránh nhiễu.
     */
    async getUserStrongInteractedProducts(userId, limit = 8) {
        if (!userId) return [];

        await this.pruneExpiredInteractions(userId, 30);
        const cutoffDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

        const [deepViews, wishlistItems, orders, goodReviews] = await Promise.all([
            UserBrowsingHistory.findAll({
                where: {
                    userId,
                    lastViewedAt: { [Op.gte]: cutoffDate },
                    [Op.or]: [
                        { viewCount: { [Op.gte]: 3 } },
                        { dwellSeconds: { [Op.gte]: 50 } }
                    ]
                },
                attributes: ['productId', 'viewCount', 'dwellSeconds', 'lastViewedAt'],
                order: [['viewCount', 'DESC'], ['dwellSeconds', 'DESC'], ['lastViewedAt', 'DESC']]
            }),
            UserWishlist.findAll({
                where: {
                    userId,
                    createdAt: { [Op.gte]: cutoffDate }
                },
                attributes: ['productId']
            }),
            Order.findAll({
                where: {
                    userId,
                    status: 'completed'
                },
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

        const scoreMap = new Map();
        const addScore = (prodId, pts) => {
            const id = Number(prodId);
            if (!id) return;
            scoreMap.set(id, (scoreMap.get(id) || 0) + pts);
        };

        orders.forEach(o => (o.items || []).forEach(item => { if (item.productId) addScore(item.productId, 6); }));
        goodReviews.forEach(r => addScore(r.productId, Number(r.rating) === 5 ? 5 : 4));
        wishlistItems.forEach(w => addScore(w.productId, 4));
        deepViews.forEach(v => {
            const clickBonus = Math.min(4, Math.max(0, Number(v.viewCount || 0) - 3));
            const dwellBonus = Number(v.dwellSeconds || 0) >= 50 ? 2 : 0;
            addScore(v.productId, 4 + Math.min(4, clickBonus + dwellBonus));
        });

        const topIds = Array.from(scoreMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(entry => entry[0]);

        if (topIds.length === 0) return [];

        const products = await Product.findAll({
            where: { id: { [Op.in]: topIds }, isActive: true }
        });
        const productMap = new Map(products.map(p => [Number(p.id), p]));
        return topIds.map(id => productMap.get(Number(id))).filter(Boolean);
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
     * Lấy danh sách ID sản phẩm mà người dùng đã MUA THÀNH CÔNG (chỉ tính đơn trạng thái 'completed')
     * Dùng riêng cho Lọc cộng tác 1 tiêu chí duy nhất (Purchase-only)
     */
    async getUserPurchasedProductIds(userId) {
        if (!userId) return [];
        const orders = await Order.findAll({
            where: {
                userId,
                status: 'completed'
            },
            include: [{ model: OrderItem, as: 'items', attributes: ['productId'] }]
        });
        const purchasedSet = new Set();
        orders.forEach(o => {
            (o.items || []).forEach(item => {
                if (item.productId) purchasedSet.add(Number(item.productId));
            });
        });
        return Array.from(purchasedSet);
    }

    /**
     * BỘ LỌC 3: LỌC CỘNG TÁC (User-Based Collaborative Filtering + Cosine Similarity)
     * Chỉ dùng 1 tiêu chí duy nhất: LỊCH SỬ MUA HÀNG THÀNH CÔNG (Order trạng thái 'completed')
     * để tìm những người dùng có sở thích mua giống nhau và gợi ý sản phẩm đối phương đã mua mà người kia chưa mua.
     */
    async buildUserItemInteractionMatrix() {
        const orders = await Order.findAll({
            where: {
                userId: { [Op.ne]: null },
                status: 'completed'
            },
            include: [{ model: OrderItem, as: 'items', attributes: ['productId', 'quantity'] }]
        });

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

        // Tiêu chí duy nhất: Mua hàng (Purchase): 5.0 điểm * số lượng (tối đa 3/đơn)
        orders.forEach(o => {
            (o.items || []).forEach(item => {
                if (item.productId) {
                    const qty = Math.min(3, Math.max(1, Number(item.quantity || 1)));
                    addWeight(o.userId, item.productId, 5.0 * qty);
                }
            });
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
     * Áp dụng ngưỡng tương đồng tối thiểu (minSimilarity = 0.15) để loại bỏ nhiễu trùng ngẫu nhiên
     */
    async findSimilarUsersWithCosine(targetUserId, topK = 20, minSimilarity = 0.15) {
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
            if (cosineSim >= minSimilarity) {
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
     * Predicted(u, i) = Sum(sim(u, v) * R(v, i)) / Sum(sim(u, v))
     * Kết hợp độ tin cậy láng giềng gần nhất (maxSim) và số láng giềng ủng hộ (neighborCount)
     * để tránh một đơn hàng số lượng lớn từ láng giềng xa làm lệch bảng xếp hạng.
     */
    async getCollaborativeRecommendationsByCosine(targetUserId, excludeProductIds = [], limit = 8) {
        const { similarUsers, userMatrix } = await this.findSimilarUsersWithCosine(targetUserId, 20);
        if (!similarUsers || similarUsers.length === 0) return [];

        const excludeSet = new Set((excludeProductIds || []).map(id => Number(id)));
        const candidateScores = new Map(); // Map<productId, { weightedSum, simSum, maxSim, neighborCount }>

        similarUsers.forEach(({ userId: neighborId, similarity }) => {
            const neighborVector = userMatrix.get(neighborId);
            if (!neighborVector) return;

            for (const [prodId, ratingV] of neighborVector.entries()) {
                // Bỏ qua các sản phẩm mà targetUser đã mua rồi và xét mọi giao dịch mua hợp lệ từ láng giềng (>= 1.0)
                if (excludeSet.has(prodId) || ratingV < 1.0) continue;

                if (!candidateScores.has(prodId)) {
                    candidateScores.set(prodId, { weightedSum: 0, simSum: 0, maxSim: 0, neighborCount: 0 });
                }
                const stat = candidateScores.get(prodId);
                stat.weightedSum += similarity * ratingV;
                stat.simSum += similarity;
                stat.neighborCount += 1;
                if (similarity > stat.maxSim) stat.maxSim = similarity;
            }
        });

        if (candidateScores.size === 0) return [];

        const rankedCandidates = Array.from(candidateScores.entries())
            .map(([productId, stat]) => {
                const predictedRating = stat.simSum > 0 ? stat.weightedSum / stat.simSum : 0;
                const confidenceFactor = 0.55 + 0.45 * stat.maxSim;
                const supportFactor = Math.min(1.4, 1 + 0.15 * (stat.neighborCount - 1));
                const normalizedCollabScore = predictedRating * confidenceFactor * supportFactor;
                return {
                    productId,
                    collaborativeScore: Number(normalizedCollabScore.toFixed(3)),
                    predictedRating: Number(predictedRating.toFixed(2)),
                    cosineSimilarity: Number(stat.maxSim.toFixed(4)),
                    neighborCount: stat.neighborCount
                };
            })
            .sort((a, b) => {
                if (b.collaborativeScore !== a.collaborativeScore) {
                    return b.collaborativeScore - a.collaborativeScore;
                }
                if (b.cosineSimilarity !== a.cosineSimilarity) {
                    return b.cosineSimilarity - a.cosineSimilarity;
                }
                return b.predictedRating - a.predictedRating;
            })
            .slice(0, limit);

        const topProductIds = rankedCandidates.map(c => c.productId);
        const products = await Product.findAll({
            where: {
                id: { [Op.in]: topProductIds },
                isActive: true,
                stock: { [Op.gt]: 0 }
            }
        });

        const productMap = new Map(products.map(p => [Number(p.id), p]));
        return rankedCandidates
            .map(c => {
                const prod = productMap.get(c.productId);
                if (!prod) return null;
                const pJson = typeof prod.toJSON === 'function' ? prod.toJSON() : { ...prod };
                const simPercent = Math.min(99, Math.max(1, Math.round(c.cosineSimilarity * 100)));
                return {
                    ...pJson,
                    cosineSimilarity: c.cosineSimilarity,
                    collaborativeScore: c.collaborativeScore,
                    neighborCount: c.neighborCount,
                    matchScore: simPercent,
                    recommendationSource: 'collaborative',
                    recommendationLabel: 'Lọc cộng tác',
                    matchReasons: [
                        c.neighborCount > 1
                            ? `${c.neighborCount} khách có gu mua giống bạn (${simPercent}%) đã mua`
                            : `Khách hàng có sở thích mua giống bạn (${simPercent}%) đã mua`
                    ]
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
