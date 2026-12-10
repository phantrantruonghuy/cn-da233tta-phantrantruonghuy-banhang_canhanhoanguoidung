const { Accessory, sequelize } = require('../models');
const { Op } = require('sequelize');
const { inferAccessoryBrand, inferAccessoryCompatibility } = require('../utils/accessory-compatibility.util');

const PROMO_DISCOUNT_PERCENT = 10;

function applyAccessoryPromoPricing(inputData, existingAccessory = null) {
    const payload = { ...inputData };
    const hasPricingField =
        payload.price !== undefined ||
        payload.basePrice !== undefined ||
        payload.oldPrice !== undefined ||
        payload.discount !== undefined ||
        payload.isPromo !== undefined;

    if (!hasPricingField) {
        return payload;
    }

    const existingOld = existingAccessory ? Number(existingAccessory.oldPrice || 0) : 0;
    const existingPrice = existingAccessory ? Number(existingAccessory.price || 0) : 0;
    const existingWasPromo = existingOld > existingPrice && existingPrice > 0;

    let isPromo;
    if (payload.isPromo !== undefined) {
        isPromo = payload.isPromo === true || payload.isPromo === 'true';
    } else if (payload.discount !== undefined) {
        isPromo = Number(payload.discount) > 0;
    } else if (payload.oldPrice !== undefined) {
        const nextPrice = payload.price !== undefined ? Number(payload.price) : existingPrice;
        isPromo = Number(payload.oldPrice) > nextPrice && nextPrice > 0;
    } else {
        isPromo = existingWasPromo;
    }

    let basePrice = 0;
    if (Number(payload.basePrice) > 0) {
        basePrice = Math.round(Number(payload.basePrice));
    } else if (isPromo && Number(payload.oldPrice) > 0) {
        basePrice = Math.round(Number(payload.oldPrice));
    } else if (payload.price !== undefined && Number(payload.price) > 0) {
        basePrice = Math.round(Number(payload.price));
    } else if (existingWasPromo) {
        basePrice = Math.round(existingOld);
    } else if (existingPrice > 0) {
        basePrice = Math.round(existingPrice);
    }

    if (basePrice > 0) {
        if (isPromo) {
            payload.oldPrice = basePrice;
            payload.price = Math.round(basePrice * (1 - PROMO_DISCOUNT_PERCENT / 100));
        } else {
            payload.price = basePrice;
            payload.oldPrice = 0;
        }
    }

    delete payload.basePrice;
    delete payload.isPromo;
    delete payload.discount;
    return payload;
}

class AccessoryRepository {
    async findById(id) {
        return await Accessory.findByPk(id);
    }

    async findAll(filter = {}) {
        const where = { ...filter };
        const isAdmin = where.admin === true || where.admin === 'true';
        const discountFilter = where.discount;
        delete where.admin;
        delete where.discount;

        // Nếu KHÔNG phải Admin truy vấn (Web người dùng mua hàng):
        // Tự động đóng hiển thị phụ kiện hết hàng hoặc bị ẩn (isActive = true và stock > 0)
        if (!isAdmin) {
            where.isActive = true;
            where.stock = { [Op.gt]: 0 };
        }

        if (discountFilter !== undefined) {
            const wantDiscount = discountFilter === true || discountFilter === 'true' || Number(discountFilter) > 0;
            if (wantDiscount) {
                where[Op.and] = [
                    ...(where[Op.and] || []),
                    sequelize.where(sequelize.col('old_price'), Op.gt, sequelize.col('price'))
                ];
            }
        }

        return await Accessory.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });
    }

    async create(accessoryData) {
        const payload = applyAccessoryPromoPricing(accessoryData, null);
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
        const payload = applyAccessoryPromoPricing(updateData, accessory);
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
