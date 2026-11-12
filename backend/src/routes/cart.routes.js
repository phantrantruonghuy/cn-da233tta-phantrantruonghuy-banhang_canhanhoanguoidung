const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cart.controller');
const { authenticateUser, optionalAuthenticateUser } = require('../middlewares/auth.middleware');

router.get('/', optionalAuthenticateUser, cartController.getCart);
router.post('/add', authenticateUser, cartController.addItem);
router.put('/item/:id', authenticateUser, cartController.updateQuantity);
router.delete('/item/:id', authenticateUser, cartController.removeItem);
router.post('/clear', authenticateUser, cartController.clearCart);

module.exports = router;
