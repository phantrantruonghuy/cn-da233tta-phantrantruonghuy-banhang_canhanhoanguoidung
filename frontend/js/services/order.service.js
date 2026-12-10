/**
 * Order Service
 * Quản lý đơn hàng, đặt hàng, tra cứu hóa đơn và cập nhật trạng thái đơn qua REST API
 */
const OrderService = {
    /**
     * Tạo đơn hàng mới từ trang Checkout
     * @param {Object} orderData - Thông tin khách hàng, địa chỉ, phương thức thanh toán, danh sách sản phẩm
     */
    async create(orderData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.ORDERS, orderData);
    },

    /**
     * Tra cứu trạng thái đơn hàng theo mã đơn hàng hoặc số điện thoại
     * @param {string} keyword - Mã đơn hàng hoặc Số điện thoại
     */
    async track(keyword) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ORDER_TRACK, { keyword });
    },

    /**
     * Lấy chi tiết đơn hàng theo ID
     */
    async getById(id) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ORDER_DETAIL(id));
    },

    /**
     * Lấy danh sách lịch sử đơn hàng của người dùng đang đăng nhập
     */
    async getMyOrders() {
        return await httpClient.get(API_CONFIG.ENDPOINTS.MY_ORDERS);
    },

    /**
     * Khách hàng tự hủy đơn hàng đang ở trạng thái chờ xác nhận
     * @param {string|number} id - ID đơn hàng
     * @param {string} reason - Lý do hủy đơn (tùy chọn)
     */
    async cancel(id, reason = '') {
        return await httpClient.patch(API_CONFIG.ENDPOINTS.ORDER_CANCEL(id), { reason });
    },

    /**
     * Lấy danh sách toàn bộ đơn hàng (Dành cho Quản trị viên)
     */
    async getAll(params = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ADMIN_ORDERS, params);
    },

    /**
     * Cập nhật trạng thái đơn hàng (Dành cho Quản trị viên)
     * @param {string|number} id - ID đơn hàng
     * @param {string} status - Trạng thái mới: 'pending', 'processing', 'shipping', 'completed', 'cancelled'
     */
    async updateStatus(id, status) {
        return await httpClient.patch(API_CONFIG.ENDPOINTS.ADMIN_ORDER_STATUS(id), { status });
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

if (typeof window !== 'undefined') {
    window.OrderService = OrderService;
}
