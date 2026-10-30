/**
 * Cart Service
 * Quản lý giỏ hàng chuẩn RESTful API kết nối Backend Node.js
 * Hỗ trợ lưu trữ phiên giỏ hàng và đồng bộ khi đăng nhập
 */
const CartService = {
    STORAGE_KEY: 'tgdd_cart_items',

    /**
     * Lấy danh sách sản phẩm trong giỏ hàng
     * Gọi API /cart nếu người dùng đã đăng nhập, ngược lại lấy từ session local
     */
    async getCart() {
        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                const res = await httpClient.get(API_CONFIG.ENDPOINTS.CART);
                if (res && res.items) {
                    return res.items;
                }
                if (res && Array.isArray(res.data)) {
                    return res.data;
                }
            } catch (err) {
                console.warn('[CartService] Lỗi kết nối /api/cart, sử dụng bộ nhớ tạm:', err.message);
            }
        }
        return this._getLocalCart();
    },

    /**
     * Thêm sản phẩm vào giỏ hàng
     */
    async addItem(product, quantity = 1, options = {}) {
        if (!product || !product.id) return { success: false, message: 'Sản phẩm không hợp lệ' };

        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                const res = await httpClient.post(API_CONFIG.ENDPOINTS.CART_ADD, {
                    productId: product.id,
                    quantity: quantity,
                    options: options
                });
                await this.syncCartCount();
                return res;
            } catch (err) {
                console.warn('[CartService] Lỗi /api/cart/add, lưu vào bộ nhớ tạm:', err.message);
            }
        }

        // Lưu giỏ hàng tạm thời
        const items = this._getLocalCart();
        const existingIndex = items.findIndex(item => item.id === product.id);

        if (existingIndex > -1) {
            items[existingIndex].quantity = (items[existingIndex].quantity || 1) + quantity;
        } else {
            items.push({
                id: product.id,
                name: product.name,
                price: product.price,
                oldPrice: product.oldPrice,
                image: product.image,
                quantity: quantity,
                ...options
            });
        }

        this._saveLocalCart(items);
        this.syncCartCount();
        return { success: true, message: 'Đã thêm sản phẩm vào giỏ hàng!', items };
    },

    /**
     * Cập nhật số lượng sản phẩm
     */
    async updateQuantity(itemId, quantity) {
        if (quantity <= 0) {
            return await this.removeItem(itemId);
        }

        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                const res = await httpClient.put(API_CONFIG.ENDPOINTS.CART_UPDATE(itemId), { quantity });
                await this.syncCartCount();
                return res;
            } catch (err) {
                console.warn('[CartService] Lỗi update /api/cart:', err.message);
            }
        }

        const items = this._getLocalCart();
        const item = items.find(i => i.id === itemId);
        if (item) {
            item.quantity = quantity;
            this._saveLocalCart(items);
            this.syncCartCount();
        }
        return { success: true, items };
    },

    /**
     * Xóa sản phẩm khỏi giỏ hàng
     */
    async removeItem(itemId) {
        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                const res = await httpClient.delete(API_CONFIG.ENDPOINTS.CART_REMOVE(itemId));
                await this.syncCartCount();
                return res;
            } catch (err) {
                console.warn('[CartService] Lỗi delete /api/cart:', err.message);
            }
        }

        let items = this._getLocalCart();
        items = items.filter(i => i.id !== itemId);
        this._saveLocalCart(items);
        this.syncCartCount();
        return { success: true, items };
    },

    /**
     * Xóa toàn bộ giỏ hàng
     */
    async clearCart() {
        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                await httpClient.post(API_CONFIG.ENDPOINTS.CART_CLEAR);
            } catch (err) {
                console.warn('[CartService] Lỗi clear /api/cart:', err.message);
            }
        }
        localStorage.removeItem(this.STORAGE_KEY);
        sessionStorage.removeItem(this.STORAGE_KEY);
        this.syncCartCount();
        return { success: true };
    },

    /**
     * Đồng bộ số lượng hiển thị trên Badge icon giỏ hàng
     */
    async syncCartCount() {
        const items = await this.getCart();
        const totalCount = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
        document.querySelectorAll('#cartCount').forEach(badge => {
            badge.textContent = totalCount;
        });
        return totalCount;
    },

    /**
     * Tính tổng tiền giỏ hàng
     */
    calculateTotals(items = []) {
        const subtotal = items.reduce((sum, item) => sum + (Number(item.price) * (item.quantity || 1)), 0);
        return {
            subtotal,
            shipping: 0,
            total: subtotal
        };
    },

    // Helpers nội bộ
    _getLocalCart() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY) || sessionStorage.getItem(this.STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    },

    _saveLocalCart(items) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    }
};

if (typeof window !== 'undefined') {
    window.CartService = CartService;
}
