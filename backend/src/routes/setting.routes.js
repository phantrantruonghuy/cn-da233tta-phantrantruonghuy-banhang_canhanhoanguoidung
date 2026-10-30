const express = require('express');
const router = express.Router();
const settingController = require('../controllers/setting.controller');
const { authenticateAdmin } = require('../middlewares/auth.middleware');

router.get('/', settingController.get);
router.put('/', authenticateAdmin, settingController.update);

module.exports = router;
