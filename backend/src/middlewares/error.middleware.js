const { HTTP_STATUS } = require('../constants');
const { sendError } = require('../utils/response.util');

const notFoundHandler = (req, res, next) => {
    return sendError(res, `Không tìm thấy tài nguyên: ${req.originalUrl}`, HTTP_STATUS.NOT_FOUND);
};

const errorHandler = (err, req, res, next) => {
    console.error(`[Error Handler] ${err.stack || err.message}`);

    const statusCode = err.status || err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
    const message = err.message || 'Lỗi máy chủ nội bộ';

    return sendError(res, message, statusCode, process.env.NODE_ENV === 'development' ? err.stack : null);
};

module.exports = {
    notFoundHandler,
    errorHandler
};
