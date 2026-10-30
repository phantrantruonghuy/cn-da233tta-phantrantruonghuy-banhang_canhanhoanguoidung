const { Setting } = require('../models');

class SettingRepository {
    async getAll() {
        const rows = await Setting.findAll();
        const settings = {};
        rows.forEach(r => {
            settings[r.key] = r.value;
        });
        return settings;
    }

    async upsert(key, value) {
        const existing = await Setting.findOne({ where: { key } });
        if (existing) {
            return await existing.update({ value });
        }
        return await Setting.create({ key, value });
    }

    async updateMultiple(settingsObj) {
        const promises = Object.entries(settingsObj).map(([key, val]) => {
            return this.upsert(key, val);
        });
        await Promise.all(promises);
        return await this.getAll();
    }
}

module.exports = new SettingRepository();
