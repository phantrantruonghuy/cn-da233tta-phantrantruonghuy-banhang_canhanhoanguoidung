const jwt = require('jsonwebtoken');
const config = require('../config/app.config');

const generateToken = (payload, isAdmin = false) => {
    const secret = isAdmin ? config.ADMIN_JWT_SECRET : config.JWT_SECRET;
    const expiresIn = isAdmin ? config.ADMIN_JWT_EXPIRES_IN : config.JWT_EXPIRES_IN;

    return jwt.sign(payload, secret, { expiresIn });
};

const verifyToken = (token, isAdmin = false) => {
    const secret = isAdmin ? config.ADMIN_JWT_SECRET : config.JWT_SECRET;
    return jwt.verify(token, secret);
};

module.exports = {
    generateToken,
    verifyToken
};
