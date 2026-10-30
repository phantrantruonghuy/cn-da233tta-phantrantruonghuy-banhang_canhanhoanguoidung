/**
 * Global Main Application Script
 * Đã loại bỏ 100% dữ liệu mock và localStorage ảo
 * Tích hợp trực tiếp với Backend REST API Node.js qua ProductService, CartService & AuthService
 */

// ==================== 1. UTILITY FUNCTIONS ====================

/**
 * Định dạng số tiền sang định dạng tiền tệ VNĐ (VD: 15.000.000₫)
 */
function formatPrice(price) {
    if (!price && price !== 0) return '0₫';
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(price);
}

function formatCurrency(amount) {
    return formatPrice(amount);
}

/**
 * Hiển thị thông báo Toast góc trên bên phải
 */
function showNotification(message, type = 'info') {
    const existing = document.querySelector('.custom-notification');
    if (existing) existing.remove();

    const alertClass = type === 'error' ? 'danger' : type;
    const iconClass = type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle';

    const notification = document.createElement('div');
    notification.className = `custom-notification alert alert-${alertClass} alert-dismissible fade show position-fixed top-0 end-0 m-3 shadow-lg`;
    notification.style.zIndex = '99999';
    notification.innerHTML = `
        <i class="fas fa-${iconClass} me-2"></i>
        <span>${message}</span>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;

    document.body.appendChild(notification);
    setTimeout(() => {
        if (notification && notification.parentNode) {
            notification.remove();
        }
    }, 3500);
}

/**
 * Hiển thị số sao đánh giá (1 - 5 sao)
 */
function renderStars(rating = 5) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    let html = '';
    for (let i = 0; i < fullStars; i++) html += '<i class="fas fa-star text-warning"></i> ';
    if (hasHalfStar) html += '<i class="fas fa-star-half-alt text-warning"></i> ';
    for (let i = 0; i < emptyStars; i++) html += '<i class="far fa-star text-warning"></i> ';
    return html;
}

/**
 * Lấy tham số từ Query String URL
 */
function getUrlParameter(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

// ==================== 2. REUSABLE CARD RENDERERS ====================

function getCardPagePath(page) {
    const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
    if (page === 'index.html') return isInPages ? '../index.html' : 'index.html';
    return isInPages ? page : `pages/${page}`;
}

function renderProductCard(product) {
    if (!product) return '';
    const detailUrl = `${getCardPagePath('chitiet.html')}?id=${product.id || product._id}`;
    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card h-100 shadow-sm border-0">
                ${product.discount > 0 ? `<span class="badge bg-danger product-badge position-absolute top-0 start-0 m-2">-${product.discount}%</span>` : ''}
                <a href="${detailUrl}" class="text-center p-3">
                    <img src="${product.image}" class="card-img-top img-fluid" alt="${product.name}" style="max-height: 200px; object-fit: contain;">
                </a>
                <div class="card-body d-flex flex-column justify-content-between">
                    <div>
                        <h6 class="card-title">
                            <a href="${detailUrl}" class="text-decoration-none text-dark fw-bold line-clamp-2">${product.name}</a>
                        </h6>
                        <div class="product-rating mb-2">
                            ${renderStars(product.rating || 5)}
                        </div>
                    </div>
                    <div>
                        <div class="product-price mb-3">
                            <span class="price-current text-danger fw-bold fs-5">${formatPrice(product.price)}</span>
                            ${product.oldPrice ? `<small class="price-old text-muted text-decoration-line-through ms-2">${formatPrice(product.oldPrice)}</small>` : ''}
                        </div>
                        <button class="btn btn-primary btn-sm w-100" onclick="addToCart('${product.id || product._id}')">
                            <i class="fas fa-cart-plus me-1"></i> Thêm vào giỏ
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderProductCardWithoutBadges(product) {
    if (!product) return '';
    const detailUrl = `${getCardPagePath('chitiet.html')}?id=${product.id || product._id}`;
    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card h-100 shadow-sm border-0">
                <a href="${detailUrl}" class="text-center p-3">
                    <img src="${product.image}" class="card-img-top img-fluid" alt="${product.name}" style="max-height: 200px; object-fit: contain;">
                </a>
                <div class="card-body d-flex flex-column justify-content-between">
                    <div>
                        <h6 class="card-title">
                            <a href="${detailUrl}" class="text-decoration-none text-dark fw-bold line-clamp-2">${product.name}</a>
                        </h6>
                        <div class="product-rating mb-2">
                            ${renderStars(product.rating || 5)}
                        </div>
                    </div>
                    <div>
                        <div class="product-price mb-3">
                            <span class="price-current text-danger fw-bold fs-5">${formatPrice(product.price)}</span>
                            ${product.oldPrice ? `<small class="price-old text-muted text-decoration-line-through ms-2">${formatPrice(product.oldPrice)}</small>` : ''}
                        </div>
                        <button class="btn btn-primary btn-sm w-100" onclick="addToCart('${product.id || product._id}')">
                            <i class="fas fa-cart-plus me-1"></i> Thêm vào giỏ
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderAccessoryCard(accessory) {
    if (!accessory) return '';
    const detailUrl = `${getCardPagePath('chitiet-phukien.html')}?id=${accessory.id || accessory._id}`;
    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card h-100 shadow-sm border-0">
                <a href="${detailUrl}" class="text-center p-3">
                    <img src="${accessory.image}" class="card-img-top img-fluid" alt="${accessory.name}" style="max-height: 200px; object-fit: contain;">
                </a>
                <div class="card-body d-flex flex-column justify-content-between">
                    <div>
                        <h6 class="card-title">
                            <a href="${detailUrl}" class="text-decoration-none text-dark fw-bold">${accessory.name}</a>
                        </h6>
                        <div class="product-rating mb-2">
                            ${renderStars(accessory.rating || 5)}
                        </div>
                    </div>
                    <div>
                        <div class="product-price mb-3">
                            <span class="price-current text-danger fw-bold fs-5">${formatPrice(accessory.price)}</span>
                        </div>
                        <button class="btn btn-primary btn-sm w-100" onclick="addToCart('${accessory.id || accessory._id}')">
                            <i class="fas fa-cart-plus me-1"></i> Thêm vào giỏ
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ==================== 3. CART OPERATIONS ====================

async function addToCart(productId, quantity = 1) {
    if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
        showNotification('Vui lòng đăng nhập mới được thêm vào giỏ hàng!', 'warning');
        return false;
    }

    try {
        let product = null;
        if (typeof ProductService !== 'undefined') {
            const res = await ProductService.getById(productId);
            if (res && res.data) product = res.data;
            else if (res && res.id) product = res;
        }

        if (!product) {
            showNotification('Không tìm thấy thông tin sản phẩm!', 'error');
            return false;
        }

        if (typeof CartService !== 'undefined') {
            await CartService.addItem(product, quantity);
            showNotification(`Đã thêm "${product.name}" vào giỏ hàng!`, 'success');
            return true;
        }
    } catch (err) {
        showNotification(err.message || 'Không thể thêm vào giỏ hàng', 'error');
    }
    return false;
}

function updateCartCount() {
    if (typeof CartService !== 'undefined') {
        CartService.syncCartCount();
    }
}

// ==================== 4. HOME PAGE REST LOADERS ====================

async function loadHotProducts() {
    const container = document.getElementById('hotProducts');
    if (!container) return;

    try {
        container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
        const res = await ProductService.getHotProducts(8);
        const list = (res && (res.data || res.products || res)) || [];
        if (Array.isArray(list) && list.length > 0) {
            container.innerHTML = list.map(p => renderProductCardWithoutBadges(p)).join('');
        } else {
            container.innerHTML = '<div class="col-12 text-center text-muted py-4">Chưa có sản phẩm nổi bật</div>';
        }
    } catch (err) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-4">Đang kết nối tới máy chủ...</div>';
    }
}

async function loadDiscountProducts() {
    const container = document.getElementById('discountProducts');
    if (!container) return;

    try {
        container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-success" role="status"></div></div>';
        const res = await ProductService.getDiscountProducts(8);
        const list = (res && (res.data || res.products || res)) || [];
        if (Array.isArray(list) && list.length > 0) {
            container.innerHTML = list.map(p => renderProductCard(p)).join('');
        } else {
            container.innerHTML = '<div class="col-12 text-center text-muted py-4">Chưa có sản phẩm khuyến mãi</div>';
        }
    } catch (err) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-4">Đang kết nối tới máy chủ...</div>';
    }
}

async function loadBestSellingProducts() {
    const container = document.getElementById('bestSellingProducts');
    if (!container) return;

    try {
        container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-warning" role="status"></div></div>';
        const res = await ProductService.getBestSellingProducts(8);
        const list = (res && (res.data || res.products || res)) || [];
        if (Array.isArray(list) && list.length > 0) {
            container.innerHTML = list.map(p => renderProductCardWithoutBadges(p)).join('');
        } else {
            container.innerHTML = '<div class="col-12 text-center text-muted py-4">Chưa có sản phẩm bán chạy</div>';
        }
    } catch (err) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-4">Đang kết nối tới máy chủ...</div>';
    }
}

// ==================== 5. GLOBAL UI COMPONENTS INITIALIZATION ====================

function initFlashSale() {
    const countdownEl = document.getElementById('flashSaleCountdown');
    const bannerEl = document.getElementById('flashSaleBanner');
    if (!bannerEl || !countdownEl) return;

    function updateCountdown() {
        const now = new Date();
        const currentHour = now.getHours();

        const startTime = new Date(now);
        startTime.setHours(8, 0, 0, 0);

        const endTime = new Date(now);
        endTime.setHours(22, 0, 0, 0);

        const nextStartTime = new Date(now);
        nextStartTime.setDate(nextStartTime.getDate() + 1);
        nextStartTime.setHours(8, 0, 0, 0);

        let diff;
        let titleText = '';

        if (currentHour < 8) {
            diff = startTime - now;
            titleText = '<i class="fas fa-clock"></i> Flash Sale bắt đầu lúc 08:00';
            bannerEl.classList.add('flash-waiting');
            bannerEl.classList.remove('flash-ended', 'flash-active');
        } else if (currentHour >= 8 && currentHour < 22) {
            diff = endTime - now;
            titleText = '<i class="fas fa-bolt"></i> Flash Sale: Giảm đến 50% — Số lượng có hạn!';
            bannerEl.classList.add('flash-active');
            bannerEl.classList.remove('flash-ended', 'flash-waiting');
        } else {
            diff = nextStartTime - now;
            titleText = '<i class="fas fa-moon"></i> Flash Sale tiếp tục vào 08:00 ngày mai';
            bannerEl.classList.add('flash-ended');
            bannerEl.classList.remove('flash-active', 'flash-waiting');
        }

        const titleEl = bannerEl.querySelector('#flashSaleTitle');
        if (titleEl) titleEl.innerHTML = titleText;

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        countdownEl.textContent = `${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
    }

    updateCountdown();
    setInterval(updateCountdown, 1000);
}

function initSearch() {
    const searchForm = document.querySelector('.search-form');
    const searchInput = document.getElementById('searchInput');
    if (!searchForm || !searchInput) return;

    searchForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const keyword = searchInput.value.trim();
        if (keyword) {
            const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
            const targetUrl = `${isInPages ? '' : 'pages/'}sanpham.html?search=${encodeURIComponent(keyword)}`;
            window.location.href = targetUrl;
        }
    });
}

// Auto init on DOM ready
document.addEventListener('DOMContentLoaded', function() {
    updateCartCount();
    loadHotProducts();
    loadDiscountProducts();
    loadBestSellingProducts();
    initSearch();
    initFlashSale();
});
