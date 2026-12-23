/**
 * Node.js REST API Services Bundle (Clean Architecture - No Mock Data)
 * Bộ thư viện giao tiếp trực tiếp với Backend Node.js / Express REST API
 * Toàn bộ dữ liệu được quản lý và lưu trữ trên cơ sở dữ liệu thật (MongoDB / MySQL)
 * 
 * Thành phần tích hợp:
 * - API_CONFIG: Cấu hình địa chỉ server (http://localhost:5000/api) và endpoints
 * - HttpClient: Client HTTP Fetch có gắn Bearer Token và quản lý timeout
 * - AuthService: Xác thực người dùng và Quản trị viên qua JWT
 * - ProductService: Truy vấn danh mục, tìm kiếm, chi tiết sản phẩm & phụ kiện
 * - CartService: Quản lý giỏ hàng và đồng bộ số lượng
 * - OrderService: Đặt hàng, tra cứu hóa đơn và quản lý đơn hàng
 * - CustomerService: Quản lý khách hàng
 * - ReviewService: Quản lý đánh giá và kiểm duyệt
 * - SettingService: Cấu hình website và liên hệ
 * - AdminService: Báo cáo thống kê doanh thu và hoạt động hệ thống
 */

// ==================== 1. API CONFIGURATION ====================
const RESOLVED_API_BASE_URL = (
    typeof window !== 'undefined' &&
    window.location &&
    /^https?:$/i.test(window.location.protocol) &&
    !['5500', '5501', '3000', '8080'].includes(String(window.location.port || ''))
)
    ? `${window.location.origin}/api`
    : 'http://localhost:5000/api';

const API_CONFIG = {
    BASE_URL: RESOLVED_API_BASE_URL,
    TIMEOUT: 15000,
    TOKEN_KEY: 'auth_token',
    USER_KEY: 'auth_user',
    ADMIN_TOKEN_KEY: 'admin_token',
    ADMIN_USER_KEY: 'admin_user',
    ENDPOINTS: {
        AUTH_LOGIN: '/auth/login',
        AUTH_GOOGLE_LOGIN: '/auth/google-login',
        AUTH_REGISTER: '/auth/register',
        AUTH_PROFILE: '/auth/profile',
        AUTH_UPDATE_PROFILE: '/auth/profile',
        AUTH_CHANGE_PASSWORD: '/auth/change-password',
        ADMIN_LOGIN: '/auth/admin-login',
        ADMIN_GOOGLE_LOGIN: '/auth/admin-google-login',
        ADMIN_GOOGLE_CONFIG: '/auth/admin-google-config',

        PRODUCTS: '/products',
        PRODUCT_DETAIL: (id) => `/products/${id}`,
        PRODUCTS_HOT: '/products/hot',
        PRODUCTS_DISCOUNT: '/products/discount',
        PRODUCTS_BEST_SELLER: '/products/best-seller',

        ACCESSORIES: '/accessories',
        ACCESSORY_DETAIL: (id) => `/accessories/${id}`,

        CART: '/cart',
        CART_ADD: '/cart/add',
        CART_UPDATE: (id) => `/cart/item/${id}`,
        CART_REMOVE: (id) => `/cart/item/${id}`,
        CART_CLEAR: '/cart/clear',

        ORDERS: '/orders',
        ORDER_DETAIL: (id) => `/orders/${id}`,
        ORDER_TRACK: '/orders/track',
        MY_ORDERS: '/orders/my-orders',
        ORDER_PAYMENT_STATUS: (id) => `/orders/${id}/payment-status`,
        ORDER_CONFIRM_PAYMENT: (id) => `/orders/${id}/confirm-payment`,
        ORDER_CANCEL: (id) => `/orders/${id}/cancel`,

        ADMIN_STATS: '/admin/stats',
        ADMIN_REVENUE: '/admin/revenue',
        ADMIN_ORDERS: '/admin/orders',
        ADMIN_ORDER_STATUS: (id) => `/admin/orders/${id}/status`,
        ADMIN_ORDER_CONFIRM_PAYMENT: (id) => `/admin/orders/${id}/confirm-payment`,
        ADMIN_ORDER_REFUND_CANCEL: (id) => `/admin/orders/${id}/refund-cancel`,
        ADMIN_NOTIFICATIONS_STREAM: '/admin/notifications/stream',
        ADMIN_CUSTOMERS: '/admin/customers',

        REVIEWS: '/reviews',
        PRODUCT_REVIEWS: (productId) => `/reviews/product/${productId}`,
        REVIEW_STATUS: (id) => `/reviews/${id}/status`,

        SETTINGS: '/settings',
        ADMIN_SETTINGS: '/admin/settings',
        CONTACT: '/contact'
    }
};

