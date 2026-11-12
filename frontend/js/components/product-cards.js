/**
 * Product Card & Accessory Card Components
 * Chứa các hàm render thẻ sản phẩm và phụ kiện tái sử dụng
 */

function getCardPagePath(page) {
    const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
    if (page === 'index.html') {
        return isInPages ? '../index.html' : 'index.html';
    }
    return isInPages ? page : `pages/${page}`;
}

function formatProductImageUrl(imgUrl) {
    if (!imgUrl) return 'https://via.placeholder.com/300x300?text=No+Image';
    if (imgUrl.startsWith('/uploads/')) {
        const backendOrigin = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
            ? API_CONFIG.BASE_URL.replace(/\/api\/?$/, '')
            : 'http://localhost:5000';
        return `${backendOrigin}${imgUrl}`;
    }
    return imgUrl;
}

// ==================== RENDER PRODUCT CARD ====================
function renderProductCard(product) {
    if (!product) return '';
    const id = product.id || product._id;
    const detailUrl = `${getCardPagePath('chitiet.html')}?id=${id}`;
    const imgUrl = formatProductImageUrl(product.image);
    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card">
                ${product.discount > 0 ? `<span class="badge bg-danger product-badge">-${product.discount}%</span>` : ''}
                <a href="${detailUrl}">
                    <img src="${imgUrl}" class="card-img-top" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300x300?text=Error+Loading'">
                </a>
                <div class="card-body">
                    <h5 class="card-title">
                        <a href="${detailUrl}" class="text-decoration-none text-dark">${product.name}</a>
                    </h5>
                    <div class="product-rating mb-2">
                        ${renderStars(product.rating || 5)}
                    </div>
                    <div class="product-price">
                        <span class="price-current">${formatPrice(product.price)}</span>
                        ${product.oldPrice ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>` : ''}
                    </div>
                    <button class="btn btn-primary btn-sm w-100 mt-3" onclick="addToCart('${id}')">
                        <i class="fas fa-cart-plus"></i> Thêm vào giỏ
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ==================== RENDER PRODUCT CARD WITHOUT BADGES ====================
function renderProductCardWithoutBadges(product) {
    if (!product) return '';
    const id = product.id || product._id;
    const detailUrl = `${getCardPagePath('chitiet.html')}?id=${id}`;
    const imgUrl = formatProductImageUrl(product.image);
    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card">
                <a href="${detailUrl}">
                    <img src="${imgUrl}" class="card-img-top" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300x300?text=Error+Loading'">
                </a>
                <div class="card-body">
                    <h5 class="card-title">
                        <a href="${detailUrl}" class="text-decoration-none text-dark">${product.name}</a>
                    </h5>
                    <div class="product-rating mb-2">
                        ${renderStars(product.rating || 5)}
                    </div>
                    <div class="product-price">
                        <span class="price-current">${formatPrice(product.price)}</span>
                        ${product.oldPrice ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>` : ''}
                    </div>
                    <button class="btn btn-primary btn-sm w-100 mt-3" onclick="addToCart('${id}')">
                        <i class="fas fa-cart-plus"></i> Thêm vào giỏ
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ==================== RENDER ACCESSORY CARD ====================
function renderAccessoryCard(accessory) {
    if (!accessory) return '';
    const id = accessory.id || accessory._id;
    const detailUrl = `${getCardPagePath('chitiet-phukien.html')}?id=${id}`;
    const imgUrl = formatProductImageUrl(accessory.image);
    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card h-100">
                ${accessory.discount > 0 ? `<span class="badge bg-danger product-badge">-${accessory.discount}%</span>` : ''}
                <a href="${detailUrl}">
                    <img src="${imgUrl}" class="card-img-top" alt="${accessory.name}" onerror="this.src='https://via.placeholder.com/300x300?text=Error+Loading'">
                </a>
                <div class="card-body d-flex flex-column">
                    <span class="badge bg-secondary mb-2 align-self-start">${accessory.type || 'Phụ kiện'}</span>
                    <h6 class="card-title flex-grow-1">
                        <a href="${detailUrl}" class="text-decoration-none text-dark">${accessory.name}</a>
                    </h6>
                    <div class="product-price mb-2">
                        <span class="price-current">${formatPrice(accessory.price)}</span>
                        ${accessory.oldPrice ? `<span class="price-old">${formatPrice(accessory.oldPrice)}</span>` : ''}
                    </div>
                    <button class="btn btn-primary btn-sm w-100" onclick="addAccessoryToCart('${id}')">
                        <i class="fas fa-cart-plus"></i> Thêm vào giỏ
                    </button>
                </div>
            </div>
        </div>
    `;
}
