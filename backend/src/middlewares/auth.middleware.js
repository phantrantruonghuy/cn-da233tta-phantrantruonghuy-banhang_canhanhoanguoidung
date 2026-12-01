const { verifyToken } = require('../utils/token.util');
const { HTTP_STATUS, MESSAGES } = require('../constants');
const { sendError } = require('../utils/response.util');

const authenticate = (isAdmin = false) => {
    return (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return sendError(res, MESSAGES.AUTH.UNAUTHORIZED, HTTP_STATUS.UNAUTHORIZED);
            }

            const token = authHeader.split(' ')[1];
            const decoded = verifyToken(token, isAdmin);

            req.user = decoded;
            next();
        } catch (error) {
            return sendError(res, 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ', HTTP_STATUS.UNAUTHORIZED);
        }
    };
};

const optionalAuthenticateUser = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1];
            req.user = verifyToken(token, false);
        }
    } catch (error) {
        // Bỏ qua nếu token hết hạn hoặc khách vãng lai
    }
    next();
};

const authenticateAdminOrUser = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return sendError(res, MESSAGES.AUTH.UNAUTHORIZED, HTTP_STATUS.UNAUTHORIZED);
        }

        const token = authHeader.split(' ')[1];
        try {
            req.user = verifyToken(token, true);
            return next();
        } catch (e1) {
            try {
                req.user = verifyToken(token, false);
                return next();
            } catch (e2) {
                return sendError(res, `Phiên đăng nhập không hợp lệ: ${e1.message}`, HTTP_STATUS.UNAUTHORIZED);
            }
        }
    } catch (error) {
        return sendError(res, 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ', HTTP_STATUS.UNAUTHORIZED);
    }
};

const authenticateAdminStream = (req, res, next) => {
    try {
        let token = '';
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
        } else if (req.query && req.query.token) {
            token = String(req.query.token).trim();
        }

        if (!token) {
            return sendError(res, MESSAGES.AUTH.UNAUTHORIZED, HTTP_STATUS.UNAUTHORIZED);
        }

        req.user = verifyToken(token, true);
        return next();
    } catch (error) {
        return sendError(res, 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ', HTTP_STATUS.UNAUTHORIZED);
    }
};

module.exports = {
    authenticateUser: authenticate(false),
    authenticateAdmin: authenticate(true),
    authenticateAdminStream,
    authenticateAdminOrUser,
    optionalAuthenticateUser
};