// ==================== 2. HTTP CLIENT ====================
class HttpClient {
    constructor(config = API_CONFIG) {
        this.baseURL = config.BASE_URL;
        this.timeout = config.TIMEOUT;
        this.tokenKey = config.TOKEN_KEY;
        this.adminTokenKey = config.ADMIN_TOKEN_KEY;
    }

    getToken() {
        const isAdmin = typeof window !== 'undefined' && 
            (window.location.pathname.includes('/admin/') || window.location.pathname.includes('\\admin\\'));
        if (isAdmin) {
            return sessionStorage.getItem(this.adminTokenKey) || localStorage.getItem(this.adminTokenKey);
        }
        return localStorage.getItem(this.tokenKey) || sessionStorage.getItem(this.tokenKey);
    }

    getHeaders(customHeaders = {}, isFormData = false) {
        const headers = {
            'Accept': 'application/json',
            ...customHeaders
        };
        if (!isFormData && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        return headers;
    }

    async request(endpoint, options = {}) {
        const url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${endpoint}`;
        const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

        const config = {
            method: options.method || 'GET',
            headers: this.getHeaders(options.headers, isFormData),
            ...options
        };

        if (options.body && typeof options.body === 'object' && !isFormData) {
            config.body = JSON.stringify(options.body);
        } else if (isFormData) {
            config.body = options.body;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        config.signal = controller.signal;

        try {
            const response = await fetch(url, config);
            clearTimeout(timeoutId);

            let data;
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                data = { message: await response.text() };
            }

            if (!response.ok) {
                const error = new Error(data.message || `Lỗi máy chủ (${response.status})`);
                error.status = response.status;
                error.data = data;
                throw error;
            }

            return data;
        } catch (error) {
            clearTimeout(timeoutId);
            if (error.name === 'AbortError') {
                const timeoutErr = new Error('Yêu cầu tới Server bị quá thời gian chờ (Timeout). Vui lòng thử lại!');
                timeoutErr.status = 408;
                throw timeoutErr;
            }
            throw error;
        }
    }

    get(endpoint, params = {}) {
        let queryString = '';
        if (params && Object.keys(params).length > 0) {
            const searchParams = new URLSearchParams();
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    searchParams.append(key, val);
                }
            });
            const qs = searchParams.toString();
            if (qs) {
                queryString = (endpoint.includes('?') ? '&' : '?') + qs;
            }
        }
        return this.request(`${endpoint}${queryString}`, { method: 'GET' });
    }

    post(endpoint, body = {}) {
        return this.request(endpoint, { method: 'POST', body });
    }

    put(endpoint, body = {}) {
        return this.request(endpoint, { method: 'PUT', body });
    }

    patch(endpoint, body = {}) {
        return this.request(endpoint, { method: 'PATCH', body });
    }

    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    upload(endpoint, formData) {
        return this.request(endpoint, { method: 'POST', body: formData });
    }
}

const httpClient = new HttpClient();

// ==================== 3. AUTH SERVICE ====================
const AuthService = {
    async login(username, password, remember = false) {
        const res = await httpClient.post(API_CONFIG.ENDPOINTS.AUTH_LOGIN, { username, password });
        const token = res.token || (res.data && res.data.token);
        const user = res.user || (res.data && res.data.user) || {};
        if (token) {
            localStorage.removeItem(API_CONFIG.TOKEN_KEY);
            localStorage.removeItem(API_CONFIG.USER_KEY);
            sessionStorage.removeItem(API_CONFIG.TOKEN_KEY);
            sessionStorage.removeItem(API_CONFIG.USER_KEY);
            sessionStorage.removeItem('tgdd_onboarding_skipped_session');

            const storage = remember ? localStorage : sessionStorage;
            storage.setItem(API_CONFIG.TOKEN_KEY, token);
            storage.setItem(API_CONFIG.USER_KEY, JSON.stringify(user));
        }
        return res;
    },

    async register(userData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.AUTH_REGISTER, userData);
    },

    async googleLogin(googlePayload) {
        const res = await httpClient.post(API_CONFIG.ENDPOINTS.AUTH_GOOGLE_LOGIN || '/auth/google-login', googlePayload);
        const token = res.token || (res.data && res.data.token);
        const user = res.user || (res.data && res.data.user) || {};
        if (token) {
            localStorage.removeItem(API_CONFIG.TOKEN_KEY);
            localStorage.removeItem(API_CONFIG.USER_KEY);
            sessionStorage.removeItem(API_CONFIG.TOKEN_KEY);
            sessionStorage.removeItem(API_CONFIG.USER_KEY);
            sessionStorage.removeItem('tgdd_onboarding_skipped_session');

            localStorage.setItem(API_CONFIG.TOKEN_KEY, token);
            localStorage.setItem(API_CONFIG.USER_KEY, JSON.stringify(user));
        }
        return res;
    },

    async adminLogin(username, password) {
        const res = await httpClient.post(API_CONFIG.ENDPOINTS.ADMIN_LOGIN, { username, password });
        const token = res.token || (res.data && res.data.token);
        const admin = res.admin || (res.data && res.data.admin) || { username };
        if (token) {
            sessionStorage.setItem(API_CONFIG.ADMIN_TOKEN_KEY, token);
            sessionStorage.setItem(API_CONFIG.ADMIN_USER_KEY, JSON.stringify(admin));
        }
        return res;
    },

    async adminGoogleLogin(googlePayload) {
        const res = await httpClient.post(API_CONFIG.ENDPOINTS.ADMIN_GOOGLE_LOGIN, googlePayload);
        const token = res.token || (res.data && res.data.token);
        const admin = res.admin || (res.data && res.data.admin) || {};
        if (token) {
            sessionStorage.setItem(API_CONFIG.ADMIN_TOKEN_KEY, token);
            sessionStorage.setItem(API_CONFIG.ADMIN_USER_KEY, JSON.stringify(admin));
        }
        return res;
    },

    async getAdminGoogleConfig() {
        const res = await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_GOOGLE_CONFIG);
        return res.data || res;
    },

    async saveAdminGoogleConfig(configData) {
        const res = await httpClient.post(API_CONFIG.ENDPOINTS.ADMIN_GOOGLE_CONFIG, configData);
        return res.data || res;
    },

    async getProfile() {
        return await httpClient.get(API_CONFIG.ENDPOINTS.AUTH_PROFILE);
    },

    async updateProfile(data) {
        const res = await httpClient.put(API_CONFIG.ENDPOINTS.AUTH_UPDATE_PROFILE, data);
        if (res && res.user) {
            const storage = localStorage.getItem(API_CONFIG.USER_KEY) ? localStorage : sessionStorage;
            storage.setItem(API_CONFIG.USER_KEY, JSON.stringify(res.user));
        }
        return res;
    },

    async changePassword(oldPassword, newPassword) {
        return await httpClient.put(API_CONFIG.ENDPOINTS.AUTH_CHANGE_PASSWORD, { oldPassword, newPassword });
    },

    logout() {
        localStorage.removeItem(API_CONFIG.TOKEN_KEY);
        localStorage.removeItem(API_CONFIG.USER_KEY);
        sessionStorage.removeItem(API_CONFIG.TOKEN_KEY);
        sessionStorage.removeItem(API_CONFIG.USER_KEY);
        sessionStorage.removeItem('tgdd_onboarding_skipped_session');
    },

    adminLogout() {
        sessionStorage.removeItem(API_CONFIG.ADMIN_TOKEN_KEY);
        sessionStorage.removeItem(API_CONFIG.ADMIN_USER_KEY);
        localStorage.removeItem(API_CONFIG.ADMIN_TOKEN_KEY);
        localStorage.removeItem(API_CONFIG.ADMIN_USER_KEY);
    },

    getCurrentUser() {
        const userStr = localStorage.getItem(API_CONFIG.USER_KEY) || sessionStorage.getItem(API_CONFIG.USER_KEY);
        try {
            return userStr ? JSON.parse(userStr) : null;
        } catch (e) {
            return null;
        }
    },

    getAdminUser() {
        const adminStr = sessionStorage.getItem(API_CONFIG.ADMIN_USER_KEY) || localStorage.getItem(API_CONFIG.ADMIN_USER_KEY);
        try {
            return adminStr ? JSON.parse(adminStr) : null;
        } catch (e) {
            return null;
        }
    },

    isAuthenticated() {
        return !!(localStorage.getItem(API_CONFIG.TOKEN_KEY) || sessionStorage.getItem(API_CONFIG.TOKEN_KEY));
    },

    isAdminAuthenticated() {
        return !!(sessionStorage.getItem(API_CONFIG.ADMIN_TOKEN_KEY) || localStorage.getItem(API_CONFIG.ADMIN_TOKEN_KEY));
    }
};

// ==================== 4. PRODUCT & ACCESSORY SERVICE ====================
const ProductService = {
    async getAll(filters = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCTS, filters);
    },

    async getById(id) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCT_DETAIL(id));
    },

    async getHotProducts(limit = 8) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCTS, { hot: true, limit });
    },

    async getDiscountProducts(limit = 8) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCTS, { discount: true, limit });
    },

    async getBestSellingProducts(limit = 8) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCTS, { bestSelling: true, limit });
    },

    async create(productData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.PRODUCTS, productData);
    },

    async update(id, productData) {
        return await httpClient.put(API_CONFIG.ENDPOINTS.PRODUCT_DETAIL(id), productData);
    },

    async delete(id) {
        return await httpClient.delete(API_CONFIG.ENDPOINTS.PRODUCT_DETAIL(id));
    },

    async getAllAccessories(filters = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ACCESSORIES, filters);
    },

    async getAccessoryById(id) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ACCESSORY_DETAIL(id));
    },

    async createAccessory(accessoryData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.ACCESSORIES, accessoryData);
    },

    async updateAccessory(id, accessoryData) {
        return await httpClient.put(API_CONFIG.ENDPOINTS.ACCESSORY_DETAIL(id), accessoryData);
    },

    async deleteAccessory(id) {
        return await httpClient.delete(API_CONFIG.ENDPOINTS.ACCESSORY_DETAIL(id));
    }
};

// ==================== 5. CART SERVICE ====================
const CartService = {
    STORAGE_KEY: 'tgdd_cart_items',

    _getStorageKey() {
        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            const user = AuthService.getCurrentUser();
            const uid = user && (user.id || user._id || user.username);
            return uid ? `${this.STORAGE_KEY}_${uid}` : this.STORAGE_KEY;
        }
        return null;
    },

    async getCart() {
        if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
            return [];
        }
        let serverItems = [];
        try {
            const res = await httpClient.get(API_CONFIG.ENDPOINTS.CART);
            if (res && res.items) serverItems = res.items;
            else if (res && Array.isArray(res.data)) serverItems = res.data;
        } catch (err) {
            console.warn('[CartService] Lỗi kết nối /api/cart, sử dụng bộ nhớ tạm:', err.message);
        }

        // Lấy các phụ kiện hoặc sản phẩm lưu tạm trong LocalStorage
        const localItems = this._getLocalCart();
        if (!Array.isArray(localItems) || localItems.length === 0) {
            return serverItems;
        }

        // Giữ lại phụ kiện (acc_*) hoặc các item chưa có trong serverItems
        const additionalItems = localItems.filter(loc => 
            String(loc.id).startsWith('acc_') || !serverItems.some(srv => String(srv.id) === String(loc.id))
        );

        return [...serverItems, ...additionalItems];
    },

    async addItem(product, quantity = 1, options = {}) {
        if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
            return { success: false, requireLogin: true, message: 'Vui lòng đăng nhập mới được thêm vào giỏ hàng!' };
        }
        if (!product || !product.id) return { success: false, message: 'Sản phẩm không hợp lệ' };

        const isAccessory = String(product.id).startsWith('acc_');

        // Ghi nhận điểm Độ phổ biến khi thêm vào giỏ hàng (Cart: +3.0 điểm) nếu là điện thoại
        if (!isAccessory) {
            httpClient.post(`/personalization/cart-signal/${product.id}`, { quantity }).catch(() => {});
        }

        // Nếu là điện thoại, lưu vào Database Backend qua /api/cart/add
        if (!isAccessory && typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                const res = await httpClient.post(API_CONFIG.ENDPOINTS.CART_ADD, {
                    productId: product.id,
                    quantity: quantity,
                    options: options
                });
                await this.syncCartCount();
                return res;
            } catch (err) {
                if (err && err.status && err.status >= 400 && err.status < 500) {
                    throw err;
                }
                console.warn('[CartService] Lỗi /api/cart/add, lưu vào bộ nhớ tạm:', err.message);
            }
        }

        // Nếu là phụ kiện (hoặc server lỗi), lưu vào LocalStorage
        const items = this._getLocalCart();
        const existingIndex = items.findIndex(item => String(item.id) === String(product.id));
        const currentQty = existingIndex > -1 ? Number(items[existingIndex].quantity || 0) : 0;
        const addQty = Math.max(1, Math.floor(Number(quantity) || 1));
        const nextQty = currentQty + addQty;

        if (product.stock !== undefined && nextQty > Number(product.stock)) {
            throw new Error(`Sản phẩm "${product.name}" chỉ còn ${product.stock} sản phẩm trong kho${currentQty > 0 ? ` (trong giỏ đã có ${currentQty})` : ''}!`);
        }

        const itemPrice = Number(product.price || 0);
        const itemOldPrice = Number(product.oldPrice) > itemPrice && itemPrice > 0 ? Number(product.oldPrice) : 0;

        if (existingIndex > -1) {
            items[existingIndex].quantity = nextQty;
            items[existingIndex].price = itemPrice;
            items[existingIndex].oldPrice = itemOldPrice;
            if (product.stock !== undefined) {
                items[existingIndex].stock = Number(product.stock);
            }
        } else {
            items.push({
                id: product.id,
                name: product.name,
                price: itemPrice,
                oldPrice: itemOldPrice,
                image: product.image,
                quantity: addQty,
                ...(product.stock !== undefined ? { stock: Number(product.stock) } : {}),
                ...options
            });
        }

        this._saveLocalCart(items);
        await this.syncCartCount();
        return { success: true, message: 'Đã thêm sản phẩm vào giỏ hàng!', items: await this.getCart() };
    },

    async updateQuantity(itemId, quantity) {
        if (quantity <= 0) {
            return await this.removeItem(itemId);
        }

        const isAccessory = String(itemId).startsWith('acc_');

        if (!isAccessory && typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                await httpClient.put(API_CONFIG.ENDPOINTS.CART_UPDATE(itemId), { quantity });
            } catch (err) {
                if (err && err.status && err.status >= 400 && err.status < 500) {
                    throw err;
                }
                console.warn('[CartService] Lỗi update /api/cart:', err.message);
            }
        }

        const items = this._getLocalCart();
        const item = items.find(i => String(i.id) === String(itemId));
        if (item) {
            if (item.stock !== undefined && quantity > Number(item.stock)) {
                throw new Error(`Số lượng vượt quá tồn kho! Sản phẩm "${item.name}" chỉ còn ${item.stock} sản phẩm.`);
            }
            item.quantity = quantity;
            this._saveLocalCart(items);
        }
        await this.syncCartCount();
        return { success: true, items: await this.getCart() };
    },

    async removeItem(itemId) {
        const isAccessory = String(itemId).startsWith('acc_');

        if (!isAccessory && typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                await httpClient.delete(API_CONFIG.ENDPOINTS.CART_REMOVE(itemId));
            } catch (err) {
                console.warn('[CartService] Lỗi delete /api/cart:', err.message);
            }
        }

        let items = this._getLocalCart();
        items = items.filter(i => String(i.id) !== String(itemId));
        this._saveLocalCart(items);
        await this.syncCartCount();
        return { success: true, items: await this.getCart() };
    },

    async clearCart() {
        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                await httpClient.post(API_CONFIG.ENDPOINTS.CART_CLEAR);
            } catch (err) {
                console.warn('[CartService] Lỗi clear /api/cart:', err.message);
            }
        }
        const key = this._getStorageKey();
        if (key) {
            localStorage.removeItem(key);
            sessionStorage.removeItem(key);
        }
        localStorage.removeItem(this.STORAGE_KEY);
        sessionStorage.removeItem(this.STORAGE_KEY);
        sessionStorage.removeItem('tgdd_cart_discount');
        await this.syncCartCount();
        return { success: true };
    },

    async syncCartCount() {
        if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
            document.querySelectorAll('#cartCount').forEach(badge => {
                badge.textContent = 0;
            });
            return 0;
        }
        const items = await this.getCart();
        const totalCount = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
        document.querySelectorAll('#cartCount').forEach(badge => {
            badge.textContent = totalCount;
        });
        return totalCount;
    },

    calculateTotals(items = []) {
        const subtotal = items.reduce((sum, item) => sum + (Number(item.price) * (item.quantity || 1)), 0);
        return {
            subtotal,
            shipping: 0,
            total: subtotal
        };
    },

    _getLocalCart() {
        try {
            const key = this._getStorageKey();
            if (!key) return [];
            const data = localStorage.getItem(key) || sessionStorage.getItem(key);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    },

    _saveLocalCart(items) {
        const key = this._getStorageKey();
        if (!key) return;
        localStorage.setItem(key, JSON.stringify(items));
    }
};

// ==================== 6. ORDER SERVICE ====================
const OrderService = {
    async create(orderData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.ORDERS, orderData);
    },

    async track(keyword) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ORDER_TRACK, { keyword });
    },

    async getById(id) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ORDER_DETAIL(id));
    },

    async getMyOrders() {
        return await httpClient.get(API_CONFIG.ENDPOINTS.MY_ORDERS);
    },

    async cancel(id, reason = '') {
        return await httpClient.patch(API_CONFIG.ENDPOINTS.ORDER_CANCEL(id), { reason });
    },

    async getAll(params = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_ORDERS, params);
    },

    async updateStatus(id, status) {
        return await httpClient.patch(API_CONFIG.ENDPOINTS.ADMIN_ORDER_STATUS(id), { status });
    },

    async update(id, orderData) {
        return await httpClient.put(`/admin/orders/${id}`, orderData);
    },

    async getPaymentStatus(idOrCode) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ORDER_PAYMENT_STATUS(encodeURIComponent(idOrCode)));
    },

    async confirmPayment(idOrCode, payload = {}) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.ORDER_CONFIRM_PAYMENT(encodeURIComponent(idOrCode)), payload);
    },

    async adminConfirmPayment(id, payload = {}) {
        return await httpClient.patch(API_CONFIG.ENDPOINTS.ADMIN_ORDER_CONFIRM_PAYMENT(id), payload);
    },

    async adminRefundCancel(id, payload = {}) {
        return await httpClient.patch(API_CONFIG.ENDPOINTS.ADMIN_ORDER_REFUND_CANCEL(id), payload);
    }
};

// ==================== 7. CUSTOMER SERVICE ====================
const CustomerService = {
    async getAll(params = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_CUSTOMERS, params);
    },

    async getById(id) {
        return await httpClient.get(`/admin/customers/${id}`);
    },

    async create(customerData) {
        return await httpClient.post('/admin/customers', customerData);
    },

    async update(id, customerData) {
        return await httpClient.put(`/admin/customers/${id}`, customerData);
    },

    async delete(id) {
        return await httpClient.delete(`/admin/customers/${id}`);
    }
};

// ==================== 8. REVIEW SERVICE ====================
const ReviewService = {
    async getPurchasedProducts(params = {}) {
        return await httpClient.get('/reviews/purchased-products', params);
    },

    async getByProduct(productId) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCT_REVIEWS(productId));
    },

    async create(reviewData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.REVIEWS, reviewData);
    },

    async getAll(params = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.REVIEWS, params);
    },

    async updateStatus(id, status) {
        return await httpClient.patch(API_CONFIG.ENDPOINTS.REVIEW_STATUS(id), { status });
    },

    async delete(id) {
        return await httpClient.delete(`/reviews/${id}`);
    }
};

// ==================== 9. SETTING & CONTACT SERVICE ====================
const SettingService = {
    async get() {
        return await httpClient.get(API_CONFIG.ENDPOINTS.SETTINGS);
    },

    async update(settingsData) {
        return await httpClient.put(API_CONFIG.ENDPOINTS.ADMIN_SETTINGS, settingsData);
    },

    async submitContact(contactData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.CONTACT, contactData);
    }
};

// ==================== 10. ADMIN REPORT SERVICE ====================
const AdminService = {
    async getStats() {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_STATS);
    },

    async getRevenue(period = 'month') {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_REVENUE, { period });
    },

    async getTopProducts(limit = 10) {
        return await httpClient.get('/admin/top-products', { limit });
    },

    async getRecommendationOverview() {
        return await httpClient.get('/admin/recommendations/overview');
    },

    async simulateRecommendations(userId, limit = 6) {
        return await httpClient.get('/admin/recommendations/simulate', { userId, limit });
    },

    async getNotifications(threshold = 5) {
        return await httpClient.get('/admin/notifications', { threshold });
    },

    async markNotificationsRead(ids = []) {
        return await httpClient.patch('/admin/notifications/read', { ids });
    },

    getNotificationStreamUrl() {
        const token = sessionStorage.getItem(API_CONFIG.ADMIN_TOKEN_KEY) || localStorage.getItem(API_CONFIG.ADMIN_TOKEN_KEY);
        if (!token) return null;
        return `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ADMIN_NOTIFICATIONS_STREAM}?token=${encodeURIComponent(token)}`;
    }
};

// ==================== 11. PERSONALIZATION SERVICE ====================
const PersonalizationService = {
    async getAddresses() {
        return await httpClient.get('/personalization/addresses');
    },
    async addAddress(addressData) {
        return await httpClient.post('/personalization/addresses', addressData);
    },
    async updateAddress(id, addressData) {
        return await httpClient.put(`/personalization/addresses/${id}`, addressData);
    },
    async setDefaultAddress(id) {
        return await httpClient.patch(`/personalization/addresses/${id}/default`);
    },
    async deleteAddress(id) {
        return await httpClient.delete(`/personalization/addresses/${id}`);
    },
    async getWishlist() {
        return await httpClient.get('/personalization/wishlist');
    },
    async toggleWishlist(productId) {
        return await httpClient.post(`/personalization/wishlist/${productId}/toggle`);
    },
    async checkWishlist(productId) {
        return await httpClient.get(`/personalization/wishlist/${productId}/status`);
    },
    async recordView(productId, options = {}) {
        return await httpClient.post(`/personalization/history/${productId}`, options);
    },
    async getRecentlyViewed(limit = 8) {
        return await httpClient.get('/personalization/history', { limit });
    },
    async clearBrowsingHistory() {
        return await httpClient.delete('/personalization/history');
    },
    async getPopularRecommendations(limit = 8) {
        return await httpClient.get('/personalization/recommendations/popular', { limit });
    },
    async getContentRecommendations(limit = 8) {
        return await httpClient.get('/personalization/recommendations', { type: 'content', limit });
    },
    async getCollaborativeRecommendations(limit = 8) {
        return await httpClient.get('/personalization/recommendations', { type: 'collaborative', limit });
    },
    async getRecommendations(type = 'hybrid', limit = 8) {
        return await httpClient.get('/personalization/recommendations', { type, limit });
    },
    async getRecommendationTags() {
        return await httpClient.get('/personalization/recommendations/tags');
    },
    async getOnboardingStatus() {
        return await httpClient.get('/personalization/onboarding-status');
    },
    async submitOnboardingSurvey(surveyPayload, limit = 8) {
        return await httpClient.post('/personalization/recommendations/survey', { ...surveyPayload, limit });
    },
    async getPreferences() {
        return await httpClient.get('/personalization/preferences');
    },
    async updatePreferences(prefData) {
        return await httpClient.put('/personalization/preferences', prefData);
    },
    async getNotifications(limit = 20) {
        return await httpClient.get('/personalization/notifications', { limit });
    },
    async markNotificationAsRead(id) {
        return await httpClient.patch(`/personalization/notifications/${id}/read`);
    },
    async markAllNotificationsAsRead() {
        return await httpClient.patch('/personalization/notifications/read-all');
    }
};

const UploadService = {
    async uploadImage(file) {
        const formData = new FormData();
        formData.append('image', file);
        return await httpClient.upload('/upload/single', formData);
    }
};

// Global exports
if (typeof window !== 'undefined') {
    window.API_CONFIG = API_CONFIG;
    window.HttpClient = HttpClient;
    window.httpClient = httpClient;
    window.AuthService = AuthService;
    window.ProductService = ProductService;
    window.CartService = CartService;
    window.OrderService = OrderService;
    window.CustomerService = CustomerService;
    window.ReviewService = ReviewService;
    window.SettingService = SettingService;
    window.AdminService = AdminService;
    window.PersonalizationService = PersonalizationService;
    window.UploadService = UploadService;
}

