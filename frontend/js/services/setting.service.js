/**
 * Setting & Contact Service
 * Quản lý thông tin cấu hình website (Hotline, Email, Địa chỉ, Banner, Tên web) và gửi liên hệ
 */
const SettingService = {
    /**
     * Lấy cấu hình website hiện tại từ Server Backend
     */
    async get() {
        return await httpClient.get(API_CONFIG.ENDPOINTS.SETTINGS);
    },

    /**
     * Cập nhật cấu hình website (Admin)
     */
    async update(settingsData) {
        return await httpClient.put(API_CONFIG.ENDPOINTS.ADMIN_SETTINGS, settingsData);
    },

    /**
     * Gửi form liên hệ từ khách hàng
     */
    async submitContact(contactData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.CONTACT, contactData);
    }
};

if (typeof window !== 'undefined') {
    window.SettingService = SettingService;
}
