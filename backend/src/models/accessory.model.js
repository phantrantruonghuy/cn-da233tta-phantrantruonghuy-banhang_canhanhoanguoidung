const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');
const { inferAccessoryBrand, inferAccessoryCompatibility } = require('../utils/accessory-compatibility.util');

const Accessory = sequelize.define('Accessory', {
    id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    type: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    price: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        get() {
            const rawValue = this.getDataValue('price');
            return rawValue === null || rawValue === undefined ? 0 : Number(rawValue);
        }
    },
    oldPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
        field: 'old_price',
        get() {
            const rawValue = this.getDataValue('oldPrice');
            const num = rawValue === null || rawValue === undefined ? 0 : Number(rawValue);
            return Number.isFinite(num) && num > 0 ? num : 0;
        }
    },
    discount: {
        type: DataTypes.VIRTUAL,
        get() {
            const price = Number(this.getDataValue('price') || 0);
            const oldPrice = Number(this.getDataValue('oldPrice') || 0);
            return oldPrice > price && price > 0
                ? Math.round(((oldPrice - price) / oldPrice) * 100)
                : 0;
        }
    },
    image: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    rating: {
        type: DataTypes.FLOAT,
        defaultValue: 5
    },
    brand: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: ''
    },
    compatible: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: ''
    },
    stock: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 30
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active'
    }
}, {
    tableName: 'accessories',
    timestamps: true,
    underscored: true
});

Accessory.afterSync(async () => {
    try {
        const tableInfo = await sequelize.getQueryInterface().describeTable('accessories');
        if (!tableInfo.brand) {
            await sequelize.query("ALTER TABLE `accessories` ADD COLUMN `brand` VARCHAR(100) NULL DEFAULT ''");
        }
        if (!tableInfo.compatible) {
            await sequelize.query("ALTER TABLE `accessories` ADD COLUMN `compatible` VARCHAR(255) NULL DEFAULT ''");
        }
        if (!tableInfo.stock) {
            await sequelize.query("ALTER TABLE `accessories` ADD COLUMN `stock` INT UNSIGNED NOT NULL DEFAULT 30");
        }

        // Chuẩn hóa lại các phụ kiện cũ đang mang giá trị mặc định sai ("Chính hãng" / "iPhone, Samsung, Xiaomi, OPPO")
        const legacyRows = await Accessory.findAll();
        for (const row of legacyRows) {
            const currentBrand = String(row.brand || '').trim();
            const currentCompatible = String(row.compatible || '').trim();
            const updates = {};

            if (!currentBrand || currentBrand.toLowerCase() === 'chính hãng') {
                const inferredBrand = inferAccessoryBrand(row.name, currentBrand);
                if (inferredBrand && inferredBrand !== currentBrand) {
                    updates.brand = inferredBrand;
                }
            }

            if (!currentCompatible || currentCompatible === 'iPhone, Samsung, Xiaomi, OPPO') {
                const inferredCompatible = inferAccessoryCompatibility(row.name, row.type, updates.brand || currentBrand);
                if (inferredCompatible && inferredCompatible !== currentCompatible) {
                    updates.compatible = inferredCompatible;
                }
            }

            if (Object.keys(updates).length > 0) {
                await row.update(updates);
            }
        }
    } catch (e) {
        // Bỏ qua nếu cột đã tồn tại hoặc bảng đang khởi tạo
    }
});

module.exports = Accessory;
