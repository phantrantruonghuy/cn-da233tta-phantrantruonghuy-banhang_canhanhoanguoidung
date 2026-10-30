const express = require('express');
const router = express.Router();
const accessoryController = require('../controllers/accessory.controller');
const { authenticateAdmin } = require('../middlewares/auth.middleware');

router.get('/', accessoryController.getAll);
router.get('/:id', accessoryController.getById);

router.post('/', authenticateAdmin, accessoryController.create);
router.put('/:id', authenticateAdmin, accessoryController.update);
router.delete('/:id', authenticateAdmin, accessoryController.delete);

module.exports = router;
