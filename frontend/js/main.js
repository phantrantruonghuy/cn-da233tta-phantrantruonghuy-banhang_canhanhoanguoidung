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
    const num = Number(price);
    if (!Number.isFinite(num)) return '0₫';
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(num);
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

window.userWishlistIds = window.userWishlistIds || new Set();

function updateWishlistButtonUI(btn, isLiked) {
    if (!btn) return;
    btn.setAttribute('data-wishlisted', isLiked ? 'true' : 'false');
    btn.setAttribute('title', isLiked ? 'Bỏ yêu thích' : 'Thêm vào yêu thích');
    btn.style.backgroundColor = isLiked ? '#fff5f5' : '#ffffff';
    btn.style.border = isLiked ? '1px solid #feb2b2' : '1px solid #e2e8f0';

    const icon = btn.querySelector('i');
    if (icon) {
        icon.className = isLiked ? 'fas fa-heart text-danger' : 'far fa-heart text-secondary';
    }
}

async function syncUserWishlistIds() {
    if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated() || typeof PersonalizationService === 'undefined') {
        window.userWishlistIds = new Set();
        return window.userWishlistIds;
    }

    try {
        const res = await PersonalizationService.getWishlist();
        const items = (res && (res.data || res.wishlist || (Array.isArray(res) ? res : []))) || [];
        window.userWishlistIds = new Set(
            items.map(item => Number(item.id || item.productId || item._id)).filter(Boolean)
        );

        document.querySelectorAll('.wishlist-toggle-btn[data-product-id]').forEach(btn => {
            const pid = Number(btn.getAttribute('data-product-id'));
            updateWishlistButtonUI(btn, window.userWishlistIds.has(pid));
        });
    } catch (err) {
        console.warn('[syncUserWishlistIds] Không thể đồng bộ danh sách yêu thích:', err.message);
    }

    return window.userWishlistIds;
}

async function toggleProductWishlist(productId, btnEl, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
        showNotification('Vui lòng đăng nhập để thêm sản phẩm vào danh sách yêu thích!', 'warning');
        return false;
    }

    if (typeof PersonalizationService === 'undefined') {
        showNotification('Dịch vụ yêu thích chưa sẵn sàng!', 'error');
        return false;
    }

    try {
        const res = await PersonalizationService.toggleWishlist(productId);
        const data = (res && res.data) || res || {};
        const isWishlisted = Boolean(data.wishlisted);
        const numericId = Number(productId);

        if (isWishlisted) {
            window.userWishlistIds.add(numericId);
        } else {
            window.userWishlistIds.delete(numericId);
        }

        document.querySelectorAll(`.wishlist-toggle-btn[data-product-id="${productId}"]`).forEach(btn => {
            updateWishlistButtonUI(btn, isWishlisted);
            btn.style.transform = 'scale(1.22)';
            setTimeout(() => {
                btn.style.transform = 'scale(1)';
            }, 180);
        });

        const msg = res?.message || data?.message || (isWishlisted ? 'Đã thêm vào danh sách yêu thích!' : 'Đã xóa khỏi danh sách yêu thích!');
        showNotification(msg, isWishlisted ? 'success' : 'info');

        if (typeof loadUserWishlist === 'function' && document.getElementById('wishlistProductsList')) {
            loadUserWishlist();
        }
        return isWishlisted;
    } catch (err) {
        showNotification(err.message || 'Không thể cập nhật danh sách yêu thích', 'error');
        return false;
    }
}

function getRecommendationFilterBadgeMeta(source) {
    const key = String(source || '').toLowerCase();
    if (key === 'collaborative') {
        return {
            label: 'Lọc cộng tác',
            icon: 'fa-users',
            cls: 'bg-success text-white',
            title: 'Gợi ý từ Lọc cộng tác (User-Based Cosine Similarity)'
        };
    }
    if (key === 'content') {
        return {
            label: 'Lọc nội dung',
            icon: 'fa-bullseye',
            cls: 'bg-primary text-white',
            title: 'Gợi ý từ Lọc nội dung (Content-Based Filtering)'
        };
    }
    if (key === 'popularity') {
        return {
            label: 'Độ phổ biến',
            icon: 'fa-fire-alt',
            cls: 'bg-warning text-dark',
            title: 'Gợi ý từ Lọc độ phổ biến (Popularity-Based)'
        };
    }
    return null;
}

