const { CartItem, Product } = require('../models');
const { Op } = require('sequelize');
const { sendError } = require('../utils/response.util');

class CartController {
    async _getFormattedCart(userId) {
        const items = await CartItem.findAll({
            where: { userId },
            include: [{ model: Product, as: 'product' }],
            order: [['updated_at', 'DESC']]
        });

        return items.map(i => {
            const prod = i.product;
            return {
                id: i.productId,
                cartItemId: i.id,
                productId: i.productId,
                name: prod ? prod.name : 'Sản phẩm',
                price: Number(prod ? prod.price : 0),
                oldPrice: Number(prod ? (prod.oldPrice || prod.price) : 0),
                image: prod ? prod.image : '',
                quantity: i.quantity,
                brand: prod ? prod.brand : '',
                ...(i.options || {})
            };
        });
    }

    getCart = async (req, res, next) => {
        try {
            if (!req.user || !req.user.id) {
                return res.json({ success: true, items: [], data: [] });
            }
            const formatted = await this._getFormattedCart(req.user.id);
            return res.json({
                success: true,
                items: formatted,
                data: formatted
            });
        } catch (error) {
            next(error);
        }
    };

    addItem = async (req, res, next) => {
        try {
            const { productId, quantity = 1, options = {} } = req.body;
            if (!productId) {
                return sendError(res, 'Vui lòng cung cấp productId', 400);
            }

            const product = await Product.findByPk(productId);
            if (!product) {
                return sendError(res, 'Sản phẩm không tồn tại', 404);
            }
            if (product.stock <= 0 || product.isActive === false) {
                return sendError(res, 'Sản phẩm này hiện tại đã hết hàng!', 400);
            }

            let item = await CartItem.findOne({
                where: { userId: req.user.id, productId }
            });

            if (item) {
                item.quantity = Number(item.quantity) + Number(quantity);
                if (options && typeof options === 'object' && Object.keys(options).length > 0) {
                    item.options = { ...(item.options || {}), ...options };
                }
                await item.save();
            } else {
                item = await CartItem.create({
                    userId: req.user.id,
                    productId,
                    quantity: Math.max(1, Number(quantity) || 1),
                    options: options || {}
                });
            }

            const allItems = await this._getFormattedCart(req.user.id);
            return res.json({
                success: true,
                message: 'Đã thêm sản phẩm vào giỏ hàng!',
                items: allItems,
                data: allItems
            });
        } catch (error) {
            next(error);
        }
    };

    updateQuantity = async (req, res, next) => {
        try {
            const targetId = req.params.id;
            const quantity = Number(req.body.quantity);

            if (quantity <= 0) {
                await CartItem.destroy({
                    where: {
                        userId: req.user.id,
                        [Op.or]: [{ id: targetId }, { productId: targetId }]
                    }
                });
            } else {
                const item = await CartItem.findOne({
                    where: {
                        userId: req.user.id,
                        [Op.or]: [{ id: targetId }, { productId: targetId }]
                    }
                });
                if (item) {
                    item.quantity = quantity;
                    await item.save();
                }
            }

            const allItems = await this._getFormattedCart(req.user.id);
            return res.json({
                success: true,
                items: allItems,
                data: allItems
            });
        } catch (error) {
            next(error);
        }
    };

    removeItem = async (req, res, next) => {
        try {
            const targetId = req.params.id;
            await CartItem.destroy({
                where: {
                    userId: req.user.id,
                    [Op.or]: [{ id: targetId }, { productId: targetId }]
                }
            });

            const allItems = await this._getFormattedCart(req.user.id);
            return res.json({
                success: true,
                message: 'Đã xóa sản phẩm khỏi giỏ hàng',
                items: allItems,
                data: allItems
            });
        } catch (error) {
            next(error);
        }
    };

    clearCart = async (req, res, next) => {
        try {
            await CartItem.destroy({
                where: { userId: req.user.id }
            });

            return res.json({
                success: true,
                message: 'Đã làm trống giỏ hàng',
                items: [],
                data: []
            });
        } catch (error) {
            next(error);
        }
    };
}

module.exports = new CartController();
