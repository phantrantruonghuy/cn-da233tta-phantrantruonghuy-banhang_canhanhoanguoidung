const settingRepository = require('../repositories/setting.repository');

class SettingService {
    async getSettings() {
        const settings = await settingRepository.getAll();
        return {
            websiteName: settings.websiteName || 'TH Tech',
            websiteLogo: settings.websiteLogo || '',
            hotline: settings.hotline || '1800.6789',
            email: settings.email || 'info@thegioididong.com',
            address: settings.address || '123 Đường ABC, Quận 1, TP.HCM',
            ...settings
        };
    }

    async updateSettings(settingsObj) {
        return await settingRepository.updateMultiple(settingsObj);
    }
}

module.exports = new SettingService();
