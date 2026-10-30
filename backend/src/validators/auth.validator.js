const { body } = require('express-validator');

const registerValidator = [
    body('name').trim().notEmpty().withMessage('Họ và tên không được để trống'),
    body('email').isEmail().withMessage('Email không hợp lệ'),
    body('phone').matches(/^[0-9]{10}$/).withMessage('Số điện thoại phải có đúng 10 chữ số'),
    body('password').isLength({ min: 6 }).withMessage('Mật khẩu phải có ít nhất 6 ký tự')
];

const loginValidator = [
    body('username').trim().notEmpty().withMessage('Tên đăng nhập không được để trống'),
    body('password').notEmpty().withMessage('Mật khẩu không được để trống')
];

module.exports = {
    registerValidator,
    loginValidator
};
