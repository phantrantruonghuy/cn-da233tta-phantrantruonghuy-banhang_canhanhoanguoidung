/**
 * Product & Accessory Service
 * Giao tiếp trực tiếp với Node.js REST API cho Sản phẩm & Phụ kiện
 * Dữ liệu được truy vấn và lưu trữ 100% qua Database backend
 */
const ProductService = {
    /**
     * Lấy danh sách sản phẩm theo bộ lọc (tìm kiếm, danh mục, hãng, giá, sắp xếp, phân trang)
     */
    async getAll(filters = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCTS, filters);
    },

    /**
     * Lấy chi tiết sản phẩm theo ID
     */
    async getById(id) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCT_DETAIL(id));
    },

    /**
     * Lấy sản phẩm Hot / Nổi bật
     */
    async getHotProducts(limit = 8) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCTS, { hot: true, limit });
    },

    /**
     * Lấy sản phẩm giảm giá
     */
    async getDiscountProducts(limit = 8) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCTS, { discount: true, limit });
    },

    /**
     * Lấy sản phẩm bán chạy
     */
    async getBestSellingProducts(limit = 8) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.PRODUCTS, { bestSelling: true, limit });
    },

    /**
     * Thêm sản phẩm mới (Admin)
     */
    async create(productData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.PRODUCTS, productData);
    },

    /**
     * Cập nhật thông tin sản phẩm (Admin)
     */
    async update(id, productData) {
        return await httpClient.put(API_CONFIG.ENDPOINTS.PRODUCT_DETAIL(id), productData);
    },

    /**
     * Xóa sản phẩm (Admin)
     */
    async delete(id) {
        return await httpClient.delete(API_CONFIG.ENDPOINTS.PRODUCT_DETAIL(id));
    },

    // ==================== ACCESSORY METHODS ====================

    /**
     * Lấy danh sách phụ kiện
     */
    async getAllAccessories(filters = {}) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ACCESSORIES, filters);
    },

    /**
     * Lấy chi tiết phụ kiện theo ID
     */
    async getAccessoryById(id) {
        return await httpClient.get(API_CONFIG.ENDPOINTS.ACCESSORY_DETAIL(id));
    },

    /**
     * Thêm phụ kiện mới (Admin)
     */
    async createAccessory(accessoryData) {
        return await httpClient.post(API_CONFIG.ENDPOINTS.ACCESSORIES, accessoryData);
    },

    /**
     * Cập nhật phụ kiện (Admin)
     */
    async updateAccessory(id, accessoryData) {
        return await httpClient.put(API_CONFIG.ENDPOINTS.ACCESSORY_DETAIL(id), accessoryData);
    },

    /**
     * Xóa phụ kiện (Admin)
     */
    async deleteAccessory(id) {
        return await httpClient.delete(API_CONFIG.ENDPOINTS.ACCESSORY_DETAIL(id));
    }
};

if (typeof window !== 'undefined') {
    window.ProductService = ProductService;
}
