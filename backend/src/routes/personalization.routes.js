const express = require('express');
const router = express.Router();
const personalizationController = require('../controllers/personalization.controller');
const { authenticateUser, optionalAuthenticateUser } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { addressValidator, preferenceValidator } = require('../validators/personalization.validator');

// Endpoint công khai không cần đăng nhập: Lọc độ phổ biến, nhãn gợi ý & Gợi ý theo Khảo sát 6 câu hỏi (Cold-Start)
router.get('/recommendations/popular', personalizationController.getPopular);
router.get('/recommendations/tags', optionalAuthenticateUser, personalizationController.getRecommendationTags);
router.post('/recommendations/survey', personalizationController.submitSurvey);

// Các endpoint cá nhân hóa bên dưới yêu cầu người dùng đăng nhập
router.use(authenticateUser);

router.post('/cart-signal/:productId', personalizationController.recordCartSignal);
router.get('/onboarding-status', personalizationController.getOnboardingStatus);

// ==========================================
// 1. SỔ ĐỊA CHỈ NHẬN HÀNG (Addresses)
// ==========================================
router.get('/addresses', personalizationController.getAddresses);
router.post('/addresses', addressValidator, validate, personalizationController.addAddress);
router.put('/addresses/:id', addressValidator, validate, personalizationController.updateAddress);
router.patch('/addresses/:id/default', personalizationController.setDefaultAddress);
router.delete('/addresses/:id', personalizationController.deleteAddress);

// ==========================================
// 2. DANH SÁCH YÊU THÍCH (Wishlist)
// ==========================================
router.get('/wishlist', personalizationController.getWishlist);
router.post('/wishlist/:productId/toggle', personalizationController.toggleWishlist);
router.get('/wishlist/:productId/status', personalizationController.checkWishlist);

// ==========================================
// 3. LỊCH SỬ XEM & GỢI Ý (History & Recommendations)
// ==========================================
router.post('/history/:productId', personalizationController.recordView);
router.get('/history', personalizationController.getRecentlyViewed);
router.delete('/history', personalizationController.clearHistory);
router.get('/recommendations', personalizationController.getRecommendations);

// ==========================================
// 4. THIẾT LẬP CÁ NHÂN HÓA (Preferences)
// ==========================================
router.get('/preferences', personalizationController.getPreference);
router.put('/preferences', preferenceValidator, validate, personalizationController.updatePreference);

// ==========================================
// 5. THÔNG BÁO CÁ NHÂN (Notifications)
// ==========================================
router.get('/notifications', personalizationController.getNotifications);
router.patch('/notifications/:id/read', personalizationController.markAsRead);
router.patch('/notifications/read-all', personalizationController.markAllAsRead);

module.exports = router;