function renderRecommendationFilterBadges(product, { showAllSources = false } = {}) {
    if (!product) return '';
    const rawSources = Array.isArray(product.recommendationSources) && product.recommendationSources.length > 0
        ? product.recommendationSources
        : (product.recommendationSource && product.recommendationSource !== 'hybrid' ? [product.recommendationSource] : []);

    const isHybrid = product.recommendationSource === 'hybrid' || rawSources.length > 1 || Boolean(product.hybridScore);
    if (!isHybrid && rawSources.length === 0) return '';

    const parts = [];
    if (isHybrid) {
        const scoreTag = product.hybridScore ? ` ${product.hybridScore}%` : '';
        parts.push(`<span class="badge bg-dark text-warning me-1 mb-1" title="Phương pháp Kết hợp có trọng số (Weighted Hybrid)" style="font-size: 0.72rem;"><i class="fas fa-layer-group me-1"></i>Hybrid${scoreTag}</span>`);
    }

    const sourcesToShow = showAllSources ? rawSources : rawSources;
    sourcesToShow.forEach(src => {
        const meta = getRecommendationFilterBadgeMeta(src);
        if (meta) {
            parts.push(`<span class="badge ${meta.cls} me-1 mb-1" title="${meta.title}" style="font-size: 0.70rem;"><i class="fas ${meta.icon} me-1"></i>${meta.label}</span>`);
        }
    });

    return parts.length > 0 ? `<div class="mb-2 d-flex flex-wrap align-items-center">${parts.join('')}</div>` : '';
}

function getPromoDisplayMeta(item) {
    const price = Number(item?.price || 0);
    const oldPrice = Number(item?.oldPrice || 0);
    const hasPromo = oldPrice > price && price > 0;
    const discountPct = hasPromo
        ? (Number(item?.discount) > 0 ? Number(item.discount) : Math.round(((oldPrice - price) / oldPrice) * 100))
        : 0;
    return { price, oldPrice, hasPromo, discountPct };
}

