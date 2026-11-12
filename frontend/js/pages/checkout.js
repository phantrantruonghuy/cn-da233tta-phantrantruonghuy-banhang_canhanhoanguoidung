/**
 * Checkout Page Controller
 * Lấy danh sách sản phẩm từ CartService và gửi yêu cầu tạo đơn hàng tới OrderService -> Node.js REST API
 */

let cartItems = [];

/**
 * Tải danh sách sản phẩm cần thanh toán
 */
async function loadCheckoutCart() {
    const summaryContainer = document.getElementById('orderSummary');
    if (!summaryContainer) return;

    if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
        alert('Vui lòng đăng nhập mới được thêm vào giỏ hàng và thanh toán!');
        window.location.href = 'login.html';
        return;
    }

    try {
        cartItems = await CartService.getCart();

        if (!cartItems || cartItems.length === 0) {
            alert('Giỏ hàng của bạn đang trống! Vui lòng chọn sản phẩm trước khi thanh toán.');
            window.location.href = 'sanpham.html';
            return;
        }

        // Tự động điền thông tin nếu người dùng đã đăng nhập
        const user = AuthService.getCurrentUser();
        if (user) {
            if (document.getElementById('customerName')) document.getElementById('customerName').value = user.name || '';
            if (document.getElementById('customerPhone')) document.getElementById('customerPhone').value = user.phone || '';
            if (document.getElementById('customerEmail')) document.getElementById('customerEmail').value = user.email || '';
            if (document.getElementById('customerAddress')) document.getElementById('customerAddress').value = user.address || '';
        }

        // Render tóm tắt danh sách sản phẩm
        summaryContainer.innerHTML = cartItems.map(item => `
            <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                <div class="d-flex align-items-center">
                    <img src="${item.image}" alt="${item.name}" class="rounded me-2" style="width: 45px; height: 45px; object-fit: contain;">
                    <div>
                        <h6 class="mb-0 fs-6">${item.name}</h6>
                        <small class="text-muted">SL: ${item.quantity || 1} x ${formatPrice(item.price)}</small>
                    </div>
                </div>
                <span class="fw-bold">${formatPrice(Number(item.price) * (item.quantity || 1))}</span>
            </div>
        `).join('');

        const { subtotal } = CartService.calculateTotals(cartItems);
        const discount = Number(sessionStorage.getItem('tgdd_cart_discount') || 0);
        const finalTotal = Math.max(0, subtotal - discount);

        const subtotalEl = document.getElementById('subtotal');
        const discountEl = document.getElementById('discount');
        const totalAmountEl = document.getElementById('totalAmount');

        if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
        if (discountEl) discountEl.textContent = formatPrice(discount);
        if (totalAmountEl) totalAmountEl.textContent = formatPrice(finalTotal);
    } catch (err) {
        console.error('[loadCheckoutCart] Lỗi:', err);
    }
}

/**
 * Xử lý tạo đơn hàng khi submit form
 */
async function handleCheckout(e) {
    if (e) e.preventDefault();

    if (!cartItems || cartItems.length === 0) {
        alert('Giỏ hàng trống!');
        return false;
    }

    const name = document.getElementById('customerName')?.value?.trim();
    const phone = document.getElementById('customerPhone')?.value?.trim();
    const email = document.getElementById('customerEmail')?.value?.trim();
    const address = document.getElementById('customerAddress')?.value?.trim();
    const city = document.getElementById('customerCity')?.value || '';
    const district = document.getElementById('customerDistrict')?.value?.trim() || '';
    const ward = document.getElementById('customerWard')?.value?.trim() || '';
    const note = document.getElementById('orderNote')?.value?.trim() || '';
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'cod';

    if (!name || !phone || !address) {
        alert('Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ nhận hàng!');
        return false;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
        alert('Số điện thoại không hợp lệ! Vui lòng nhập đúng 10 chữ số (VD: 0901234567).');
        return false;
    }

    const { subtotal } = CartService.calculateTotals(cartItems);
    const discount = Number(sessionStorage.getItem('tgdd_cart_discount') || 0);
    const total = Math.max(0, subtotal - discount);

    const orderData = {
        customer: {
            name,
            phone,
            email,
            address: `${address}, ${ward ? ward + ', ' : ''}${district ? district + ', ' : ''}${city}`
        },
        items: cartItems.map(item => ({
            productId: String(item.id || item._id).startsWith('acc_') ? null : (item.id || item._id),
            name: item.name,
            price: item.price,
            quantity: item.quantity || 1,
            image: item.image
        })),
        paymentMethod,
        note,
        subtotal,
        discount,
        shippingFee: 0,
        total
    };

    const submitBtn = document.querySelector('button[onclick="placeOrder()"]') || document.querySelector('#checkoutForm button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang xử lý đơn hàng...';
    }

    try {
        const res = await OrderService.create(orderData);
        const order = res.data || res.order || res;
        const orderCode = order.code || order.orderCode || order.id || Date.now().toString();

        // Xóa giỏ hàng sau khi đặt thành công
        sessionStorage.removeItem('tgdd_cart_discount');
        await CartService.clearCart();

        // Chuyển hướng tới trang thông báo thành công
        window.location.href = `order-success.html?code=${encodeURIComponent(orderCode)}`;
    } catch (err) {
        alert(err.message || 'Đặt hàng thất bại. Vui lòng thử lại!');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-check-circle"></i> Đặt hàng';
        }
    }

    return false;
}

/**
 * Hàm gọi từ nút onclick="placeOrder()" trên trang checkout.html
 */
function placeOrder() {
    handleCheckout();
}

document.addEventListener('DOMContentLoaded', function() {
    loadCheckoutCart();

    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handleCheckout);
    }
});
