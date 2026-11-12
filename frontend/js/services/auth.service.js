/**
 * Authentication Service
 * Giao tiếp trực tiếp với Node.js REST API Auth Endpoints
 * Quản lý Token JWT và Session người dùng chuẩn xác
 */
const AuthService = {
    /**
     * Đăng nhập người dùng thông thường
     * @param {string} username - Email hoặc Số điện thoại
     * @param {string} password - Mật khẩu
     * @param {boolean} remember - Ghi nhớ đăng nhập
     */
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

    /**
     * Đăng nhập người dùng bằng Google
     * @param {Object} googlePayload - { email, name, avatar, credential, accessToken }
     */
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

    /**
     * Đăng ký tài khoản mới
     * @param {Object} userData - { name, email, phone, password }
     */
    async register(userData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.AUTH_REGISTER, userData);
    },

    /**
     * Đăng nhập Admin
     * @param {string} username - Tên đăng nhập Admin
     * @param {string} password - Mật khẩu Admin
     */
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

    /**
     * Đăng nhập Admin bằng tài khoản Google
     * @param {Object} googlePayload - { email, name, avatar, credential }
     */
    async adminGoogleLogin(googlePayload) {
        const res = await httpClient.post(API_CONFIG.ENDPOINTS.ADMIN_GOOGLE_LOGIN, googlePayload);
        const token = res.token || (res.data && res.data.token);
        const admin = res.admin || (res.data && res.data.admin) || { email: googlePayload.email, name: googlePayload.name };
        if (token) {
            sessionStorage.setItem(API_CONFIG.ADMIN_TOKEN_KEY, token);
            sessionStorage.setItem(API_CONFIG.ADMIN_USER_KEY, JSON.stringify(admin));
        }
        return res;
    },

    /**
     * Lấy thông tin cá nhân người dùng từ Server
     */
    async getProfile() {
        return await httpClient.get(API_CONFIG.ENDPOINTS.AUTH_PROFILE);
    },

    /**
     * Cập nhật thông tin cá nhân
     */
    async updateProfile(data) {
        const res = await httpClient.put(API_CONFIG.ENDPOINTS.AUTH_UPDATE_PROFILE, data);
        if (res && res.user) {
            const storage = localStorage.getItem(API_CONFIG.USER_KEY) ? localStorage : sessionStorage;
            storage.setItem(API_CONFIG.USER_KEY, JSON.stringify(res.user));
        }
        return res;
    },

    /**
     * Đổi mật khẩu
     */
    async changePassword(oldPassword, newPassword) {
        return await httpClient.put(API_CONFIG.ENDPOINTS.AUTH_CHANGE_PASSWORD, { oldPassword, newPassword });
    },

    /**
     * Đăng xuất người dùng
     */
    logout() {
        localStorage.removeItem(API_CONFIG.TOKEN_KEY);
        localStorage.removeItem(API_CONFIG.USER_KEY);
        sessionStorage.removeItem(API_CONFIG.TOKEN_KEY);
        sessionStorage.removeItem(API_CONFIG.USER_KEY);
    },

    /**
     * Đăng xuất Admin
     */
    adminLogout() {
        sessionStorage.removeItem(API_CONFIG.ADMIN_TOKEN_KEY);
        sessionStorage.removeItem(API_CONFIG.ADMIN_USER_KEY);
        localStorage.removeItem(API_CONFIG.ADMIN_TOKEN_KEY);
        localStorage.removeItem(API_CONFIG.ADMIN_USER_KEY);
    },

    /**
     * Lấy thông tin người dùng từ Storage
     */
    getCurrentUser() {
        const userStr = localStorage.getItem(API_CONFIG.USER_KEY) || sessionStorage.getItem(API_CONFIG.USER_KEY);
        try {
            return userStr ? JSON.parse(userStr) : null;
        } catch (e) {
            return null;
        }
    },

    /**
     * Lấy thông tin Admin từ Storage
     */
    getAdminUser() {
        const adminStr = sessionStorage.getItem(API_CONFIG.ADMIN_USER_KEY) || localStorage.getItem(API_CONFIG.ADMIN_USER_KEY);
        try {
            return adminStr ? JSON.parse(adminStr) : null;
        } catch (e) {
            return null;
        }
    },

    /**
     * Kiểm tra trạng thái đã đăng nhập
     */
    isAuthenticated() {
        return !!(localStorage.getItem(API_CONFIG.TOKEN_KEY) || sessionStorage.getItem(API_CONFIG.TOKEN_KEY));
    },

    /**
     * Kiểm tra trạng thái Admin
     */
    isAdminAuthenticated() {
        return !!(sessionStorage.getItem(API_CONFIG.ADMIN_TOKEN_KEY) || localStorage.getItem(API_CONFIG.ADMIN_TOKEN_KEY));
    }
};

if (typeof window !== 'undefined') {
    window.AuthService = AuthService;
}
