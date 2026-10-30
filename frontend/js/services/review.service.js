/**
 * Review Service
 * Quản lý gửi và duyệt đánh giá sản phẩm chuẩn RESTful API
 */
const ReviewService = {
    /**
     * Lấy danh sách đánh giá của một sản phẩm cụ thể
     */
    async getByProduct(productId) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCT_REVIEWS(productId));
    },

    /**
     * Gửi đánh giá mới từ khách hàng
     * @param {Object} reviewData - { productId, rating, name, phone, comment }
     */
    async create(reviewData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.REVIEWS, reviewData);
    },

    /**
     * Lấy toàn bộ đánh giá (Cho trang Đánh giá công khai hoặc Admin kiểm duyệt)
     */
    async getAll(params = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.REVIEWS, params);
    },

    /**
     * Duyệt / Ẩn đánh giá (Admin)
     */
    async updateStatus(id, status) {
        return await httpClient.patch(API_CONFIG.ENDPOINTS.REVIEW_STATUS(id), { status });
    },

    /**
     * Xóa đánh giá (Admin)
     */
    async delete(id) {
        return await httpClient.delete(`/reviews/${id}`);
    }
};

if (typeof window !== 'undefined') {
    window.ReviewService = ReviewService;
}
