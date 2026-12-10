/**
 * Backend API Configuration
 * Cấu hình kết nối tới Server Backend Node.js / Express REST API
 * Toàn bộ dữ liệu được quản lý tập trung trên Database (MongoDB / MySQL)
 */
const RESOLVED_API_BASE_URL = (
    typeof window !== 'undefined' &&
    window.location &&
    /^https?:$/i.test(window.location.protocol) &&
    !['5500', '5501', '3000', '8080'].includes(String(window.location.port || ''))
)
    ? `${window.location.origin}/api`
    : 'http://localhost:5000/api';

const API_CONFIG = {
    // Địa chỉ gốc của Node.js REST API Server (tự nhận diện khi chạy qua domain/tunnel HTTPS)
    BASE_URL: RESOLVED_API_BASE_URL,

    // Thời gian chờ tối đa cho request (ms)
    TIMEOUT: 15000,

    // Storage Keys cho JWT Token và Session
    TOKEN_KEY: 'auth_token',
    USER_KEY: 'auth_user',
    ADMIN_TOKEN_KEY: 'admin_token',
    ADMIN_USER_KEY: 'admin_user',

    // Danh sách các RESTful Endpoints chuẩn Node.js Express
    ENDPOINTS: {
        // Authentication & User
        AUTH_LOGIN: '/auth/login',
        AUTH_REGISTER: '/auth/register',
        AUTH_PROFILE: '/auth/profile',
        AUTH_UPDATE_PROFILE: '/auth/profile',
        AUTH_CHANGE_PASSWORD: '/auth/change-password',
        ADMIN_LOGIN: '/auth/admin-login',
        ADMIN_GOOGLE_LOGIN: '/auth/admin-google-login',

        // Products
        PRODUCTS: '/products',
        PRODUCT_DETAIL: (id) => `/products/${id}`,
        PRODUCTS_HOT: '/products/hot',
        PRODUCTS_DISCOUNT: '/products/discount',
        PRODUCTS_BEST_SELLER: '/products/best-seller',

        // Accessories
        ACCESSORIES: '/accessories',
        ACCESSORY_DETAIL: (id) => `/accessories/${id}`,

        // Cart
        CART: '/cart',
        CART_ADD: '/cart/add',
        CART_UPDATE: (id) => `/cart/item/${id}`,
        CART_REMOVE: (id) => `/cart/item/${id}`,
        CART_CLEAR: '/cart/clear',

        // Orders & Tracking
        ORDERS: '/orders',
        ORDER_DETAIL: (id) => `/orders/${id}`,
        ORDER_TRACK: '/orders/track',
        MY_ORDERS: '/orders/my-orders',
        ORDER_PAYMENT_STATUS: (id) => `/orders/${id}/payment-status`,
        ORDER_CONFIRM_PAYMENT: (id) => `/orders/${id}/confirm-payment`,
        ORDER_CANCEL: (id) => `/orders/${id}/cancel`,

        // Admin Management
        ADMIN_STATS: '/admin/stats',
        ADMIN_REVENUE: '/admin/revenue',
        ADMIN_ORDERS: '/admin/orders',
        ADMIN_ORDER_STATUS: (id) => `/admin/orders/${id}/status`,
        ADMIN_ORDER_CONFIRM_PAYMENT: (id) => `/admin/orders/${id}/confirm-payment`,
        ADMIN_ORDER_REFUND_CANCEL: (id) => `/admin/orders/${id}/refund-cancel`,
        ADMIN_NOTIFICATIONS_STREAM: '/admin/notifications/stream',
        ADMIN_CUSTOMERS: '/admin/customers',

        // Reviews
        REVIEWS: '/reviews',
        PRODUCT_REVIEWS: (productId) => `/reviews/product/${productId}`,
        REVIEW_STATUS: (id) => `/reviews/${id}/status`,

        // Settings & Contact
        SETTINGS: '/settings',
        ADMIN_SETTINGS: '/admin/settings',
        CONTACT: '/contact'
    }
};

if (typeof window !== 'undefined') {
    window.API_CONFIG = API_CONFIG;
}
