/**
 * Footer Component
 * Tái sử dụng chân trang và nút Back-to-Top trên toàn bộ các trang web
 * Tự động tương thích cả khi ở thư mục gốc (index.html) lẫn thư mục con (pages/)
 */
function renderFooter() {
    const pathname = window.location.pathname;
    const isInPages = pathname.includes('/pages/') || pathname.includes('\\pages\\');
    const pagePrefix = isInPages ? '' : 'pages/';

    return `
    <!-- Footer -->
    <footer class="footer py-5 mt-5" style="background-color: #ffffcc; color: #000;">
        <div class="container">
            <div class="row g-4">
                <div class="col-md-3">
                    <h5 class="text-dark mb-3" data-setting="websiteName">Thế Giới Di Động</h5>
                    <p>Hệ thống bán lẻ điện thoại di động hàng đầu Việt Nam</p>
                    <div class="social-links mt-3" id="socialLinks">
                        <a href="#" class="text-dark me-3" data-social="facebook" style="display: none;"><i class="fab fa-facebook fa-2x"></i></a>
                        <a href="#" class="text-dark me-3" data-social="youtube" style="display: none;"><i class="fab fa-youtube fa-2x"></i></a>
                        <a href="#" class="text-dark me-3" data-social="instagram" style="display: none;"><i class="fab fa-instagram fa-2x"></i></a>
                        <a href="#" class="text-dark" data-social="zalo" style="display: none;"><i class="fas fa-comment-dots fa-2x"></i></a>
                    </div>
                </div>
                <div class="col-md-3">
                    <h5 class="text-warning mb-3">Thông tin</h5>
                    <ul class="list-unstyled">
                        <li><a href="${pagePrefix}gioi-thieu.html" class="text-dark text-decoration-none">Giới thiệu công ty</a></li>
                        <li><a href="${pagePrefix}chinh-sach-bao-mat.html" class="text-dark text-decoration-none">Chính sách bảo mật</a></li>
                        <li><a href="${pagePrefix}quy-che-hoat-dong.html" class="text-dark text-decoration-none">Quy chế hoạt động</a></li>
                        <li><a href="${pagePrefix}kiem-tra-hoa-don.html" class="text-dark text-decoration-none">Kiểm tra hóa đơn</a></li>
                    </ul>
                </div>
                <div class="col-md-3">
                    <h5 class="text-warning mb-3">Hỗ trợ</h5>
                    <ul class="list-unstyled">
                        <li><a href="${pagePrefix}huong-dan-mua-hang.html" class="text-dark text-decoration-none">Hướng dẫn mua hàng</a></li>
                        <li><a href="${pagePrefix}huong-dan-thanh-toan.html" class="text-dark text-decoration-none">Hướng dẫn thanh toán</a></li>
                        <li><a href="${pagePrefix}chinh-sach-doi-tra.html" class="text-dark text-decoration-none">Chính sách đổi trả</a></li>
                        <li><a href="${pagePrefix}bao-hanh-sua-chua.html" class="text-dark text-decoration-none">Bảo hành & sửa chữa</a></li>
                    </ul>
                </div>
                <div class="col-md-3">
                    <h5 class="text-warning mb-3">Liên hệ</h5>
                    <ul class="list-unstyled">
                        <li><i class="fas fa-phone"></i> Hotline: <span data-setting="hotline">1800.6789</span></li>
                        <li><i class="fas fa-envelope"></i> Email: <span data-setting="email">info@thegioididong.com</span></li>
                        <li><i class="fas fa-map-marker-alt"></i> <span data-setting="address">123 Đường ABC, Quận 1, TP.HCM</span></li>
                    </ul>
                </div>
            </div>
            <hr class="my-4 bg-dark">
            <div class="text-center">
                <p class="mb-0">&copy; 2025 <span data-setting="websiteName">Thế Giới Di Động</span>. All Rights Reserved.</p>
            </div>
        </div>
    </footer>

    <!-- Back to Top Button -->
    <button id="backToTop" class="btn btn-primary btn-floating">
        <i class="fas fa-arrow-up"></i>
    </button>
    `;
}

function initFooterComponent() {
    const footerContainer = document.getElementById('app-footer') || document.querySelector('footer-component');
    if (footerContainer && footerContainer.innerHTML.trim() === '') {
        footerContainer.innerHTML = renderFooter();

        if (typeof loadAndApplySettings === 'function') {
            loadAndApplySettings();
        }

        if (typeof initBackToTop === 'function') {
            initBackToTop();
        }
    }
}

// Khởi tạo ngay nếu #app-footer đã có trong DOM hoặc đợi DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFooterComponent);
} else {
    initFooterComponent();
}
