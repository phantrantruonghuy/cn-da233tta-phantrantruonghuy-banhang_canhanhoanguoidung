const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { authenticateAdmin } = require('../middlewares/auth.middleware');

router.get('/product/:productId', reviewController.getByProduct);
router.post('/', reviewController.create);
router.get('/', reviewController.getAll);

router.patch('/:id/status', authenticateAdmin, reviewController.updateStatus);
router.delete('/:id', authenticateAdmin, reviewController.delete);

module.exports = router;
