const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const orderController = require('../controllers/order.controller');
const settingController = require('../controllers/setting.controller');
const { authenticateAdmin, authenticateAdminStream } = require('../middlewares/auth.middleware');

// Luồng SSE real-time cho chuông thông báo Admin (hỗ trợ cả Bearer header và ?token= của EventSource)
router.get('/notifications/stream', authenticateAdminStream, adminController.streamNotifications);

// Mọi route admin đều cần xác thực quyền Admin (Rule 8)
router.use(authenticateAdmin);

router.get('/stats', adminController.getStats);
router.get('/revenue', adminController.getRevenue);
router.get('/top-products', adminController.getTopProducts);
router.get('/notifications', adminController.getNotifications);
router.patch('/notifications/read', adminController.markNotificationsRead);
router.get('/customers', adminController.getCustomers);
router.get('/customers/:id', adminController.getCustomerDetail);
router.post('/customers', adminController.createCustomer);
router.put('/customers/:id', adminController.updateCustomer);
router.delete('/customers/:id', adminController.deleteCustomer);

router.get('/orders', orderController.getAll);
router.put('/orders/:id', adminController.updateOrder);
router.patch('/orders/:id/status', orderController.updateStatus);
router.patch('/orders/:id/confirm-payment', adminController.confirmOrderPayment);
router.patch('/orders/:id/refund-cancel', adminController.refundCancelOrder);

// Quản lý & Giám sát 3 bộ lọc gợi ý (Recommendation Engine: Popularity, Content-based, Collaborative)
router.get('/recommendations/overview', adminController.getRecommendationOverview);
router.get('/recommendations/simulate', adminController.simulateRecommendations);

router.put('/settings', settingController.update);

module.exports = router;
