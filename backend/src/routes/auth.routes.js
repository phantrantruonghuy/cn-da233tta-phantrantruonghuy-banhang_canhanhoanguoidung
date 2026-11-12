const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const { registerValidator, loginValidator } = require('../validators/auth.validator');
const { authenticateUser } = require('../middlewares/auth.middleware');

router.post('/register', registerValidator, validate, authController.register);
router.post('/login', loginValidator, validate, authController.login);
router.post('/google-login', authController.userGoogleLogin);
router.get('/google/user', authController.renderGoogleUserPopup);
router.post('/admin-login', loginValidator, validate, authController.adminLogin);
router.post('/admin-google-login', authController.adminGoogleLogin);
router.get('/google/admin', authController.renderGoogleAdminPopup);
router.get('/google/callback', authController.handleGoogleCallback);
router.get('/admin-google-config', authController.getAdminGoogleConfig);
router.post('/admin-google-config', authController.saveAdminGoogleConfig);

router.get('/profile', authenticateUser, authController.getProfile);
router.put('/profile', authenticateUser, authController.updateProfile);
router.put('/change-password', authenticateUser, authController.changePassword);

module.exports = router;
