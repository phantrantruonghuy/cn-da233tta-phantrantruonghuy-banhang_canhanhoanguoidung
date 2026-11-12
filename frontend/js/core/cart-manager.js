/**
 * Cart Manager Helper
 * Tương thích ngược với các hàm giỏ hàng cũ và điều phối qua CartService
 */

async function getUserCart() {
    if (typeof CartService !== 'undefined') {
        return await CartService.getCart();
    }
    return [];
}

async function updateCartCount() {
    if (typeof CartService !== 'undefined') {
        return await CartService.syncCartCount();
    }
    return 0;
}

async function addToCart(productId, quantity = 1) {
    if (typeof window.addToCart === 'function' && window.addToCart !== addToCart) {
        return window.addToCart(productId, quantity);
    }
    try {
        const product = await ProductService.getById(productId);
        const p = (product && product.data) || product;
        if (p) {
            if ((p.stock !== undefined && Number(p.stock) <= 0) || p.isActive === false) {
                if (typeof showNotification === 'function') {
                    showNotification('Sản phẩm này hiện tại đã hết hàng!', 'warning');
                }
                return;
            }
            await CartService.addItem(p, quantity);
            if (typeof showNotification === 'function') {
                showNotification('Đã thêm sản phẩm vào giỏ hàng!', 'success');
            }
        }
    } catch (e) {
        console.error(e);
    }
}
