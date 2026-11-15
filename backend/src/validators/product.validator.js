const { body } = require('express-validator');

const productValidator = [
    body('name').trim().notEmpty().withMessage('Tên sản phẩm không được để trống'),
    body('brand').trim().notEmpty().withMessage('Thương hiệu không được để trống'),
    body('price').isNumeric().withMessage('Giá sản phẩm phải là một số hợp lệ'),
    body('image').trim().notEmpty().withMessage('Đường dẫn hình ảnh không được để trống')
];

const updateProductValidator = [
    body('name').optional().trim().notEmpty().withMessage('Tên sản phẩm không được để trống'),
    body('brand').optional().trim().notEmpty().withMessage('Thương hiệu không được để trống'),
    body('price').optional().isNumeric().withMessage('Giá sản phẩm phải là một số hợp lệ'),
    body('image').optional().trim().notEmpty().withMessage('Đường dẫn hình ảnh không được để trống'),
    body('isActive').optional().isBoolean().withMessage('Trạng thái hiển thị không hợp lệ')
];

module.exports = {
    productValidator,
    updateProductValidator
};
