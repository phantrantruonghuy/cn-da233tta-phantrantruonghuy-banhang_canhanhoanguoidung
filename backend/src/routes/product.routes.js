const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const validate = require('../middlewares/validate.middleware');
const { productValidator, updateProductValidator } = require('../validators/product.validator');
const { authenticateAdmin } = require('../middlewares/auth.middleware');

// Public product routes
router.get('/', productController.getAll);
router.get('/hot', productController.getHot);
router.get('/discount', productController.getDiscount);
router.get('/best-seller', productController.getBestSeller);
router.get('/:id', productController.getById);

// Admin product routes (Rule 8: Middleware authorization)
router.post('/', authenticateAdmin, productValidator, validate, productController.create);
router.put('/:id', authenticateAdmin, updateProductValidator, validate, productController.update);
router.delete('/:id', authenticateAdmin, productController.delete);

module.exports = router;
