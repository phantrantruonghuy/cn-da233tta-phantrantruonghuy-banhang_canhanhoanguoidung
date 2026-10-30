const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');

const UserPreference = sequelize.define('UserPreference', {
    id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    userId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        unique: true,
        field: 'user_id'
    },
    favoriteBrands: {
        type: DataTypes.JSON,
        allowNull: true,
        field: 'favorite_brands'
    },
    minBudget: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0.00,
        field: 'min_budget'
    },
    maxBudget: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0.00,
        field: 'max_budget'
    },
    surveyData: {
        type: DataTypes.JSON,
        allowNull: true,
        field: 'survey_data'
    },
    onboardingCompleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'onboarding_completed'
    },
    themeMode: {
        type: DataTypes.ENUM('light', 'dark'),
        defaultValue: 'light',
        field: 'theme_mode'
    },
    receivePromotions: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'receive_promotions'
    }
}, {
    tableName: 'user_preferences',
    timestamps: true,
    underscored: true
});

module.exports = UserPreference;
