require('dotenv').config();

module.exports = {
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: process.env.PORT || 5000,
    HOST: process.env.HOST || 'localhost',
    JWT_SECRET: process.env.JWT_SECRET || 'fallback_secret_phone_store_key',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    ADMIN_JWT_SECRET: process.env.ADMIN_JWT_SECRET || 'fallback_admin_secret_key',
    ADMIN_JWT_EXPIRES_IN: process.env.ADMIN_JWT_EXPIRES_IN || '1d',
    UPLOAD_DIR: process.env.UPLOAD_DIR || 'src/uploads',
    MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE, 10) || 5 * 1024 * 1024,
    CLIENT_URL: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : '*'
};
