const { HTTP_STATUS } = require('../constants');

/**
 * Standard Success Response Formatter
 */
const sendSuccess = (res, data = null, message = 'Thành công', statusCode = HTTP_STATUS.OK) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data
    });
};

/**
 * Standard Error Response Formatter
 */
const sendError = (res, message = 'Lỗi xử lý', statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, errors = null) => {
    const response = {
        success: false,
        message
    };

    if (errors) {
        response.errors = errors;
    }

    return res.status(statusCode).json(response);
};

module.exports = {
    sendSuccess,
    sendError
};
