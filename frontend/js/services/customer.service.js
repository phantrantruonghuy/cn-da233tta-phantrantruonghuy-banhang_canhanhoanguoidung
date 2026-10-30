/**
 * Customer Service
 * Quản lý danh sách khách hàng dành cho Quản trị viên kết nối Backend Node.js
 */
const CustomerService = {
    /**
     * Lấy danh sách khách hàng
     */
    async getAll(params = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_CUSTOMERS, params);
    },

    /**
     * Lấy chi tiết thông tin khách hàng theo ID
     */
    async getById(id) {
        return await httpClient.get(`/admin/customers/${id}`);
    },

    /**
     * Cập nhật thông tin khách hàng
     */
    async update(id, customerData) {
        return await httpClient.put(`/admin/customers/${id}`, customerData);
    },

    /**
     * Xóa tài khoản khách hàng
     */
    async delete(id) {
        return await httpClient.delete(`/admin/customers/${id}`);
    }
};

if (typeof window !== 'undefined') {
    window.CustomerService = CustomerService;
}
