const personalizationService = require('../services/personalization.service');
const { sendSuccess: successResponse, sendError: errorResponse } = require('../utils/response.util');
const { verifyToken } = require('../utils/token.util');

class PersonalizationController {
    // ==========================================
    // 1. SỔ ĐỊA CHỈ (Addresses)
    // ==========================================
    async getAddresses(req, res, next) {
        try {
            const addresses = await personalizationService.getAddresses(req.user.id);
            return successResponse(res, addresses, 'Lấy danh sách địa chỉ thành công');
        } catch (error) {
            next(error);
        }
    }

    async addAddress(req, res, next) {
        try {
            const address = await personalizationService.addAddress(req.user.id, req.body);
            return successResponse(res, address, 'Thêm địa chỉ giao hàng thành công', 201);
        } catch (error) {
            next(error);
        }
    }

    async updateAddress(req, res, next) {
        try {
            const address = await personalizationService.updateAddress(req.params.id, req.user.id, req.body);
            return successResponse(res, address, 'Cập nhật địa chỉ thành công');
        } catch (error) {
            next(error);
        }
    }

    async setDefaultAddress(req, res, next) {
        try {
            const address = await personalizationService.setDefaultAddress(req.params.id, req.user.id);
            return successResponse(res, address, 'Đã đặt làm địa chỉ mặc định');
        } catch (error) {
            next(error);
        }
    }

    async deleteAddress(req, res, next) {
        try {
            await personalizationService.deleteAddress(req.params.id, req.user.id);
            return successResponse(res, null, 'Đã xóa địa chỉ thành công');
        } catch (error) {
            next(error);
        }
    }

    // ==========================================
    // 2. DANH SÁCH YÊU THÍCH (Wishlist)
    // ==========================================
    async getWishlist(req, res, next) {
        try {
            const items = await personalizationService.getWishlist(req.user.id);
            return successResponse(res, items, 'Lấy danh sách yêu thích thành công');
        } catch (error) {
            next(error);
        }
    }

    async toggleWishlist(req, res, next) {
        try {
            const productId = req.params.productId || req.body.productId;
            const result = await personalizationService.toggleWishlist(req.user.id, productId);
            return successResponse(res, result, result.message);
        } catch (error) {
            next(error);
        }
    }

    async checkWishlist(req, res, next) {
        try {
            const status = await personalizationService.checkWishlistStatus(req.user.id, req.params.productId);
            return successResponse(res, status);
        } catch (error) {
            next(error);
        }
    }

    // ==========================================
    // 3. LỊCH SỬ XEM & GỢI Ý CÁ NHÂN HÓA
    // ==========================================
    async recordView(req, res, next) {
        try {
            const productId = req.params.productId || req.body.productId;
            const dwellSeconds = Number(req.body?.dwellSeconds || req.query?.dwellSeconds || 0);
            const result = await personalizationService.recordProductView(req.user.id, productId, { dwellSeconds });
            return successResponse(res, result, 'Đã ghi nhận lịch sử xem');
        } catch (error) {
            next(error);
        }
    }

    async getRecentlyViewed(req, res, next) {
        try {
            const limit = parseInt(req.query.limit, 10) || 8;
            const items = await personalizationService.getRecentlyViewed(req.user.id, limit);
            return successResponse(res, items, 'Lấy lịch sử xem gần đây thành công');
        } catch (error) {
            next(error);
        }
    }

    async clearHistory(req, res, next) {
        try {
            await personalizationService.clearHistory(req.user.id);
            return successResponse(res, null, 'Đã xóa lịch sử xem hàng');
        } catch (error) {
            next(error);
        }
    }

    async getRecommendations(req, res, next) {
        try {
            const limit = parseInt(req.query.limit, 10) || 8;
            const type = req.query.type || 'hybrid';
            const items = await personalizationService.getRecommendations(req.user.id, type, limit);
            return successResponse(res, items, `Lấy danh sách gợi ý (${type}) thành công`);
        } catch (error) {
            next(error);
        }
    }

    async getPopular(req, res, next) {
        try {
            const limit = parseInt(req.query.limit, 10) || 8;
            const items = await personalizationService.recommendByPopularity(limit);
            return successResponse(res, items, 'Lấy danh sách sản phẩm phổ biến thành công');
        } catch (error) {
            next(error);
        }
    }

    async getRecommendationTags(req, res, next) {
        try {
            const userId = req.user ? req.user.id : null;
            const data = await personalizationService.getProductRecommendationTags(userId);
            return successResponse(res, data, 'Lấy nhãn phân loại bộ lọc gợi ý thành công');
        } catch (error) {
            next(error);
        }
    }

    async recordCartSignal(req, res, next) {
        try {
            const productId = req.params.productId || req.body?.productId;
            const quantity = Number(req.body?.quantity || 1);
            await personalizationService.recordCartAddition(productId, quantity);
            return successResponse(res, { recorded: true }, 'Đã ghi nhận điểm phổ biến giỏ hàng (+3.0đ)');
        } catch (error) {
            next(error);
        }
    }

    async getOnboardingStatus(req, res, next) {
        try {
            const status = await personalizationService.getOnboardingStatus(req.user.id);
            return successResponse(res, status, 'Kiểm tra trạng thái khảo sát cá nhân hóa thành công');
        } catch (error) {
            next(error);
        }
    }

    async submitSurvey(req, res, next) {
        try {
            let userId = req.user ? req.user.id : null;
            if (!userId && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
                try {
                    const token = req.headers.authorization.split(' ')[1];
                    const decoded = verifyToken(token, false);
                    if (decoded && decoded.id) userId = decoded.id;
                } catch (e) {
                    // Nếu token hết hạn hoặc khách vãng lai thì vẫn cho phép gợi ý không cần lưu DB
                }
            }
            const limit = parseInt(req.query.limit || req.body?.limit, 10) || 8;
            const result = await personalizationService.submitSurveyAndRecommend(userId, req.body || {}, limit);
            return successResponse(res, result, 'Thiết lập sở thích và tạo gợi ý cá nhân hóa thành công');
        } catch (error) {
            next(error);
        }
    }

    // ==========================================
    // 4. SỞ THÍCH & THIẾT LẬP (Preferences)
    // ==========================================
    async getPreference(req, res, next) {
        try {
            const pref = await personalizationService.getPreference(req.user.id);
            return successResponse(res, pref, 'Lấy thiết lập cá nhân thành công');
        } catch (error) {
            next(error);
        }
    }

    async updatePreference(req, res, next) {
        try {
            const pref = await personalizationService.updatePreference(req.user.id, req.body);
            return successResponse(res, pref, 'Cập nhật thiết lập cá nhân thành công');
        } catch (error) {
            next(error);
        }
    }

    // ==========================================
    // 5. THÔNG BÁO CÁ NHÂN (Notifications)
    // ==========================================
    async getNotifications(req, res, next) {
        try {
            const limit = parseInt(req.query.limit, 10) || 20;
            const result = await personalizationService.getNotifications(req.user.id, limit);
            return successResponse(res, result, 'Lấy danh sách thông báo thành công');
        } catch (error) {
            next(error);
        }
    }

    async markAsRead(req, res, next) {
        try {
            await personalizationService.markNotificationAsRead(req.params.id, req.user.id);
            return successResponse(res, null, 'Đã đánh dấu thông báo đã đọc');
        } catch (error) {
            next(error);
        }
    }

    async markAllAsRead(req, res, next) {
        try {
            await personalizationService.markAllNotificationsAsRead(req.user.id);
            return successResponse(res, null, 'Đã đánh dấu tất cả thông báo đã đọc');
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new PersonalizationController();
