/**
 * Admin Service
 * Tổng hợp các thao tác báo cáo thống kê, doanh thu dành riêng cho trang quản trị Admin
 */
const AdminService = {
    /**
     * Lấy các chỉ số thống kê tổng quan (Doanh thu, Đơn hàng mới, Tổng sản phẩm, Khách hàng)
     */
    async getStats() {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_STATS);
    },

    /**
     * Lấy dữ liệu biểu đồ doanh thu theo khoảng thời gian
     * @param {string} period - 'week', 'month', 'year'
     */
    async getRevenue(period = 'month') {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_REVENUE, { period });
    },

    async getTopProducts(limit = 10) {
        return await httpClient.get('/admin/top-products', { limit });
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

if (typeof window !== 'undefined') {
    window.AdminService = AdminService;
}
