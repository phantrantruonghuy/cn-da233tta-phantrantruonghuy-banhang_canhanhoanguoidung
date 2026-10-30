const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const Setting = sequelize.define('Setting', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    key: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true
    },
    value: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: 'settings',
    timestamps: false
});

module.exports = Setting;
