const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const Product = sequelize.define('Product', {
    id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    brand: {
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
        type: DataTypes.INTEGER,
        defaultValue: 0,
        get() {
            const rawValue = this.getDataValue('discount');
            const num = rawValue === null || rawValue === undefined ? 0 : Number(rawValue);
            return Number.isFinite(num) && num > 0 ? num : 0;
        }
    },
    image: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    category: {
        type: DataTypes.STRING(50),
        defaultValue: 'phone'
    },
    ram: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    storage: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    rating: {
        type: DataTypes.FLOAT,
        defaultValue: 5
    },
    hot: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    bestSelling: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'best_selling'
    },
    viewCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 0,
        field: 'view_count'
    },
    specs: {
        type: DataTypes.JSON,
        allowNull: true,
        get() {
            const rawValue = this.getDataValue('specs');
            if (!rawValue) return null;
            if (typeof rawValue === 'string') {
                try {
                    return JSON.parse(rawValue);
                } catch (e) {
                    return {};
                }
            }
            return rawValue;
        }
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active'
    },
    stock: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 20
    },
    totalStock: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 30,
        field: 'total_stock'
    }
}, {
    tableName: 'products',
    timestamps: true,
    underscored: true
});

Product.afterSync(async () => {
    try {
        const tableInfo = await sequelize.getQueryInterface().describeTable('products');
        if (!tableInfo.stock) {
            await sequelize.query('ALTER TABLE `products` ADD COLUMN `stock` INT UNSIGNED NOT NULL DEFAULT 20');
        }
        if (!tableInfo.total_stock) {
            await sequelize.query('ALTER TABLE `products` ADD COLUMN `total_stock` INT UNSIGNED NOT NULL DEFAULT 30');
            // Khởi tạo mặc định tồn kho 20/30 cho toàn bộ sản phẩm hiện có khi nâng cấp bảng lần đầu
            await sequelize.query('UPDATE `products` SET `stock` = 20, `total_stock` = 30');
        }
    } catch (e) {
        // Bỏ qua nếu cột đã tồn tại hoặc bảng đang khởi tạo
    }
});

module.exports = Product;
