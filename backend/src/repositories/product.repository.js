const { Product } = require('../models');
const { Op } = require('sequelize');
const personalizationRepo = require('./personalization.repository');

class ProductRepository {
    async findById(id) {
        return await Product.findByPk(id);
    }

    async findAll({ search, brand, minPrice, maxPrice, ram, storage, hot, discount, bestSelling, sort, page = 1, limit = 12 }) {
        const where = {};

        if (search) {
            where.name = { [Op.like]: `%${search}%` };
        }

        if (brand) {
            where.brand = brand;
        }

        if (minPrice || maxPrice) {
            where.price = {};
            if (minPrice) where.price[Op.gte] = Number(minPrice);
            if (maxPrice) where.price[Op.lte] = Number(maxPrice);
        }

        if (ram) {
            where.ram = Number(ram);
        }

        if (storage) {
            where.storage = Number(storage);
        }

        if (hot !== undefined) {
            where.hot = hot === true || hot === 'true';
        }

        if (discount !== undefined) {
            where.discount = { [Op.gt]: 0 };
        }

        if (bestSelling !== undefined) {
            where.bestSelling = bestSelling === true || bestSelling === 'true';
        }

        let order = [['createdAt', 'DESC']];
        if (sort === 'price-asc') order = [['price', 'ASC']];
        if (sort === 'price-desc') order = [['price', 'DESC']];
        if (sort === 'name-asc') order = [['name', 'ASC']];
        if (sort === 'discount') order = [['discount', 'DESC']];

        const offset = (Number(page) - 1) * Number(limit);

        const { count, rows } = await Product.findAndCountAll({
            where,
            order,
            limit: Number(limit),
            offset: Number(offset)
        });

        // Bộ lọc Độ phổ biến: Ghi nhận lượt tìm kiếm sản phẩm (Search: 1.5 điểm)
        if (search && String(search).trim() && rows.length > 0) {
            personalizationRepo.recordSearchHits(rows.map(r => r.id)).catch(() => {});
        }

        return {
            total: count,
            products: rows,
            page: Number(page),
            totalPages: Math.ceil(count / Number(limit))
        };
    }

    async create(productData) {
        return await Product.create(productData);
    }

    async update(id, updateData) {
        const product = await this.findById(id);
        if (!product) return null;
        return await product.update(updateData);
    }

    async delete(id) {
        const product = await this.findById(id);
        if (!product) return false;
        await product.destroy();
        return true;
    }

    async count() {
        return await Product.count();
    }
}

module.exports = new ProductRepository();
