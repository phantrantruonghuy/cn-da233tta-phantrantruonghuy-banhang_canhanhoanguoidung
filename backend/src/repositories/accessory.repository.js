const { Accessory } = require('../models');
const { Op } = require('sequelize');
const { inferAccessoryBrand, inferAccessoryCompatibility } = require('../utils/accessory-compatibility.util');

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
        const payload = { ...accessoryData };
        if (!payload.brand || String(payload.brand).trim().toLowerCase() === 'chính hãng') {
            payload.brand = inferAccessoryBrand(payload.name, payload.brand);
        }
        if (!payload.compatible || !String(payload.compatible).trim()) {
            payload.compatible = inferAccessoryCompatibility(payload.name, payload.type, payload.brand);
        }
        if (payload.stock !== undefined) {
            const s = Number(payload.stock);
            if (s <= 0) {
                payload.isActive = false;
            } else if (payload.isActive === undefined) {
                payload.isActive = true;
            }
        }
        return await Accessory.create(payload);
    }

    async update(id, updateData) {
        const accessory = await this.findById(id);
        if (!accessory) return null;
        const payload = { ...updateData };
        if (payload.compatible !== undefined && !String(payload.compatible).trim()) {
            payload.compatible = inferAccessoryCompatibility(
                payload.name || accessory.name,
                payload.type || accessory.type,
                payload.brand || accessory.brand
            );
        }
        if (payload.stock !== undefined) {
            const s = Number(payload.stock);
            if (s <= 0) {
                payload.isActive = false;
            } else if (payload.isActive === undefined && accessory.stock <= 0) {
                payload.isActive = true;
            }
        }
        return await accessory.update(payload);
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
