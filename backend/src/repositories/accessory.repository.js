const { Accessory } = require('../models');

class AccessoryRepository {
    async findById(id) {
        return await Accessory.findByPk(id);
    }

    async findAll(filter = {}) {
        return await Accessory.findAll({
            where: filter,
            order: [['createdAt', 'DESC']]
        });
    }

    async create(accessoryData) {
        return await Accessory.create(accessoryData);
    }

    async update(id, updateData) {
        const accessory = await this.findById(id);
        if (!accessory) return null;
        return await accessory.update(updateData);
    }

    async delete(id) {
        const accessory = await this.findById(id);
        if (!accessory) return false;
        await accessory.destroy();
        return true;
    }

    async count() {
        return await Accessory.count();
    }
}

module.exports = new AccessoryRepository();
