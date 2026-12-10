/**
 * Cart Page Controller
 * Quản lý giỏ hàng kết nối với CartService -> Node.js REST API
 * Hiển thị danh sách, cập nhật số lượng, áp dụng voucher và tính tổng tiền
 */

let appliedDiscount = Number(sessionStorage.getItem('tgdd_cart_discount') || 0);

/**
 * Tải và hiển thị giỏ hàng
 */
async function loadCart() {
    const cartItemsContainer = document.getElementById('cartItems');
    const emptyCartContainer = document.getElementById('emptyCart');
    const orderSummaryContainer = document.getElementById('orderSummary');

    if (!cartItemsContainer) return;

    const leftCol = cartItemsContainer.parentElement;
    const rightCol = orderSummaryContainer ? orderSummaryContainer.parentElement : null;

    // Kiểm tra nếu người dùng chưa đăng nhập
    if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
        cartItemsContainer.innerHTML = '';
        appliedDiscount = 0;
        sessionStorage.removeItem('tgdd_cart_discount');
        if (orderSummaryContainer) orderSummaryContainer.style.display = 'none';
        if (rightCol && rightCol.classList.contains('col-lg-4')) rightCol.style.display = 'none';
        if (leftCol && leftCol.classList.contains('col-lg-8')) leftCol.classList.replace('col-lg-8', 'col-lg-12');
        if (emptyCartContainer) {
            emptyCartContainer.style.display = 'block';
            emptyCartContainer.innerHTML = `
                <i class="fas fa-user-lock fa-5x text-muted mb-4"></i>
                <h4>Vui lòng đăng nhập mới được thêm vào giỏ hàng</h4>
                <p class="text-muted">Hãy đăng nhập tài khoản để thêm sản phẩm và quản lý giỏ hàng của bạn</p>
                <a href="login.html" class="btn btn-primary btn-lg mt-3">
                    <i class="fas fa-sign-in-alt me-1"></i> Đăng nhập ngay
                </a>
            `;
        }
        return;
    }

    try {
        const items = await CartService.getCart();

        if (!items || items.length === 0) {
            cartItemsContainer.innerHTML = '';
            appliedDiscount = 0;
            sessionStorage.removeItem('tgdd_cart_discount');
            if (orderSummaryContainer) orderSummaryContainer.style.display = 'none';
            if (rightCol && rightCol.classList.contains('col-lg-4')) rightCol.style.display = 'none';
            if (leftCol && leftCol.classList.contains('col-lg-8')) leftCol.classList.replace('col-lg-8', 'col-lg-12');
            if (emptyCartContainer) {
                emptyCartContainer.style.display = 'block';
                emptyCartContainer.innerHTML = `
                    <i class="fas fa-shopping-cart fa-5x text-muted mb-4"></i>
                    <h4>Giỏ hàng của bạn đang trống</h4>
                    <p class="text-muted">Hãy thêm sản phẩm vào giỏ hàng để tiếp tục mua sắm</p>
                    <a href="sanpham.html" class="btn btn-primary btn-lg mt-3">
                        <i class="fas fa-shopping-bag"></i> Tiếp tục mua sắm
                    </a>
                `;
            }
            return;
        }

        if (emptyCartContainer) emptyCartContainer.style.display = 'none';
        if (orderSummaryContainer) orderSummaryContainer.style.display = 'block';
        if (rightCol && rightCol.classList.contains('col-lg-4')) rightCol.style.display = 'block';
        if (leftCol && leftCol.classList.contains('col-lg-12')) leftCol.classList.replace('col-lg-12', 'col-lg-8');

        cartItemsContainer.innerHTML = items.map(item => {
            const hasStock = item.stock !== undefined && item.stock !== null;
            const maxStock = hasStock ? Number(item.stock) : null;
            const qty = Number(item.quantity || 1);
            const isAtMax = hasStock && qty >= maxStock;
            const itemPrice = Number(item.price || 0);
            const itemOldPrice = Number(item.oldPrice || 0);
            const hasPromo = itemOldPrice > itemPrice && itemPrice > 0;
            return `
            <div class="card mb-3 shadow-sm border-0 cart-item">
                <div class="card-body">
                    <div class="row align-items-center">
                        <div class="col-md-2 col-4 text-center">
                            <img src="${item.image}" alt="${item.name}" class="img-fluid rounded" style="max-height: 80px; object-fit: contain;">
                        </div>
                        <div class="col-md-4 col-8">
                            <h6 class="card-title fw-bold mb-1">${item.name}</h6>
                            <div class="d-flex align-items-center flex-wrap gap-2">
                                <span class="text-danger fw-bold">${formatPrice(itemPrice)}</span>
                                ${hasPromo ? `<small class="text-muted text-decoration-line-through">${formatPrice(itemOldPrice)}</small><span class="badge bg-danger">-10%</span>` : ''}
                            </div>
                            ${hasStock ? `<small class="text-muted">Còn ${maxStock} sản phẩm</small>` : ''}
                        </div>
                        <div class="col-md-3 col-6 my-2 my-md-0">
                            <div class="input-group input-group-sm" style="max-width: 120px;">
                                <button class="btn btn-outline-secondary" type="button" onclick="updateItemQuantity('${item.id}', ${qty - 1})">-</button>
                                <input type="number" class="form-control text-center" value="${qty}" min="1" ${hasStock ? `max="${maxStock}"` : ''}
                                       onchange="updateItemQuantity('${item.id}', parseInt(this.value) || 1)">
                                <button class="btn btn-outline-secondary" type="button" ${isAtMax ? 'disabled' : ''} onclick="updateItemQuantity('${item.id}', ${qty + 1})">+</button>
                            </div>
                        </div>
                        <div class="col-md-2 col-4 text-end">
                            <span class="fw-bold text-danger">${formatPrice(Number(item.price) * qty)}</span>
                        </div>
                        <div class="col-md-1 col-2 text-end">
                            <button class="btn btn-sm btn-outline-danger" onclick="removeItemFromCart('${item.id}')" title="Xóa">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        }).join('');

        updateSummary(items);
    } catch (err) {
        console.error('[loadCart] Lỗi:', err);
    }
}

/**
 * Cập nhật số lượng sản phẩm trong giỏ
 */
async function updateItemQuantity(itemId, qty) {
    try {
        await CartService.updateQuantity(itemId, qty);
    } catch (err) {
        alert(err.message || 'Số lượng vượt quá tồn kho!');
    }
    loadCart();
}

/**
 * Xóa một sản phẩm khỏi giỏ
 */
async function removeItemFromCart(itemId) {
    if (confirm('Bạn có chắc muốn xóa sản phẩm này khỏi giỏ hàng?')) {
        await CartService.removeItem(itemId);
        loadCart();
    }
}

/**
 * Cập nhật bảng tổng kết chi phí
 */
function updateSummary(items) {
    const { subtotal } = CartService.calculateTotals(items);
    const subtotalEl = document.getElementById('subtotal');
    const discountEl = document.getElementById('discount');
    const totalEl = document.getElementById('total');

    if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
    if (discountEl) discountEl.textContent = formatPrice(appliedDiscount);
    if (totalEl) totalEl.textContent = formatPrice(Math.max(0, subtotal - appliedDiscount));
}

/**
 * Áp dụng mã giảm giá voucher
 */
function applyVoucher() {
    const input = document.getElementById('voucherInput');
    if (!input || !input.value.trim()) {
        alert('Vui lòng nhập mã giảm giá!');
        return;
    }

    const code = input.value.trim().toUpperCase();
    if (code === 'TGDD50' || code === 'SALE50') {
        appliedDiscount = 50000;
        sessionStorage.setItem('tgdd_cart_discount', String(appliedDiscount));
        alert('Áp dụng mã giảm giá 50.000₫ thành công!');
    } else if (code === 'TGDD100') {
        appliedDiscount = 100000;
        sessionStorage.setItem('tgdd_cart_discount', String(appliedDiscount));
        alert('Áp dụng mã giảm giá 100.000₫ thành công!');
    } else {
        alert('Mã giảm giá không hợp lệ hoặc đã hết hạn!');
        return;
    }

    CartService.getCart().then(updateSummary);
}

/**
 * Chuyển sang trang thanh toán
 */
async function checkout() {
    const items = await CartService.getCart();
    if (!items || items.length === 0) {
        alert('Giỏ hàng của bạn đang trống! Vui lòng thêm sản phẩm trước khi thanh toán.');
        return;
    }
    sessionStorage.setItem('tgdd_cart_discount', String(appliedDiscount || 0));
    window.location.href = 'checkout.html';
}

document.addEventListener('DOMContentLoaded', loadCart);
