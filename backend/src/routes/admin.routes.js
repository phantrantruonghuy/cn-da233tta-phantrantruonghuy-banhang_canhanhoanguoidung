const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const orderController = require('../controllers/order.controller');
const settingController = require('../controllers/setting.controller');
const { authenticateAdmin } = require('../middlewares/auth.middleware');

// Mọi route admin đều cần xác thực quyền Admin (Rule 8)
router.use(authenticateAdmin);

router.get('/stats', adminController.getStats);
router.get('/customers', adminController.getCustomers);
router.delete('/customers/:id', adminController.deleteCustomer);

router.get('/orders', orderController.getAll);
router.patch('/orders/:id/status', orderController.updateStatus);

router.put('/settings', settingController.update);

module.exports = router;
