const productService = require('../services/product.service');
const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS, MESSAGES } = require('../constants');

class ProductController {
    async getAll(req, res, next) {
        try {
            const result = await productService.getAllProducts(req.query);
            return res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Lấy danh sách sản phẩm thành công',
                total: result.total,
                page: result.page,
                totalPages: result.totalPages,
                products: result.products,
                data: result.products
            });
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getById(req, res, next) {
        try {
            const product = await productService.getProductById(req.params.id);
            return sendSuccess(res, product);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.NOT_FOUND);
        }
    }

    async getHot(req, res, next) {
        try {
            const limit = req.query.limit || 8;
            const result = await productService.getHotProducts(limit);
            return sendSuccess(res, result.products);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getDiscount(req, res, next) {
        try {
            const limit = req.query.limit || 8;
            const result = await productService.getDiscountProducts(limit);
            return sendSuccess(res, result.products);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getBestSeller(req, res, next) {
        try {
            const limit = req.query.limit || 8;
            const result = await productService.getBestSellingProducts(limit);
            return sendSuccess(res, result.products);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async create(req, res, next) {
        try {
            const product = await productService.createProduct(req.body);
            return sendSuccess(res, product, MESSAGES.PRODUCT.CREATE_SUCCESS, HTTP_STATUS.CREATED);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async update(req, res, next) {
        try {
            const product = await productService.updateProduct(req.params.id, req.body);
            return sendSuccess(res, product, MESSAGES.PRODUCT.UPDATE_SUCCESS);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async delete(req, res, next) {
        try {
            await productService.deleteProduct(req.params.id);
            return sendSuccess(res, null, MESSAGES.PRODUCT.DELETE_SUCCESS);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.NOT_FOUND);
        }
    }
}

module.exports = new ProductController();
