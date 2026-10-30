const { validationResult } = require('express-validator');
const { HTTP_STATUS } = require('../constants');
const { sendError } = require('../utils/response.util');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const extractedErrors = errors.array().map(err => ({
            field: err.path || err.param,
            message: err.msg
        }));

        return sendError(res, 'Dữ liệu không hợp lệ', HTTP_STATUS.BAD_REQUEST, extractedErrors);
    }
    next();
};

module.exports = validate;
