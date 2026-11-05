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
        allowNull: false
    },
    oldPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
        field: 'old_price'
    },
    discount: {
        type: DataTypes.INTEGER,
        defaultValue: 0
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
    }
}, {
    tableName: 'products',
    timestamps: true,
    underscored: true
});

module.exports = Product;
