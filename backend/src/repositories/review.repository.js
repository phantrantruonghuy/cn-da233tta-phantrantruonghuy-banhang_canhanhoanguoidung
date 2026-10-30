const { Review, Product } = require('../models');

class ReviewRepository {
    async findById(id) {
        return await Review.findByPk(id);
    }

    async findByProductId(productId) {
        return await Review.findAll({
            where: { productId, status: 'approved' },
            order: [['createdAt', 'DESC']]
        });
    }

    async findAll(filter = {}) {
        return await Review.findAll({
            where: filter,
            include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'image'] }],
            order: [['createdAt', 'DESC']]
        });
    }

    async create(reviewData) {
        return await Review.create(reviewData);
    }

    async updateStatus(id, status) {
        const review = await this.findById(id);
        if (!review) return null;
        return await review.update({ status });
    }

    async delete(id) {
        const review = await this.findById(id);
        if (!review) return false;
        await review.destroy();
        return true;
    }

    async count() {
        return await Review.count();
    }
}

module.exports = new ReviewRepository();
