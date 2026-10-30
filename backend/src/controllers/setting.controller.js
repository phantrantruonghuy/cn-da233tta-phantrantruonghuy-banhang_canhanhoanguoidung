const settingService = require('../services/setting.service');
const { sendSuccess, sendError } = require('../utils/response.util');

class SettingController {
    async get(req, res, next) {
        try {
            const settings = await settingService.getSettings();
            return sendSuccess(res, settings);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async update(req, res, next) {
        try {
            const settings = await settingService.updateSettings(req.body);
            return sendSuccess(res, settings, 'Cập nhật cấu hình website thành công');
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async contact(req, res, next) {
        try {
            // Nhận tin nhắn liên hệ
            return sendSuccess(res, null, 'Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi sớm nhất.');
        } catch (error) {
            return sendError(res, error.message);
        }
    }
}

module.exports = new SettingController();
