const accessoryRepository = require('../repositories/accessory.repository');

class AccessoryService {
    async getAllAccessories(filter) {
        return await accessoryRepository.findAll(filter);
    }

    async getAccessoryById(id) {
        const accessory = await accessoryRepository.findById(id);
        if (!accessory) {
            throw new Error('Không tìm thấy phụ kiện');
        }
        return accessory;
    }

    async createAccessory(data) {
        return await accessoryRepository.create(data);
    }

    async updateAccessory(id, data) {
        const accessory = await accessoryRepository.update(id, data);
        if (!accessory) {
            throw new Error('Không tìm thấy phụ kiện');
        }
        return accessory;
    }

    async deleteAccessory(id) {
        const success = await accessoryRepository.delete(id);
        if (!success) {
            throw new Error('Không tìm thấy phụ kiện');
        }
        return true;
    }
}

module.exports = new AccessoryService();
