const { body } = require('express-validator');

const createOrderValidator = [
    body('customer.name').trim().notEmpty().withMessage('Họ tên khách hàng không được để trống'),
    body('customer.phone').matches(/^[0-9]{10}$/).withMessage('Số điện thoại không hợp lệ (10 chữ số)'),
    body('customer.address').trim().notEmpty().withMessage('Địa chỉ giao hàng không được để trống'),
    body('paymentMethod').optional().isIn(['cod', 'banking', 'momo', 'card', 'vnpay', 'zalopay']).withMessage('Phương thức thanh toán không hợp lệ'),
    body('items').isArray({ min: 1 }).withMessage('Đơn hàng phải chứa ít nhất 1 sản phẩm'),
    body('items.*.quantity').optional().isInt({ min: 1 }).withMessage('Số lượng sản phẩm phải là số nguyên lớn hơn 0')
];

module.exports = {
    createOrderValidator
};
