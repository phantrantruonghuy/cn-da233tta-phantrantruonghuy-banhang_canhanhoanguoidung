const { HTTP_STATUS, MESSAGES, ROLES } = require('../constants');
const { sendError } = require('../utils/response.util');

const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return sendError(res, MESSAGES.AUTH.FORBIDDEN, HTTP_STATUS.FORBIDDEN);
        }
        next();
    };
};

module.exports = {
    requireRole,
    requireAdmin: requireRole(ROLES.ADMIN)
};
