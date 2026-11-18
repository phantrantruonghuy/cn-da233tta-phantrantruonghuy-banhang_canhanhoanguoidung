const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const UserAddress = sequelize.define('UserAddress', {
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
    receiverName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'receiver_name'
    },
    receiverPhone: {
        type: DataTypes.STRING(20),
        allowNull: false,
        field: 'receiver_phone'
    },
    province: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    district: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: ''
    },
    ward: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    streetAddress: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'street_address'
    },
    addressType: {
        type: DataTypes.ENUM('home', 'office', 'other'),
        defaultValue: 'home',
        field: 'address_type'
    },
    isDefault: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_default'
    }
}, {
    tableName: 'user_addresses',
    timestamps: true,
    underscored: true
});

module.exports = UserAddress;