function renderProductCard(product) {
    if (!product) return '';
    const pid = product.id || product._id;
    const detailUrl = `${getCardPagePath('chitiet.html')}?id=${pid}`;
    const isLiked = window.userWishlistIds instanceof Set && window.userWishlistIds.has(Number(pid));
    const filterBadgesHtml = renderRecommendationFilterBadges(product, { showAllSources: true });
    const promo = getPromoDisplayMeta(product);

    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card h-100 shadow-sm border-0 position-relative">
                ${promo.hasPromo && promo.discountPct > 0 ? `<span class="badge bg-danger product-badge position-absolute top-0 start-0 m-2" style="z-index: 2;">-${promo.discountPct}%</span>` : ''}
                <button type="button"
                        class="btn btn-sm wishlist-toggle-btn position-absolute top-0 end-0 m-2 rounded-circle shadow-sm d-flex align-items-center justify-content-center p-0"
                        data-product-id="${pid}"
                        data-wishlisted="${isLiked ? 'true' : 'false'}"
                        title="${isLiked ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}"
                        onclick="toggleProductWishlist('${pid}', this, event)"
                        style="width: 32px; height: 32px; z-index: 3; background-color: ${isLiked ? '#fff5f5' : '#ffffff'}; border: 1px solid ${isLiked ? '#feb2b2' : '#e2e8f0'}; transition: transform 0.18s ease, background-color 0.18s ease;">
                    <i class="${isLiked ? 'fas fa-heart text-danger' : 'far fa-heart text-secondary'}" style="font-size: 0.9rem;"></i>
                </button>
                <a href="${detailUrl}" class="text-center p-3 mt-2">
                    <img src="${product.image}" class="card-img-top img-fluid" alt="${product.name}" style="max-height: 200px; object-fit: contain;">
                </a>
                <div class="card-body d-flex flex-column justify-content-between">
                    <div>
                        ${filterBadgesHtml}
                        <h6 class="card-title">
                            <a href="${detailUrl}" class="text-decoration-none text-dark fw-bold line-clamp-2">${product.name}</a>
                        </h6>
                        <div class="product-rating mb-2">
                            ${renderStars(product.rating || 5)}
                        </div>
                    </div>
                    <div>
                        <div class="product-price mb-3">
                            <span class="price-current text-danger fw-bold fs-5">${formatPrice(promo.price)}</span>
                            ${promo.hasPromo ? `<small class="price-old text-muted text-decoration-line-through ms-2">${formatPrice(promo.oldPrice)}</small>` : ''}
                        </div>
                        <button class="btn btn-primary btn-sm w-100" onclick="addToCart('${pid}')">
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
    const pid = product.id || product._id;
    const detailUrl = `${getCardPagePath('chitiet.html')}?id=${pid}`;
    const isLiked = window.userWishlistIds instanceof Set && window.userWishlistIds.has(Number(pid));
    const promo = getPromoDisplayMeta(product);

    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card h-100 shadow-sm border-0 position-relative">
                ${promo.hasPromo && promo.discountPct > 0 ? `<span class="badge bg-danger product-badge position-absolute top-0 start-0 m-2" style="z-index: 2;">-${promo.discountPct}%</span>` : ''}
                <button type="button"
                        class="btn btn-sm wishlist-toggle-btn position-absolute top-0 end-0 m-2 rounded-circle shadow-sm d-flex align-items-center justify-content-center p-0"
                        data-product-id="${pid}"
                        data-wishlisted="${isLiked ? 'true' : 'false'}"
                        title="${isLiked ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}"
                        onclick="toggleProductWishlist('${pid}', this, event)"
                        style="width: 32px; height: 32px; z-index: 3; background-color: ${isLiked ? '#fff5f5' : '#ffffff'}; border: 1px solid ${isLiked ? '#feb2b2' : '#e2e8f0'}; transition: transform 0.18s ease, background-color 0.18s ease;">
                    <i class="${isLiked ? 'fas fa-heart text-danger' : 'far fa-heart text-secondary'}" style="font-size: 0.9rem;"></i>
                </button>
                <a href="${detailUrl}" class="text-center p-3 mt-2">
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
                            <span class="price-current text-danger fw-bold fs-5">${formatPrice(promo.price)}</span>
                            ${promo.hasPromo ? `<small class="price-old text-muted text-decoration-line-through ms-2">${formatPrice(promo.oldPrice)}</small>` : ''}
                        </div>
                        <button class="btn btn-primary btn-sm w-100" onclick="addToCart('${pid}')">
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
    const aid = accessory.id || accessory._id;
    const detailUrl = `${getCardPagePath('chitiet-phukien.html')}?id=${aid}`;
    const typeMap = {
        case: 'Ốp lưng',
        charger: 'Củ sạc',
        cable: 'Cáp sạc',
        earphone: 'Tai nghe',
        'screen-protector': 'Miếng dán màn hình',
        powerbank: 'Pin dự phòng',
        holder: 'Giá đỡ',
        other: 'Phụ kiện'
    };
    const typeLabel = typeMap[accessory.type] || accessory.type || 'Phụ kiện';
    const compatibleText = accessory.compatible || (/iphone|airpods|magsafe/i.test(accessory.name) ? 'iPhone' : /samsung|galaxy/i.test(accessory.name) ? 'Samsung' : 'Đa năng (iPhone, Samsung, Xiaomi, OPPO)');
    const promo = getPromoDisplayMeta(accessory);

    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card h-100 shadow-sm border-0 position-relative">
                ${promo.hasPromo && promo.discountPct > 0 ? `<span class="badge bg-danger product-badge position-absolute top-0 start-0 m-2" style="z-index: 2;">-${promo.discountPct}%</span>` : ''}
                <span class="badge bg-primary-subtle text-primary border border-primary-subtle position-absolute top-0 end-0 m-2" style="z-index: 2; font-size: 0.72rem;">${typeLabel}</span>
                <a href="${detailUrl}" class="text-center p-3 mt-2">
                    <img src="${accessory.image}" class="card-img-top img-fluid" alt="${accessory.name}" style="max-height: 190px; object-fit: contain;">
                </a>
                <div class="card-body d-flex flex-column justify-content-between pt-2">
                    <div>
                        <h6 class="card-title mb-1">
                            <a href="${detailUrl}" class="text-decoration-none text-dark fw-bold line-clamp-2">${accessory.name}</a>
                        </h6>
                        <div class="small text-muted mb-2 text-truncate" title="Tương thích: ${compatibleText}">
                            <i class="fas fa-check-circle text-success me-1"></i>Tương thích: ${compatibleText}
                        </div>
                        <div class="product-rating mb-2">
                            ${renderStars(accessory.rating || 5)}
                        </div>
                    </div>
                    <div>
                        <div class="product-price mb-3">
                            <span class="price-current text-danger fw-bold fs-5">${formatPrice(promo.price)}</span>
                            ${promo.hasPromo ? `<small class="price-old text-muted text-decoration-line-through ms-2">${formatPrice(promo.oldPrice)}</small>` : ''}
                        </div>
                        <button class="btn btn-primary btn-sm w-100" onclick="addAccessoryToCart('${aid}')">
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

        if ((product.stock !== undefined && Number(product.stock) <= 0) || product.isActive === false) {
            showNotification('Sản phẩm này hiện tại đã hết hàng!', 'warning');
            return false;
        }

        const requestedQty = Math.max(1, parseInt(quantity, 10) || 1);
        if (product.stock !== undefined && requestedQty > Number(product.stock)) {
            showNotification(`Sản phẩm "${product.name}" chỉ còn ${product.stock} sản phẩm trong kho!`, 'warning');
            return false;
        }

        if (typeof CartService !== 'undefined') {
            await CartService.addItem(product, requestedQty);
            showNotification(`Đã thêm "${product.name}" vào giỏ hàng!`, 'success');
            return true;
        }
    } catch (err) {
        showNotification(err.message || 'Không thể thêm vào giỏ hàng', err && err.status === 400 ? 'warning' : 'error');
    }
    return false;
}

