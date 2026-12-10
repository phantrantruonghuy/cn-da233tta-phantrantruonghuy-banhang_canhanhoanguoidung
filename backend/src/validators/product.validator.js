const { body } = require('express-validator');

const productValidator = [
    body('name').trim().notEmpty().withMessage('Tên sản phẩm không được để trống'),
    body('brand').trim().notEmpty().withMessage('Thương hiệu không được để trống'),
    body('price').isFloat({ gt: 0 }).withMessage('Giá sản phẩm phải lớn hơn 0'),
    body('image').trim().notEmpty().withMessage('Đường dẫn hình ảnh không được để trống')
];

const updateProductValidator = [
    body('name').optional().trim().notEmpty().withMessage('Tên sản phẩm không được để trống'),
    body('brand').optional().trim().notEmpty().withMessage('Thương hiệu không được để trống'),
    body('price').optional().isFloat({ gt: 0 }).withMessage('Giá sản phẩm phải lớn hơn 0'),
    body('image').optional().trim().notEmpty().withMessage('Đường dẫn hình ảnh không được để trống'),
    body('isActive').optional().isBoolean().withMessage('Trạng thái hiển thị không hợp lệ')
];

module.exports = {
    productValidator,
    updateProductValidator
};
