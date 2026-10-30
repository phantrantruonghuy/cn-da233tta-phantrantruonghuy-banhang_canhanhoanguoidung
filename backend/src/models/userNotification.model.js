const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const UserNotification = sequelize.define('UserNotification', {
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
    title: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    type: {
        type: DataTypes.ENUM('order', 'promotion', 'system'),
        defaultValue: 'system'
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_read'
    },
    link: {
        type: DataTypes.STRING(255),
        allowNull: true
    }
}, {
    tableName: 'user_notifications',
    timestamps: true,
    updatedAt: false,
    underscored: true
});

module.exports = UserNotification;