async function addAccessoryToCart(accessoryId, quantity = 1) {
    if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
        showNotification('Vui lòng đăng nhập mới được thêm vào giỏ hàng!', 'warning');
        return false;
    }

    try {
        let accessory = null;
        if (typeof ProductService !== 'undefined') {
            const res = await ProductService.getAccessoryById(accessoryId);
            if (res && res.data) accessory = res.data;
            else if (res && res.id) accessory = res;
        }

        if (!accessory) {
            showNotification('Không tìm thấy thông tin phụ kiện!', 'error');
            return false;
        }

        if ((accessory.stock !== undefined && Number(accessory.stock) <= 0) || accessory.isActive === false) {
            showNotification('Phụ kiện này hiện tại đã hết hàng!', 'warning');
            return false;
        }

        if (typeof CartService !== 'undefined') {
            await CartService.addItem({
                ...accessory,
                id: `acc_${accessory.id || accessory._id}`,
                productId: null
            }, quantity);
            showNotification(`Đã thêm phụ kiện "${accessory.name}" vào giỏ hàng!`, 'success');
            return true;
        }
    } catch (err) {
        showNotification(err.message || 'Không thể thêm phụ kiện vào giỏ hàng', 'error');
    }
    return false;
}

function updateCartCount() {
    if (typeof CartService !== 'undefined') {
        CartService.syncCartCount();
    }
}

// ==================== 4. HOME PAGE REST LOADERS ====================

async function getExcludedPersonalizedIds() {
    if (window.personalizedProductIdsReady) {
        try {
            await Promise.race([
                window.personalizedProductIdsReady,
                new Promise(resolve => setTimeout(resolve, 4000))
            ]);
        } catch (e) {
            // ignore
        }
    }
    return window.personalizedProductIds instanceof Set ? window.personalizedProductIds : new Set();
}

function deduplicateAndPromoteProducts(list = [], excludedSet = new Set(), targetCount = 8) {
    const picked = [];
    const seen = new Set();
    for (const item of (Array.isArray(list) ? list : [])) {
        const pid = Number(item?.id || item?._id);
        if (!pid || excludedSet.has(pid) || seen.has(pid)) continue;
        seen.add(pid);
        picked.push(item);
        if (picked.length >= targetCount) break;
    }
    return picked;
}

