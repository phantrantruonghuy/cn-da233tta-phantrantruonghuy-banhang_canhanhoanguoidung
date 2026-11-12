const { Accessory } = require('../models');
const { Op } = require('sequelize');

class AccessoryRepository {
    async findById(id) {
        return await Accessory.findByPk(id);
    }

    async findAll(filter = {}) {
        const where = { ...filter };
        const isAdmin = where.admin === true || where.admin === 'true';
        delete where.admin;

        // Nếu KHÔNG phải Admin truy vấn (Web người dùng mua hàng):
        // Tự động đóng hiển thị phụ kiện hết hàng hoặc bị ẩn (isActive = true và stock > 0)
        if (!isAdmin) {
            where.isActive = true;
            where.stock = { [Op.gt]: 0 };
        }

        return await Accessory.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });
    }

    async create(accessoryData) {
        if (accessoryData.stock !== undefined) {
            const s = Number(accessoryData.stock);
            if (s <= 0) {
                accessoryData.isActive = false;
            } else if (accessoryData.isActive === undefined) {
                accessoryData.isActive = true;
            }
        }
        return await Accessory.create(accessoryData);
    }

    async update(id, updateData) {
        const accessory = await this.findById(id);
        if (!accessory) return null;
        if (updateData.stock !== undefined) {
            const s = Number(updateData.stock);
            if (s <= 0) {
                updateData.isActive = false;
            } else if (updateData.isActive === undefined && accessory.stock <= 0) {
                updateData.isActive = true;
            }
        }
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
