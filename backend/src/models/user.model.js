const { DataTypes } = require('sequelize');
const sequelize = require('../config/db.config');
const { ROLES } = require('../constants');

const User = sequelize.define('User', {
    id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    email: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        validate: { isEmail: true }
    },
    phone: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    role: {
        type: DataTypes.ENUM(ROLES.USER, ROLES.ADMIN),
        defaultValue: ROLES.USER
    },
    avatar: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    gender: {
        type: DataTypes.ENUM('male', 'female', 'other'),
        allowNull: true
    },
    address: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    birthday: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    // [ADDED] Đánh dấu người dùng mới đã hoàn thành (hoặc bỏ qua) Form Khảo Sát lần đầu
    isSurveyCompleted: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'is_survey_completed'
    },
    // [ADDED] Đếm số lần đăng nhập: lần 1 (<= 1) là Tài khoản mới, từ lần 2 trở đi (>= 2) là Tài khoản cũ
    loginCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: 'login_count'
    }
}, {
    tableName: 'users',
    timestamps: true,
    underscored: true
});

User.afterSync(async () => {
    try {
        const tableInfo = await sequelize.getQueryInterface().describeTable('users');
        if (!tableInfo.login_count) {
            await sequelize.query('ALTER TABLE `users` ADD COLUMN `login_count` INT UNSIGNED NOT NULL DEFAULT 0');
        }
    } catch (e) {
        // Bỏ qua nếu cột đã tồn tại hoặc bảng đang khởi tạo
    }
});

module.exports = User;
