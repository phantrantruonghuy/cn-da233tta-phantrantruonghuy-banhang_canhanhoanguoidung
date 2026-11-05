/**
 * User Account Page Controller
 * Quản lý thông tin tài khoản, đổi mật khẩu và lịch sử đơn hàng qua Node.js REST API
 */

const orderStatusMap = {
    'pending': { label: 'Chờ xác nhận', class: 'bg-warning text-dark' },
    'processing': { label: 'Đang xử lý', class: 'bg-info text-dark' },
    'shipping': { label: 'Đang giao hàng', class: 'bg-primary text-white' },
    'completed': { label: 'Đã giao thành công', class: 'bg-success text-white' },
    'cancelled': { label: 'Đã hủy', class: 'bg-danger text-white' }
};

/**
 * Kiểm tra trạng thái đăng nhập và tải dữ liệu cá nhân
 */
async function loadAccountData() {
    const user = requireLogin();
    if (!user) return;

    // Hiển thị thông tin tổng quan
    const userNameEl = document.getElementById('userName');
    const userEmailEl = document.getElementById('userEmail');
    if (userNameEl) userNameEl.textContent = user.name || 'Người dùng';
    if (userEmailEl) userEmailEl.textContent = user.email || user.phone || '';

    // Điền form thông tin cá nhân
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const profilePhone = document.getElementById('profilePhone');
    const profileAddress = document.getElementById('profileAddress');
    const profileBirthday = document.getElementById('profileBirthday');

    if (profileName) profileName.value = user.name || '';
    if (profileEmail) profileEmail.value = user.email || '';
    if (profilePhone) profilePhone.value = user.phone || '';
    if (profileAddress) profileAddress.value = user.address || '';
    if (profileBirthday && user.birthday) profileBirthday.value = user.birthday.split('T')[0];

    loadUserOrders();
    loadUserWishlist();

    if (window.location.hash === '#wishlist' || new URLSearchParams(window.location.search).get('tab') === 'wishlist') {
        const wishlistTabLink = document.getElementById('wishlistTabLink');
        if (wishlistTabLink && typeof bootstrap !== 'undefined' && bootstrap.Tab) {
            new bootstrap.Tab(wishlistTabLink).show();
        }
    }
}

/**
 * Tải danh sách sản phẩm yêu thích của người dùng
 */
