const { User } = require('../models');
const { Op } = require('sequelize');

class UserRepository {
    async findById(id) {
        return await User.findByPk(id);
    }

    async findByEmail(email) {
        return await User.findOne({ where: { email } });
    }

    async findByPhone(phone) {
        return await User.findOne({ where: { phone } });
    }

    async findByEmailOrPhone(identifier) {
        return await User.findOne({
            where: {
                [Op.or]: [
                    { email: identifier },
                    { phone: identifier }
                ]
            }
        });
    }

    async create(userData) {
        return await User.create(userData);
    }

    async update(id, updateData) {
        const user = await this.findById(id);
        if (!user) return null;
        return await user.update(updateData);
    }

    async delete(id) {
        const user = await this.findById(id);
        if (!user) return false;
        await user.destroy();
        return true;
    }

    async findAll(filter = {}) {
        return await User.findAll({
            where: filter,
            attributes: { exclude: ['password'] },
            order: [['createdAt', 'DESC']]
        });
    }

    async count() {
        return await User.count();
    }
}

module.exports = new UserRepository();
