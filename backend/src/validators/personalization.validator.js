const { body } = require('express-validator');

const addressValidator = [
    body('receiverName')
        .notEmpty().withMessage('Họ tên người nhận không được để trống')
        .trim(),
    body('receiverPhone')
        .notEmpty().withMessage('Số điện thoại không được để trống')
        .matches(/^[0-9]{10,11}$/).withMessage('Số điện thoại không hợp lệ (10-11 chữ số)'),
    body('province')
        .notEmpty().withMessage('Tỉnh/Thành phố không được để trống')
        .trim(),
    body('district')
        .notEmpty().withMessage('Quận/Huyện không được để trống')
        .trim(),
    body('ward')
        .notEmpty().withMessage('Phường/Xã không được để trống')
        .trim(),
    body('streetAddress')
        .notEmpty().withMessage('Địa chỉ chi tiết không được để trống')
        .trim(),
    body('addressType')
        .optional()
        .isIn(['home', 'office', 'other']).withMessage('Loại địa chỉ phải là home, office hoặc other')
];

const preferenceValidator = [
    body('themeMode')
        .optional()
        .isIn(['light', 'dark']).withMessage('themeMode phải là light hoặc dark'),
    body('minBudget')
        .optional()
        .isFloat({ min: 0 }).withMessage('Ngân sách tối thiểu phải >= 0'),
    body('maxBudget')
        .optional()
        .isFloat({ min: 0 }).withMessage('Ngân sách tối đa phải >= 0')
];

module.exports = {
    addressValidator,
    preferenceValidator
};
