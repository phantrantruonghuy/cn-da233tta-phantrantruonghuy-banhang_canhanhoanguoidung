const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const UserBrowsingHistory = sequelize.define('UserBrowsingHistory', {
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
    },
    viewCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 1,
        field: 'view_count'
    },
    dwellSeconds: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 0,
        field: 'dwell_seconds'
    },
    lastViewedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        field: 'last_viewed_at'
    }
}, {
    tableName: 'user_browsing_history',
    timestamps: false
});

module.exports = UserBrowsingHistory;
