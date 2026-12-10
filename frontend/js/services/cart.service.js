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
        let serverItems = [];
        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                const res = await httpClient.get(API_CONFIG.ENDPOINTS.CART);
                if (res && res.items) {
                    serverItems = res.items;
                } else if (res && Array.isArray(res.data)) {
                    serverItems = res.data;
                }
            } catch (err) {
                console.warn('[CartService] Lỗi kết nối /api/cart, sử dụng bộ nhớ tạm:', err.message);
            }
        }

        const localItems = this._getLocalCart();
        if (!Array.isArray(localItems) || localItems.length === 0) {
            return serverItems;
        }

        const additionalItems = localItems.filter(loc => 
            String(loc.id).startsWith('acc_') || !serverItems.some(srv => String(srv.id) === String(loc.id))
        );

        return [...serverItems, ...additionalItems];
    },

    /**
     * Thêm sản phẩm vào giỏ hàng
     */
    async addItem(product, quantity = 1, options = {}) {
        if (!product || !product.id) return { success: false, message: 'Sản phẩm không hợp lệ' };

        const isAccessory = String(product.id).startsWith('acc_');

        if (!isAccessory && typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                const res = await httpClient.post(API_CONFIG.ENDPOINTS.CART_ADD, {
                    productId: product.id,
                    quantity: quantity,
                    options: options
                });
                await this.syncCartCount();
                return res;
            } catch (err) {
                if (err && err.status && err.status >= 400 && err.status < 500) {
                    throw err;
                }
                console.warn('[CartService] Lỗi /api/cart/add, lưu vào bộ nhớ tạm:', err.message);
            }
        }

        // Lưu giỏ hàng tạm thời (phụ kiện hoặc fallback)
        const items = this._getLocalCart();
        const existingIndex = items.findIndex(item => String(item.id) === String(product.id));
        const currentQty = existingIndex > -1 ? Number(items[existingIndex].quantity || 0) : 0;
        const addQty = Math.max(1, Math.floor(Number(quantity) || 1));
        const nextQty = currentQty + addQty;

        if (product.stock !== undefined && nextQty > Number(product.stock)) {
            throw new Error(`Sản phẩm "${product.name}" chỉ còn ${product.stock} sản phẩm trong kho${currentQty > 0 ? ` (trong giỏ đã có ${currentQty})` : ''}!`);
        }

        const itemPrice = Number(product.price || 0);
        const itemOldPrice = Number(product.oldPrice) > itemPrice && itemPrice > 0 ? Number(product.oldPrice) : 0;

        if (existingIndex > -1) {
            items[existingIndex].quantity = nextQty;
            items[existingIndex].price = itemPrice;
            items[existingIndex].oldPrice = itemOldPrice;
            if (product.stock !== undefined) {
                items[existingIndex].stock = Number(product.stock);
            }
        } else {
            items.push({
                id: product.id,
                name: product.name,
                price: itemPrice,
                oldPrice: itemOldPrice,
                image: product.image,
                quantity: addQty,
                ...(product.stock !== undefined ? { stock: Number(product.stock) } : {}),
                ...options
            });
        }

        this._saveLocalCart(items);
        await this.syncCartCount();
        return { success: true, message: 'Đã thêm sản phẩm vào giỏ hàng!', items: await this.getCart() };
    },

    /**
     * Cập nhật số lượng sản phẩm
     */
    async updateQuantity(itemId, quantity) {
        if (quantity <= 0) {
            return await this.removeItem(itemId);
        }

        const isAccessory = String(itemId).startsWith('acc_');

        if (!isAccessory && typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                await httpClient.put(API_CONFIG.ENDPOINTS.CART_UPDATE(itemId), { quantity });
            } catch (err) {
                if (err && err.status && err.status >= 400 && err.status < 500) {
                    throw err;
                }
                console.warn('[CartService] Lỗi update /api/cart:', err.message);
            }
        }

        const items = this._getLocalCart();
        const item = items.find(i => String(i.id) === String(itemId));
        if (item) {
            if (item.stock !== undefined && quantity > Number(item.stock)) {
                throw new Error(`Số lượng vượt quá tồn kho! Sản phẩm "${item.name}" chỉ còn ${item.stock} sản phẩm.`);
            }
            item.quantity = quantity;
            this._saveLocalCart(items);
        }
        await this.syncCartCount();
        return { success: true, items: await this.getCart() };
    },

    /**
     * Xóa sản phẩm khỏi giỏ hàng
     */
    async removeItem(itemId) {
        const isAccessory = String(itemId).startsWith('acc_');

        if (!isAccessory && typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            try {
                await httpClient.delete(API_CONFIG.ENDPOINTS.CART_REMOVE(itemId));
            } catch (err) {
                console.warn('[CartService] Lỗi delete /api/cart:', err.message);
            }
        }

        let items = this._getLocalCart();
        items = items.filter(i => String(i.id) !== String(itemId));
        this._saveLocalCart(items);
        await this.syncCartCount();
        return { success: true, items: await this.getCart() };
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
        await this.syncCartCount();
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
