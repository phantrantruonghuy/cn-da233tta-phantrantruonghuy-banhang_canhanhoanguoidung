require('dotenv').config();

const rawClientUrls = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map(u => u.trim().replace(/\/+$/, '')).filter(Boolean)
    : [];
const publicWebsiteUrl = String(process.env.PUBLIC_WEBSITE_URL || '').trim().replace(/\/+$/, '');
if (publicWebsiteUrl && !rawClientUrls.includes(publicWebsiteUrl)) {
    rawClientUrls.push(publicWebsiteUrl);
}

module.exports = {
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: process.env.PORT || 5000,
    HOST: process.env.HOST || 'localhost',
    PUBLIC_WEBSITE_URL: publicWebsiteUrl || `http://${process.env.HOST || 'localhost'}:${process.env.PORT || 5000}`,
    JWT_SECRET: process.env.JWT_SECRET || 'fallback_secret_phone_store_key',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    ADMIN_JWT_SECRET: process.env.ADMIN_JWT_SECRET || 'fallback_admin_secret_key',
    ADMIN_JWT_EXPIRES_IN: process.env.ADMIN_JWT_EXPIRES_IN || '1d',
    UPLOAD_DIR: process.env.UPLOAD_DIR || 'src/uploads',
    MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE, 10) || 5 * 1024 * 1024,
    CLIENT_URL: rawClientUrls.length > 0 ? rawClientUrls : '*',
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
    GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback',
    ADMIN_GOOGLE_EMAILS: process.env.ADMIN_GOOGLE_EMAILS || 'truonghuyy2005@gmail.com',
    PAYMENT_WEBHOOK_SECRET: process.env.PAYMENT_WEBHOOK_SECRET || '',
    ALLOW_DEMO_QR_CONFIRM: process.env.ALLOW_DEMO_QR_CONFIRM !== undefined
        ? String(process.env.ALLOW_DEMO_QR_CONFIRM).toLowerCase() === 'true'
        : (process.env.NODE_ENV || 'development') !== 'production',
    isDemoQrConfirmAllowed() {
        if (process.env.ALLOW_DEMO_QR_CONFIRM !== undefined && String(process.env.ALLOW_DEMO_QR_CONFIRM).trim() !== '') {
            return String(process.env.ALLOW_DEMO_QR_CONFIRM).trim().toLowerCase() === 'true';
        }
        return (process.env.NODE_ENV || 'development') !== 'production';
    },
    getPaymentWebhookSecret() {
        return String(process.env.PAYMENT_WEBHOOK_SECRET || '').trim();
    }
};