async function loadUserWishlist() {
    const wishlistContainer = document.getElementById('wishlistProductsList');
    const badgeCountEl = document.getElementById('wishlistBadgeCount');
    const totalTextEl = document.getElementById('wishlistTotalText');
    if (!wishlistContainer) return;

    try {
        wishlistContainer.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-danger" role="status"></div></div>';
        const res = await PersonalizationService.getWishlist();
        const items = (res && (res.data || res.wishlist || (Array.isArray(res) ? res : []))) || [];
        const products = items.map(item => item?.product || item).filter(p => p && (p.id || p._id));

        if (window.userWishlistIds instanceof Set) {
            window.userWishlistIds.clear();
            products.forEach(p => window.userWishlistIds.add(Number(p.id || p._id)));
        }

        if (badgeCountEl) badgeCountEl.textContent = products.length;
        if (totalTextEl) totalTextEl.textContent = products.length;

        if (products.length === 0) {
            wishlistContainer.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="far fa-heart fa-3x text-muted mb-3"></i>
                    <h6 class="fw-semibold text-dark">Bạn chưa có sản phẩm yêu thích nào</h6>
                    <p class="text-muted small mb-3">Hãy bấm vào biểu tượng trái tim trên các sản phẩm để lưu lại xem sau.</p>
                    <a href="sanpham.html" class="btn btn-outline-danger btn-sm">Khám phá sản phẩm ngay</a>
                </div>
            `;
            return;
        }

        wishlistContainer.innerHTML = products.map(p => {
            if (typeof renderProductCard === 'function') {
                return renderProductCard(p).replace('col-md-3 col-sm-6 col-6', 'col-md-4 col-sm-6 col-6');
            }
            return '';
        }).join('');
    } catch (err) {
        wishlistContainer.innerHTML = '<div class="col-12 text-center text-muted py-4">Không thể tải danh sách sản phẩm yêu thích.</div>';
    }
}

/**
 * Tải danh sách đơn hàng của người dùng
 */
async function loadUserOrders() {
    const ordersListEl = document.getElementById('ordersList');
    if (!ordersListEl) return;

    try {
        ordersListEl.innerHTML = '<div class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
        const res = await OrderService.getMyOrders();
        const orders = (res && (res.data || res.orders || (Array.isArray(res) ? res : []))) || [];

        if (orders.length === 0) {
            ordersListEl.innerHTML = `
                <div class="text-center py-5">
                    <i class="fas fa-box-open fa-3x text-muted mb-3"></i>
                    <p class="text-muted">Bạn chưa có đơn hàng nào.</p>
                    <a href="sanpham.html" class="btn btn-outline-primary btn-sm">Mua sắm ngay</a>
                </div>
            `;
            return;
        }

        ordersListEl.innerHTML = orders.map(order => {
            const st = orderStatusMap[order.status] || { label: order.status || 'Đang xử lý', class: 'bg-secondary text-white' };
            const orderCode = order.code || order.id || order._id;
            return `
                <div class="card mb-3 shadow-sm border-0">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center flex-wrap mb-2">
                            <h6 class="fw-bold mb-0">Đơn hàng #${orderCode}</h6>
                            <span class="badge ${st.class}">${st.label}</span>
                        </div>
                        <p class="text-muted small mb-2">Ngày đặt: ${order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : 'Gần đây'}</p>
                        <div class="d-flex justify-content-between align-items-center">
                            <span class="fw-bold text-danger">${formatPrice(order.total || 0)}</span>
                            <button class="btn btn-sm btn-outline-primary" onclick="viewOrderDetail('${orderCode}')">
                                Xem chi tiết
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        ordersListEl.innerHTML = '<div class="text-center text-muted py-4">Chưa có lịch sử đơn hàng.</div>';
    }
}

/**
 * Cập nhật thông tin hồ sơ
 */
async function updateProfile(event) {
    if (event) event.preventDefault();

    const name = document.getElementById('profileName')?.value?.trim();
    const phone = document.getElementById('profilePhone')?.value?.trim();
    const address = document.getElementById('profileAddress')?.value?.trim();
    const birthday = document.getElementById('profileBirthday')?.value;

    if (!name || !phone) {
        alert('Vui lòng nhập họ tên và số điện thoại!');
        return false;
    }

    try {
        await AuthService.updateProfile({ name, phone, address, birthday });
        alert('Cập nhật thông tin thành công!');
        checkAuth();
    } catch (err) {
        alert(err.message || 'Cập nhật thất bại. Vui lòng thử lại!');
    }

    return false;
}

/**
 * Đổi mật khẩu
 */
async function changePassword(event) {
    if (event) event.preventDefault();

    const oldPassword = document.getElementById('currentPassword')?.value;
    const newPassword = document.getElementById('newPassword')?.value;
    const confirmNewPassword = document.getElementById('confirmNewPassword')?.value;

    if (!oldPassword || !newPassword) {
        alert('Vui lòng nhập đầy đủ thông tin!');
        return false;
    }

    if (newPassword.length < 6) {
        alert('Mật khẩu mới phải có ít nhất 6 ký tự!');
        return false;
    }

    if (newPassword !== confirmNewPassword) {
        alert('Mật khẩu xác nhận không khớp!');
        return false;
    }

    try {
        await AuthService.changePassword(oldPassword, newPassword);
        alert('Đổi mật khẩu thành công!');
        document.getElementById('passwordForm').reset();
    } catch (err) {
        alert(err.message || 'Đổi mật khẩu thất bại. Mật khẩu hiện tại không đúng.');
    }

    return false;
}

/**
 * Xem chi tiết đơn hàng trong Modal
 */
async function viewOrderDetail(orderCode) {
    const content = document.getElementById('orderDetailContent');
    if (!content) return;

    try {
        content.innerHTML = '<div class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
        const modalEl = document.getElementById('orderDetailModal');
        const modal = new bootstrap.Modal(modalEl);
        modal.show();

        const res = await OrderService.track(orderCode);
        const order = (res && (res.data || res.order || res)) || {};

        content.innerHTML = `
            <div class="mb-3">
                <h6><strong>Mã đơn hàng:</strong> #${orderCode}</h6>
                <p class="mb-1"><strong>Khách hàng:</strong> ${order.customer?.name || ''}</p>
                <p class="mb-1"><strong>Số điện thoại:</strong> ${order.customer?.phone || ''}</p>
                <p class="mb-1"><strong>Địa chỉ:</strong> ${order.customer?.address || ''}</p>
                <p class="mb-1"><strong>Thanh toán:</strong> ${(order.paymentMethod || 'COD').toUpperCase()}</p>
            </div>
            <h6>Danh sách sản phẩm:</h6>
            <div class="table-responsive">
                <table class="table table-sm">
                    <thead>
                        <tr><th>Sản phẩm</th><th class="text-center">SL</th><th class="text-end">Đơn giá</th></tr>
                    </thead>
                    <tbody>
                        ${(order.items || []).map(i => `
                            <tr>
                                <td>${i.name}</td>
                                <td class="text-center">${i.quantity || 1}</td>
                                <td class="text-end">${formatPrice(i.price)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr>
                            <th colspan="2">Tổng cộng:</th>
                            <th class="text-end text-danger">${formatPrice(order.total || 0)}</th>
                        </tr>
                    </tfoot>
                </table>
            </div>
        `;
    } catch (e) {
        content.innerHTML = '<div class="text-danger text-center">Không thể tải chi tiết đơn hàng.</div>';
    }
}

document.addEventListener('DOMContentLoaded', loadAccountData);
