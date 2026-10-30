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
    }
};

if (typeof window !== 'undefined') {
    window.AdminService = AdminService;
}
