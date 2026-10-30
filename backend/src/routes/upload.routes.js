const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/upload.controller');
const upload = require('../middlewares/upload.middleware');
const { authenticateAdmin } = require('../middlewares/auth.middleware');

// Upload ảnh đơn (Rule 13)
router.post('/single', authenticateAdmin, upload.single('image'), uploadController.uploadSingle);

module.exports = router;
