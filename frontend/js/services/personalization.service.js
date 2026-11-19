/**
 * Frontend Personalization API Service
 * Quản lý sổ địa chỉ, sản phẩm yêu thích, lịch sử xem, và 3 BỘ LỌC CÁ NHÂN HÓA:
 * 1. Lọc độ phổ biến (Popularity-based Filtering)
 * 2. Lọc nội dung (Content-based Filtering)
 * 3. Lọc cộng tác (Collaborative Filtering)
 * 4. Lọc kết hợp (Hybrid Filtering)
 */

const PersonalizationService = {
    // ==========================================
    // 1. SỔ ĐỊA CHỈ
    // ==========================================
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

    // ==========================================
    // 2. YÊU THÍCH (Wishlist)
    // ==========================================
    async getWishlist() {
        return await httpClient.get('/personalization/wishlist');
    },

    async toggleWishlist(productId) {
        return await httpClient.post(`/personalization/wishlist/${productId}/toggle`);
    },

    async checkWishlist(productId) {
        return await httpClient.get(`/personalization/wishlist/${productId}/status`);
    },

    // ==========================================
    // 3. LỊCH SỬ XEM HÀNG
    // ==========================================
    async recordView(productId) {
        return await httpClient.post(`/personalization/history/${productId}`);
    },

    async getRecentlyViewed(limit = 8) {
        return await httpClient.get('/personalization/history', { limit });
    },

    async clearBrowsingHistory() {
        return await httpClient.delete('/personalization/history');
    },

    // ==========================================
    // 4. BA BỘ LỌC GỢI Ý CÁ NHÂN HÓA (RECOMMENDER)
    // ==========================================
    
    /**
     * BỘ LỌC 1: LỌC ĐỘ PHỔ BIẾN (Không cần đăng nhập)
     */
    async getPopularRecommendations(limit = 8) {
        return await httpClient.get('/personalization/recommendations/popular', { limit });
    },

    /**
     * BỘ LỌC 2: LỌC NỘI DUNG (Dựa trên hãng, tầm giá đã xem/thích)
     */
    async getContentRecommendations(limit = 8) {
        return await httpClient.get('/personalization/recommendations', { type: 'content', limit });
    },

    /**
     * BỘ LỌC 3: LỌC CỘNG TÁC ("Khách hàng tương tự bạn cũng quan tâm...")
     */
    async getCollaborativeRecommendations(limit = 8) {
        return await httpClient.get('/personalization/recommendations', { type: 'collaborative', limit });
    },

    /**
     * BỘ LỌC KẾT HỢP (Mặc định: Hybrid Filtering)
     */
    async getRecommendations(type = 'hybrid', limit = 8) {
        return await httpClient.get('/personalization/recommendations', { type, limit });
    },

    async getRecommendationTags() {
        return await httpClient.get('/personalization/recommendations/tags');
    },

    /**
     * Kiểm tra trạng thái Cold-Start / Khảo sát lần đầu
     */
    async getOnboardingStatus() {
        return await httpClient.get('/personalization/onboarding-status');
    },

    /**
     * Gửi kết quả Khảo sát 6 câu hỏi (Onboarding Survey) và nhận danh sách Gợi ý cá nhân hóa
     */
    async submitOnboardingSurvey(surveyPayload, limit = 8) {
        return await httpClient.post('/personalization/recommendations/survey', { ...surveyPayload, limit });
    },

    // ==========================================
    // 5. THIẾT LẬP SỞ THÍCH
    // ==========================================
    async getPreferences() {
        return await httpClient.get('/personalization/preferences');
    },

    async updatePreferences(prefData) {
        return await httpClient.put('/personalization/preferences', prefData);
    },

    // ==========================================
    // 6. THÔNG BÁO CÁ NHÂN
    // ==========================================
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

if (typeof window !== 'undefined') {
    window.PersonalizationService = PersonalizationService;
}
