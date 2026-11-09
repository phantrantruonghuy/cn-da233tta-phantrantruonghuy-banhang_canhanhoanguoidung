const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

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
        allowNull: false
    },
    oldPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
        field: 'old_price'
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
        defaultValue: 'Chính hãng'
    },
    compatible: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: 'iPhone, Samsung, Xiaomi, OPPO'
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
            await sequelize.query("ALTER TABLE `accessories` ADD COLUMN `brand` VARCHAR(100) NULL DEFAULT 'Chính hãng'");
        }
        if (!tableInfo.compatible) {
            await sequelize.query("ALTER TABLE `accessories` ADD COLUMN `compatible` VARCHAR(255) NULL DEFAULT 'iPhone, Samsung, Xiaomi, OPPO'");
        }
        if (!tableInfo.stock) {
            await sequelize.query("ALTER TABLE `accessories` ADD COLUMN `stock` INT UNSIGNED NOT NULL DEFAULT 30");
        }
    } catch (e) {
        // Bỏ qua nếu cột đã tồn tại hoặc bảng đang khởi tạo
    }
});

module.exports = Accessory;
