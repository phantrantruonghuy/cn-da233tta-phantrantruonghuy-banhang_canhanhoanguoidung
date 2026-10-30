const productRepository = require('../repositories/product.repository');
const { MESSAGES } = require('../constants');

class ProductService {
    async getAllProducts(query) {
        return await productRepository.findAll(query);
    }

    async getProductById(id) {
        const product = await productRepository.findById(id);
        if (!product) {
            throw new Error(MESSAGES.PRODUCT.NOT_FOUND);
        }
        return product;
    }

    async getHotProducts(limit = 8) {
        return await productRepository.findAll({ hot: true, limit });
    }

    async getDiscountProducts(limit = 8) {
        return await productRepository.findAll({ discount: true, limit });
    }

    async getBestSellingProducts(limit = 8) {
        return await productRepository.findAll({ bestSelling: true, limit });
    }

    async createProduct(data) {
        return await productRepository.create(data);
    }

    async updateProduct(id, data) {
        const product = await productRepository.update(id, data);
        if (!product) {
            throw new Error(MESSAGES.PRODUCT.NOT_FOUND);
        }
        return product;
    }

    async deleteProduct(id) {
        const success = await productRepository.delete(id);
        if (!success) {
            throw new Error(MESSAGES.PRODUCT.NOT_FOUND);
        }
        return true;
    }
}

module.exports = new ProductService();
