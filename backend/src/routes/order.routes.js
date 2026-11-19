const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const validate = require('../middlewares/validate.middleware');
const { createOrderValidator } = require('../validators/order.validator');
const { authenticateUser, authenticateAdmin, optionalAuthenticateUser } = require('../middlewares/auth.middleware');

router.post('/', optionalAuthenticateUser, createOrderValidator, validate, orderController.create);
router.get('/track', orderController.track);
router.get('/my-orders', authenticateUser, orderController.getMyOrders);
router.get('/:id/payment-status', orderController.getPaymentStatus);
router.post('/:id/confirm-payment', optionalAuthenticateUser, orderController.confirmQrPayment);
router.patch('/:id/cancel', authenticateUser, orderController.cancel);
router.get('/:id', orderController.getById);

module.exports = router;
