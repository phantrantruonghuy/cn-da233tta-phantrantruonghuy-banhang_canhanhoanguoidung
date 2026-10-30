const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const OrderItem = sequelize.define('OrderItem', {
    id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    orderId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        field: 'order_id'
    },
    productId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: 'product_id'
    },
    productName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'product_name'
    },
    productImage: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: 'product_image'
    },
    price: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false
    },
    quantity: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 1
    },
    subtotal: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true
    }
}, {
    tableName: 'order_items',
    timestamps: true,
    updatedAt: false,
    underscored: true
});

OrderItem.prototype.toJSON = function () {
    const values = { ...this.get() };
    values.price = Number(values.price || 0);
    values.quantity = Number(values.quantity || 1);
    values.subtotal = Number(values.subtotal || (values.price * values.quantity));
    values.name = values.productName || '';
    values.image = values.productImage || '';
    return values;
};

module.exports = OrderItem;
