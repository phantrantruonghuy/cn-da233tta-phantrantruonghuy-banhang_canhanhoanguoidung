/**
 * Header & Navigation Component
 * Tái sử dụng thanh Header và Navbar trên toàn bộ các trang web
 * Tự động tương thích cả khi ở thư mục gốc (index.html) lẫn thư mục con (pages/)
 */
function renderHeader() {
    const pathname = window.location.pathname;
    const currentPath = pathname.split('/').pop().toLowerCase() || 'index.html';
    const isInPages = pathname.includes('/pages/') || pathname.includes('\\pages\\');

    const rootPrefix = isInPages ? '../' : '';
    const pagePrefix = isInPages ? '' : 'pages/';

    const isHome = currentPath === 'index.html' || currentPath === '';
    const isProducts = currentPath === 'sanpham.html' || currentPath === 'chitiet.html' || currentPath === 'chitiet-phukien.html';
    const isReviews = currentPath === 'danhgia.html';
    const isContact = currentPath === 'lienhe.html';

    return `
    <!-- Header Top -->
    <header class="header-top py-2">
      <div class="container-fluid px-4">
        <div class="d-flex align-items-center justify-content-between flex-wrap">

          <!-- Logo -->
          <div id="logoContainer">
            <a href="${rootPrefix}index.html" class="logo text-decoration-none d-flex align-items-center">
              <img src="${rootPrefix}images/banners/08Oct Anis  Free Upload .png" alt="TH Tech" class="logo-img me-2" style="height: 54px; width: auto; max-width: 240px; object-fit: contain;">
              <span class="fw-bold fs-4 text-white logo-brand-text" data-setting="websiteName">TH Tech</span>
            </a>
          </div>

          <!-- Thanh tìm kiếm -->
          <form class="search-form flex-grow-1 mx-3" style="max-width:600px;">
            <div class="input-group rounded-pill overflow-hidden shadow-sm">
              <input type="text" class="form-control border-0" placeholder="Bạn cần tìm gì?" id="searchInput">
              <button class="btn btn-light px-4" type="submit">
                <i class="fas fa-search text-dark"></i>
              </button>
            </div>
          </form>

          <!-- Hành động -->
          <div class="header-actions d-flex align-items-center gap-4 flex-shrink-0">
            <a href="${pagePrefix}lienhe.html" class="text-dark text-decoration-none d-flex align-items-center gap-1">
              <i class="fas fa-headset"></i> <span>Hỗ trợ</span>
            </a>
            <a href="${pagePrefix}login.html" class="text-dark text-decoration-none d-flex align-items-center gap-1" id="userAccountLink">
              <i class="fas fa-user"></i> <span>Đăng nhập</span>
            </a>
            <a href="${pagePrefix}giohang.html" class="text-dark text-decoration-none position-relative d-flex align-items-center gap-1">
              <i class="fas fa-shopping-cart"></i> <span>Giỏ hàng</span>
              <span class="badge bg-danger position-absolute top-0 start-100 translate-middle" id="cartCount">0</span>
            </a>
          </div>
        </div>
      </div>
    </header>

    <!-- Navigation -->
    <nav class="navbar navbar-expand-lg navbar-light bg-light sticky-top shadow-sm">
      <div class="container-fluid px-4">
        <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse justify-content-center" id="navbarNav">
          <ul class="navbar-nav flex-wrap justify-content-center text-center">
            <li class="nav-item px-3">
              <a class="nav-link fw-semibold text-dark ${isHome ? 'active' : ''}" href="${rootPrefix}index.html">
                <i class="fas fa-home"></i> Trang chủ
              </a>
            </li>
            <li class="nav-item px-3">
              <a class="nav-link fw-semibold text-dark ${isProducts ? 'active' : ''}" href="${pagePrefix}sanpham.html">
                <i class="fas fa-mobile-alt"></i> Sản phẩm
              </a>
            </li>
            <li class="nav-item px-3">
              <a class="nav-link fw-semibold text-dark ${isReviews ? 'active' : ''}" href="${pagePrefix}danhgia.html">
                <i class="fas fa-star"></i> Đánh giá
              </a>
            </li>
            <li class="nav-item px-3">
              <a class="nav-link fw-semibold text-dark ${isContact ? 'active' : ''}" href="${pagePrefix}lienhe.html">
                <i class="fas fa-envelope"></i> Liên hệ
              </a>
            </li>
          </ul>
        </div>
      </div>
    </nav>
    `;
}

function initHeaderComponent() {
    const headerContainer = document.getElementById('app-header') || document.querySelector('header-component');
    if (headerContainer && headerContainer.innerHTML.trim() === '') {
        headerContainer.innerHTML = renderHeader();

        if (typeof updateCartCount === 'function') {
            updateCartCount();
        }
        if (typeof checkAuth === 'function') {
            checkAuth();
        }
        if (typeof initSearch === 'function') {
            initSearch();
        }
    }
}

// Khởi tạo ngay nếu #app-header đã có trong DOM hoặc đợi DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeaderComponent);
} else {
    initHeaderComponent();
}
