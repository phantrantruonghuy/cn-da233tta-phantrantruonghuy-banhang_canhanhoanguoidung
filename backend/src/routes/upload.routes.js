const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/upload.controller');
const upload = require('../middlewares/upload.middleware');
const { authenticateAdminOrUser } = require('../middlewares/auth.middleware');

// Upload ảnh đơn
router.post('/single', authenticateAdminOrUser, upload.single('image'), uploadController.uploadSingle);

module.exports = router;
