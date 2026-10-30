const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const UserWishlist = sequelize.define('UserWishlist', {
    id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    userId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        field: 'user_id'
    },
    productId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        field: 'product_id'
    }
}, {
    tableName: 'user_wishlists',
    timestamps: true,
    updatedAt: false,
    underscored: true
});

module.exports = UserWishlist;
