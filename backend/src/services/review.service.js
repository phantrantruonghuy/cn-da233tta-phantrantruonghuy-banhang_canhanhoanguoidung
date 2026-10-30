const reviewRepository = require('../repositories/review.repository');
const { MESSAGES } = require('../constants');

class ReviewService {
    async getProductReviews(productId) {
        return await reviewRepository.findByProductId(productId);
    }

    async createReview(data) {
        const { productId, name, email, rating, comment, userId } = data;
        return await reviewRepository.create({
            productId,
            userId: userId || null,
            name,
            email: email || null,
            rating,
            comment,
            status: 'pending'
        });
    }

    async getAllReviews(filter) {
        return await reviewRepository.findAll(filter);
    }

    async updateReviewStatus(id, status) {
        const review = await reviewRepository.updateStatus(id, status);
        if (!review) throw new Error('Không tìm thấy đánh giá');
        return review;
    }

    async deleteReview(id) {
        const success = await reviewRepository.delete(id);
        if (!success) throw new Error('Không tìm thấy đánh giá');
        return true;
    }
}

module.exports = new ReviewService();
