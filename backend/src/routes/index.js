const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const productRoutes = require('./product.routes');
const accessoryRoutes = require('./accessory.routes');
const orderRoutes = require('./order.routes');
const reviewRoutes = require('./review.routes');
const settingRoutes = require('./setting.routes');
const uploadRoutes = require('./upload.routes');
const adminRoutes = require('./admin.routes');
const personalizationRoutes = require('./personalization.routes');
const cartRoutes = require('./cart.routes');
const settingController = require('../controllers/setting.controller');

// Mount Modules
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/accessories', accessoryRoutes);
router.use('/orders', orderRoutes);
router.use('/reviews', reviewRoutes);
router.use('/settings', settingRoutes);
router.use('/upload', uploadRoutes);
router.use('/admin', adminRoutes);
router.use('/personalization', personalizationRoutes);
router.use('/user', personalizationRoutes);
router.use('/cart', cartRoutes);

// Contact endpoint
router.post('/contact', settingController.contact);

// Health check endpoint
router.get('/health', (req, res) => {
    res.json({ status: 'UP', timestamp: new Date().toISOString() });
});

module.exports = router;