async function loadHotProducts() {
    const container = document.getElementById('hotProducts');
    if (!container) return;

    try {
        container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
        const [res, excludedIds] = await Promise.all([
            ProductService.getHotProducts(24),
            getExcludedPersonalizedIds()
        ]);
        const rawList = (res && (res.data || res.products || res)) || [];
        let list = deduplicateAndPromoteProducts(rawList, excludedIds, 8);
        if (list.length < 8) {
            const fallbackRes = await ProductService.getAll({ limit: 42, sort: 'rating-desc' }).catch(() => null);
            const fallbackList = (fallbackRes && (fallbackRes.data || fallbackRes.products || fallbackRes)) || [];
            list = deduplicateAndPromoteProducts([...list, ...fallbackList], excludedIds, 8);
        }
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
    const accWrapper = document.getElementById('discountAccessoriesWrapper');
    const accContainer = document.getElementById('discountAccessories');
    if (!container) return;

    try {
        container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-success" role="status"></div></div>';
        const [prodRes, accRes] = await Promise.all([
            ProductService.getDiscountProducts(24).catch(() => null),
            ProductService.getAllAccessories({ discount: true }).catch(() => null)
        ]);

        const rawProducts = (prodRes && (prodRes.data || prodRes.products || (Array.isArray(prodRes) ? prodRes : []))) || [];
        const promoProducts = rawProducts
            .filter(p => getPromoDisplayMeta(p).hasPromo)
            .slice(0, 8);

        const rawAccessories = (accRes && (accRes.data || accRes.accessories || (Array.isArray(accRes) ? accRes : []))) || [];
        const promoAccessories = rawAccessories
            .filter(a => getPromoDisplayMeta(a).hasPromo)
            .slice(0, 8);

        if (promoAccessories.length > 0 && accWrapper && accContainer) {
            accWrapper.classList.remove('d-none');
            accContainer.innerHTML = promoAccessories.map(a => renderAccessoryCard(a)).join('');
        } else if (accWrapper && accContainer) {
            accWrapper.classList.add('d-none');
            accContainer.innerHTML = '';
        }

        if (promoProducts.length > 0) {
            container.innerHTML = promoProducts.map(p => renderProductCardWithoutBadges(p)).join('');
        } else if (promoAccessories.length > 0) {
            container.innerHTML = '';
        } else {
            container.innerHTML = '<div class="col-12 text-center text-muted py-4">Chưa có sản phẩm nào đang mở khuyến mãi -10%</div>';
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
        const [res, excludedIds] = await Promise.all([
            ProductService.getBestSellingProducts(24),
            getExcludedPersonalizedIds()
        ]);
        const rawList = (res && (res.data || res.products || res)) || [];
        let list = deduplicateAndPromoteProducts(rawList, excludedIds, 8);
        if (list.length < 8) {
            const fallbackRes = await ProductService.getAll({ limit: 42, sort: 'rating-desc' }).catch(() => null);
            const fallbackList = (fallbackRes && (fallbackRes.data || fallbackRes.products || fallbackRes)) || [];
            list = deduplicateAndPromoteProducts([...list, ...fallbackList], excludedIds, 8);
        }
        if (Array.isArray(list) && list.length > 0) {
            container.innerHTML = list.map(p => renderProductCardWithoutBadges(p)).join('');
        } else {
            container.innerHTML = '<div class="col-12 text-center text-muted py-4">Chưa có sản phẩm bán chạy</div>';
        }
    } catch (err) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-4">Đang kết nối tới máy chủ...</div>';
    }
}

if (typeof window !== 'undefined') {
    window.reloadHomeCatalogSections = function () {
        loadHotProducts();
        loadDiscountProducts();
        loadBestSellingProducts();
    };
}

async function loadHomeAccessories() {
    const container = document.getElementById('homeAccessories');
    if (!container) return;

    try {
        container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
        const res = await ProductService.getAllAccessories();
        const list = (res && (res.data || res.accessories || (Array.isArray(res) ? res : []))) || [];
        if (Array.isArray(list) && list.length > 0) {
            container.innerHTML = list.slice(0, 8).map(a => renderAccessoryCard(a)).join('');
        } else {
            container.innerHTML = '<div class="col-12 text-center text-muted py-4">Chưa có phụ kiện nào</div>';
        }
    } catch (err) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-4">Đang kết nối tới máy chủ phụ kiện...</div>';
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
document.addEventListener('DOMContentLoaded', async function() {
    updateCartCount();
    initSearch();
    initFlashSale();
    await syncUserWishlistIds();
    loadHotProducts();
    loadDiscountProducts();
    loadBestSellingProducts();
    loadHomeAccessories();
});
