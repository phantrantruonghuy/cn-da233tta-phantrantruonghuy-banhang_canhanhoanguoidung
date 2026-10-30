/**
 * Order Success Page Controller
 * Hiển thị thông tin đơn hàng đã tạo thành công từ Node.js REST API
 */

async function loadOrderSuccess() {
    const container = document.getElementById('orderSuccessDetails');
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const orderCode = params.get('code') || params.get('id');

    if (!orderCode) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-check-circle fa-4x text-success mb-3"></i>
                <h3>Đặt hàng thành công!</h3>
                <p class="text-muted">Cảm ơn bạn đã mua hàng tại Thế Giới Di Động. Đơn hàng của bạn đang được xử lý.</p>
                <a href="../index.html" class="btn btn-primary mt-2">Về trang chủ</a>
            </div>
        `;
        return;
    }

    try {
        const res = await OrderService.track(orderCode);
        const order = (res && (res.data || res.order || res)) || {};

        container.innerHTML = `
            <div class="card shadow-sm border-0 mb-4">
                <div class="card-body p-4 text-center">
                    <i class="fas fa-check-circle fa-4x text-success mb-3"></i>
                    <h3 class="fw-bold text-success mb-2">Đặt Hàng Thành Công!</h3>
                    <p class="text-muted mb-4">Mã đơn hàng của bạn: <strong class="text-dark fs-5">#${orderCode}</strong></p>
                    
                    <div class="row text-start mt-4 bg-light p-3 rounded">
                        <div class="col-md-6 mb-2">
                            <strong>Khách hàng:</strong> ${order.customer?.name || 'Khách hàng'}
                        </div>
                        <div class="col-md-6 mb-2">
                            <strong>Số điện thoại:</strong> ${order.customer?.phone || ''}
                        </div>
                        <div class="col-md-12 mb-2">
                            <strong>Địa chỉ giao:</strong> ${order.customer?.address || 'Địa chỉ đã ghi nhận'}
                        </div>
                        <div class="col-md-6 mb-2">
                            <strong>Phương thức thanh toán:</strong> ${order.paymentMethod ? order.paymentMethod.toUpperCase() : 'COD'}
                        </div>
                        <div class="col-md-6 mb-2">
                            <strong>Tổng thanh toán:</strong> <span class="text-danger fw-bold">${formatPrice(order.total || 0)}</span>
                        </div>
                    </div>

                    <div class="d-flex justify-content-center gap-3 mt-4">
                        <a href="kiem-tra-hoa-don.html?code=${encodeURIComponent(orderCode)}" class="btn btn-outline-primary">
                            <i class="fas fa-search me-1"></i> Tra cứu đơn hàng
                        </a>
                        <a href="../index.html" class="btn btn-primary">
                            <i class="fas fa-home me-1"></i> Tiếp tục mua sắm
                        </a>
                    </div>
                </div>
            </div>
        `;
    } catch (err) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-check-circle fa-4x text-success mb-3"></i>
                <h3>Đặt hàng thành công!</h3>
                <p class="text-muted">Mã đơn hàng: <strong>#${orderCode}</strong></p>
                <a href="../index.html" class="btn btn-primary mt-2">Về trang chủ</a>
            </div>
        `;
    }
}

document.addEventListener('DOMContentLoaded', loadOrderSuccess);
