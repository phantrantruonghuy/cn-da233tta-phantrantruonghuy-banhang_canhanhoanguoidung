const accessoryService = require('../services/accessory.service');
const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS } = require('../constants');

class AccessoryController {
    async getAll(req, res, next) {
        try {
            const accessories = await accessoryService.getAllAccessories(req.query);
            return sendSuccess(res, accessories);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getById(req, res, next) {
        try {
            const accessory = await accessoryService.getAccessoryById(req.params.id);
            return sendSuccess(res, accessory);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.NOT_FOUND);
        }
    }

    async create(req, res, next) {
        try {
            const accessory = await accessoryService.createAccessory(req.body);
            return sendSuccess(res, accessory, 'Thêm phụ kiện thành công', HTTP_STATUS.CREATED);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async update(req, res, next) {
        try {
            const accessory = await accessoryService.updateAccessory(req.params.id, req.body);
            return sendSuccess(res, accessory, 'Cập nhật phụ kiện thành công');
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async delete(req, res, next) {
        try {
            await accessoryService.deleteAccessory(req.params.id);
            return sendSuccess(res, null, 'Xóa phụ kiện thành công');
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.NOT_FOUND);
        }
    }
}

module.exports = new AccessoryController();
