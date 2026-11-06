const reviewService = require('../services/review.service');
const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS, MESSAGES } = require('../constants');

class ReviewController {
    async getPurchasedProducts(req, res, next) {
        try {
            const userId = req.user ? req.user.id : null;
            const email = req.query.email || (req.user ? req.user.email : '');
            const products = await reviewService.getPurchasedProductsForReview({ userId, email });
            return sendSuccess(res, products);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getByProduct(req, res, next) {
        try {
            const reviews = await reviewService.getProductReviews(req.params.productId);
            return sendSuccess(res, reviews);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async create(req, res, next) {
        try {
            const userId = req.user ? req.user.id : null;
            const review = await reviewService.createReview({ ...req.body, userId });
            return sendSuccess(res, review, MESSAGES.REVIEW.CREATE_SUCCESS, HTTP_STATUS.CREATED);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async getAll(req, res, next) {
        try {
            const reviews = await reviewService.getAllReviews(req.query);
            return sendSuccess(res, reviews);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async updateStatus(req, res, next) {
        try {
            const review = await reviewService.updateReviewStatus(req.params.id, req.body.status);
            return sendSuccess(res, review, MESSAGES.REVIEW.APPROVE_SUCCESS);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async delete(req, res, next) {
        try {
            await reviewService.deleteReview(req.params.id);
            return sendSuccess(res, null, MESSAGES.REVIEW.DELETE_SUCCESS);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.NOT_FOUND);
        }
    }
}

module.exports = new ReviewController();
