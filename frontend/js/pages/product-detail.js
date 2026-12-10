/**
 * Product Detail Page Controller
 * Tải chi tiết sản phẩm và danh sách đánh giá từ Node.js REST API
 * Xử lý thêm vào giỏ hàng, mua ngay và gửi đánh giá
 */

let currentProduct = null;
let productDwellInterval = null;
let productDwellCleanup = null;

function getProductIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

/**
 * Tải thông tin chi tiết sản phẩm từ Backend
 */
async function loadProductDetail() {
    const productId = getProductIdFromURL();
    if (!productId) {
        window.location.href = 'sanpham.html';
        return;
    }

    try {
        const res = await ProductService.getById(productId);
        currentProduct = (res && (res.data || res.product || res)) || null;

        if (!currentProduct || !currentProduct.name) {
            alert('Không tìm thấy sản phẩm!');
            window.location.href = 'sanpham.html';
            return;
        }

        renderProductInfo(currentProduct);
        loadRelatedProducts(currentProduct);
        loadRecommendedAccessories(currentProduct);

        if (typeof PersonalizationService !== 'undefined' && typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            // 1. Ghi nhận đúng 1 lần click mở sản phẩm (viewCount +1)
            PersonalizationService.recordView(productId).catch(() => {});

            // 2. Đo chính xác thời gian xem thực tế (tính bằng giây, tách biệt hoàn toàn với số lần click)
            if (typeof productDwellCleanup === 'function') productDwellCleanup();
            if (productDwellInterval) clearInterval(productDwellInterval);

            let dwellAnchorMs = document.visibilityState === 'hidden' ? null : Date.now();
            let pendingDwellMs = 0;

            const flushDwellSeconds = (useKeepalive = false) => {
                if (dwellAnchorMs !== null) {
                    pendingDwellMs += Math.max(0, Date.now() - dwellAnchorMs);
                    dwellAnchorMs = document.visibilityState === 'hidden' ? null : Date.now();
                }
                const secs = Math.floor(pendingDwellMs / 1000);
                if (secs < 1 || !AuthService.isAuthenticated()) return;
                pendingDwellMs -= secs * 1000;

                if (useKeepalive && typeof API_CONFIG !== 'undefined' && typeof fetch === 'function') {
                    const token = localStorage.getItem(API_CONFIG.TOKEN_KEY);
                    if (token) {
                        fetch(`${API_CONFIG.BASE_URL}/personalization/history/${productId}`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({ dwellSeconds: secs }),
                            keepalive: true
                        }).catch(() => {});
                        return;
                    }
                }
                PersonalizationService.recordView(productId, { dwellSeconds: secs }).catch(() => {});
            };

            const onVisibilityChange = () => {
                if (document.visibilityState === 'hidden') {
                    flushDwellSeconds(true);
                    dwellAnchorMs = null;
                } else {
                    dwellAnchorMs = Date.now();
                }
            };

            const onPageHide = () => {
                flushDwellSeconds(true);
            };

            productDwellInterval = setInterval(() => flushDwellSeconds(false), 5000);
            document.addEventListener('visibilitychange', onVisibilityChange);
            window.addEventListener('pagehide', onPageHide);

            productDwellCleanup = () => {
                if (productDwellInterval) {
                    clearInterval(productDwellInterval);
                    productDwellInterval = null;
                }
                document.removeEventListener('visibilitychange', onVisibilityChange);
                window.removeEventListener('pagehide', onPageHide);
            };
        }
    } catch (err) {
        console.error('[loadProductDetail] Lỗi:', err);
        alert('Không thể kết nối đến máy chủ để lấy thông tin sản phẩm!');
    }
}

/**
 * Điền dữ liệu sản phẩm vào DOM
 */
function renderProductInfo(product) {
    document.title = `${product.name} - Thế Giới Di Động`;

    const breadcrumb = document.getElementById('productBreadcrumb');
    if (breadcrumb) breadcrumb.textContent = product.name;

    const titleEl = document.getElementById('productTitle');
    if (titleEl) titleEl.textContent = product.name;

    const normalizeImg = (imgUrl) => {
        if (!imgUrl) return 'https://via.placeholder.com/600x600?text=No+Image';
        if (imgUrl.startsWith('/uploads/')) {
            const backendOrigin = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
                ? API_CONFIG.BASE_URL.replace(/\/api\/?$/, '')
                : 'http://localhost:5000';
            return `${backendOrigin}${imgUrl}`;
        }
        return imgUrl;
    };

    const mainImage = document.getElementById('mainImage');
    if (mainImage) {
        mainImage.src = normalizeImg(product.image);
        mainImage.alt = product.name;
    }

    // Render danh sách ảnh thu nhỏ
    const thumbnails = document.querySelector('.image-thumbnails');
    if (thumbnails) {
        const rawImages = product.images && product.images.length > 0 ? product.images : [product.image, product.image, product.image];
        const images = rawImages.map(normalizeImg);
        thumbnails.innerHTML = images.slice(0, 4).map((img, idx) => `
            <img src="${img}" alt="${product.name} - ${idx + 1}" class="${idx === 0 ? 'active' : ''}" 
                 onclick="changeMainImage('${img}', this)" style="cursor: pointer; max-height: 70px; object-fit: contain;">
        `).join('');
    }

    // Kiểm tra trạng thái tồn kho & hiển thị sản phẩm
    const isOutOfStock = (product.stock !== undefined && Number(product.stock) <= 0) || product.isActive === false;
    const addCartBtn = document.querySelector('button[onclick*="addToCart"]');
    const qtyInput = document.getElementById('quantity');
    if (isOutOfStock) {
        if (addCartBtn) {
            addCartBtn.disabled = true;
            addCartBtn.className = 'btn btn-secondary btn-lg w-100';
            addCartBtn.innerHTML = '<i class="fas fa-ban me-1"></i> TẠM HẾT HÀNG';
        }
        if (qtyInput) qtyInput.disabled = true;

        if (titleEl && !titleEl.innerHTML.includes('Hết hàng')) {
            titleEl.innerHTML += ' <span class="badge bg-danger fs-6 align-middle ms-2">Hết hàng</span>';
        }
    } else if (addCartBtn) {
        addCartBtn.disabled = false;
        addCartBtn.className = 'btn btn-primary btn-lg w-100';
        addCartBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> THÊM VÀO GIỎ HÀNG';
        if (qtyInput && product.stock !== undefined) {
            const maxStock = Math.max(1, Number(product.stock));
            qtyInput.max = maxStock;
            qtyInput.onchange = () => {
                const val = parseInt(qtyInput.value, 10) || 1;
                if (val > maxStock) {
                    qtyInput.value = maxStock;
                    if (typeof showNotification === 'function') {
                        showNotification(`Sản phẩm "${product.name}" chỉ còn ${maxStock} sản phẩm trong kho!`, 'warning');
                    }
                } else if (val < 1) {
                    qtyInput.value = 1;
                }
            };
        }
    }

    // Giá bán & khuyến mãi (-10% đồng bộ với Admin)
    const priceNum = Number(product.price || 0);
    const oldPriceNum = Number(product.oldPrice || 0);
    const hasPromo = oldPriceNum > priceNum && priceNum > 0;
    const discountPct = hasPromo
        ? (Number(product.discount) > 0 ? Number(product.discount) : Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100))
        : 0;

    const priceEl = document.getElementById('productPrice');
    if (priceEl) priceEl.textContent = formatPrice(priceNum);

    const oldPriceEl = document.getElementById('oldPrice');
    if (oldPriceEl) {
        if (hasPromo) {
            oldPriceEl.textContent = formatPrice(oldPriceNum);
            oldPriceEl.style.display = 'inline';
        } else {
            oldPriceEl.textContent = '';
            oldPriceEl.style.display = 'none';
        }
    }

    const discountEl = document.getElementById('discount');
    if (discountEl) {
        if (hasPromo && discountPct > 0) {
            discountEl.textContent = `Giảm ${discountPct}%`;
            discountEl.style.display = 'inline-block';
        } else {
            discountEl.textContent = '';
            discountEl.style.display = 'none';
        }
    }

    // Bảng thông số kỹ thuật (Specs)
    const specsTable = document.getElementById('specsTable');
    if (specsTable) {
        let specs = product.specs || {};
        while (typeof specs === 'string') {
            try {
                specs = JSON.parse(specs);
            } catch (e) {
                specs = {};
                break;
            }
        }
        if (!specs || typeof specs !== 'object' || Array.isArray(specs)) {
            specs = {};
        }

        if (Object.keys(specs).length > 0) {
            specsTable.innerHTML = `
                <tbody>
                    ${Object.entries(specs).map(([key, val]) => `
                        <tr>
                            <td class="bg-light fw-bold" style="width: 35%;">${key}</td>
                            <td>${val}</td>
                        </tr>
                    `).join('')}
                </tbody>
            `;
        } else {
            specsTable.innerHTML = `
                <tbody>
                    <tr><td class="bg-light fw-bold" style="width: 35%;">Màn hình</td><td>${product.screen || '6.7 inch Super AMOLED'}</td></tr>
                    <tr><td class="bg-light fw-bold">Camera sau</td><td>${product.camera || '48MP, 12MP, 12MP'}</td></tr>
                    <tr><td class="bg-light fw-bold">CPU</td><td>${product.cpu || 'Chipset hiệu năng cao'}</td></tr>
                    <tr><td class="bg-light fw-bold">RAM</td><td>${product.ram ? product.ram + ' GB' : '8 GB'}</td></tr>
                    <tr><td class="bg-light fw-bold">Bộ nhớ trong</td><td>${product.storage ? product.storage + ' GB' : '256 GB'}</td></tr>
                    <tr><td class="bg-light fw-bold">Dung lượng Pin</td><td>${product.battery ? product.battery + ' mAh' : '5000 mAh'}</td></tr>
                </tbody>
            `;
        }
    }

    // Mô tả sản phẩm
    const descEl = document.getElementById('productDescription');
    if (descEl) {
        descEl.innerHTML = product.description 
            ? `<p class="lead">${product.description}</p>`
            : `<p class="text-muted">Thông tin mô tả chi tiết đang được cập nhật...</p>`;
    }
}

function changeMainImage(src, element) {
    const mainImage = document.getElementById('mainImage');
    if (mainImage) mainImage.src = src;

    document.querySelectorAll('.image-thumbnails img').forEach(img => img.classList.remove('active'));
    if (element) element.classList.add('active');
}

/**
 * Tải các sản phẩm tương tự
 */
async function loadRelatedProducts(product) {
    const container = document.getElementById('relatedProducts');
    if (!container) return;

    try {
        const res = await ProductService.getAll({ brand: product.brand, limit: 4 });
        const list = (res && (res.data || res.products || res)) || [];
        const related = list.filter(p => (p.id || p._id) != (product.id || product._id)).slice(0, 4);

        if (related.length > 0) {
            container.innerHTML = related.map(p => renderProductCardWithoutBadges(p)).join('');
        } else {
            container.innerHTML = '<div class="col-12 text-muted">Không có sản phẩm tương tự</div>';
        }
    } catch (e) {
        console.warn('Lỗi tải sản phẩm tương tự:', e.message);
    }
}

/**
 * Tải danh sách Phụ kiện liên quan / Mua kèm tương thích với sản phẩm đang xem
 */
async function loadRecommendedAccessories(product) {
    const section = document.getElementById('recommendedAccessories');
    if (!section || !product) return;

    try {
        const res = await ProductService.getAllAccessories();
        const allAccessories = (res && (res.data || res.accessories || (Array.isArray(res) ? res : []))) || [];
        if (allAccessories.length === 0) {
            section.innerHTML = '';
            return;
        }

        const brandLower = String(product.brand || '').toLowerCase();
        const prodNameLower = String(product.name || '').toLowerCase();
        const targetBrandKey = (brandLower === 'apple' || prodNameLower.includes('iphone'))
            ? 'apple'
            : (brandLower === 'samsung' || prodNameLower.includes('galaxy'))
                ? 'samsung'
                : brandLower;

        const brandPatterns = [
            { key: 'apple', pattern: /\b(apple|iphone|airpods|magsafe|lightning|mfi)\b/i },
            { key: 'samsung', pattern: /\b(samsung|galaxy|buds\s?3|super fast charging)\b/i },
            { key: 'xiaomi', pattern: /\b(xiaomi|redmi|poco)\b/i },
            { key: 'oppo', pattern: /\b(oppo|enco|reno)\b/i },
            { key: 'vivo', pattern: /\b(vivo|iqoo)\b/i },
            { key: 'realme', pattern: /\brealme\b/i }
        ];

        // Chấm điểm mức độ tương thích nghiêm ngặt: Hãng nào tương thích đúng hãng đó + phụ kiện Dùng chung
        const scored = allAccessories.map(acc => {
            const accText = `${acc.name || ''} ${acc.brand || ''} ${acc.compatible || ''}`;
            const isUniversal = /dùng chung|đa hãng|universal/i.test(String(acc.compatible || ''));
            const accBrandKeys = brandPatterns.filter(r => r.pattern.test(accText)).map(r => r.key);

            let score = 0;
            if (targetBrandKey && accBrandKeys.includes(targetBrandKey)) {
                score = 20;
            } else if (accBrandKeys.length > 0 && !isUniversal) {
                // Phụ kiện độc quyền của hãng khác -> loại bỏ hẳn
                score = -100;
            } else if (isUniversal || accBrandKeys.length === 0) {
                score = 8;
            }

            return { acc, score };
        }).filter(item => item.score > 0);

        scored.sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return Number(b.acc?.rating || 0) - Number(a.acc?.rating || 0);
        });
        const topAccessories = scored.slice(0, 4).map(item => item.acc);

        section.className = 'py-4 bg-light border-top';
        section.innerHTML = `
            <div class="container">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                    <div>
                        <h4 class="mb-1 fw-bold">
                            <i class="fas fa-headphones-alt text-primary me-2"></i>Phụ kiện liên quan & Mua kèm
                        </h4>
                        <p class="text-muted small mb-0">Gợi ý phụ kiện chính hãng tương thích tốt nhất với <strong>${product.name}</strong></p>
                    </div>
                    <a href="sanpham.html#accessoriesCatalogSection" class="btn btn-sm btn-outline-primary fw-semibold">
                        Xem tất cả phụ kiện <i class="fas fa-arrow-right ms-1"></i>
                    </a>
                </div>
                <div class="row g-3">
                    ${topAccessories.map(a => renderAccessoryCard(a)).join('')}
                </div>
            </div>
        `;
    } catch (e) {
        console.warn('Lỗi tải phụ kiện liên quan:', e.message);
    }
}

// Điều chỉnh số lượng sản phẩm trên trang chi tiết
function getMaxAvailableStock() {
    if (currentProduct && currentProduct.stock !== undefined && currentProduct.stock !== null) {
        return Math.max(0, Number(currentProduct.stock));
    }
    return 99;
}

function decreaseQuantity() {
    const qtyInput = document.getElementById('quantity');
    if (!qtyInput) return;
    const currentVal = parseInt(qtyInput.value, 10) || 1;
    qtyInput.value = Math.max(1, currentVal - 1);
}

function increaseQuantity() {
    const qtyInput = document.getElementById('quantity');
    if (!qtyInput) return;
    const currentVal = parseInt(qtyInput.value, 10) || 1;
    const maxStock = getMaxAvailableStock();
    if (maxStock <= 0) {
        if (typeof showNotification === 'function') {
            showNotification('Sản phẩm này hiện tại đã hết hàng!', 'warning');
        }
        return;
    }
    if (currentVal >= maxStock) {
        qtyInput.value = maxStock;
        if (typeof showNotification === 'function') {
            showNotification(`Sản phẩm chỉ còn ${maxStock} chiếc trong kho!`, 'warning');
        }
        return;
    }
    qtyInput.value = currentVal + 1;
}

// Thêm vào giỏ hàng
async function addCurrentToCart() {
    const productId = (currentProduct && (currentProduct.id || currentProduct._id)) || getProductIdFromURL();
    if (!productId) {
        if (typeof showNotification === 'function') {
            showNotification('Không tìm thấy thông tin sản phẩm!', 'error');
        }
        return false;
    }
    const qtyInput = document.getElementById('quantity');
    const qty = Math.max(1, parseInt(qtyInput ? qtyInput.value : 1, 10) || 1);
    if (qtyInput) qtyInput.value = qty;

    return await addToCart(productId, qty);
}

// Mua ngay -> thêm vào giỏ và chuyển sang giỏ hàng / checkout
async function buyNow() {
    if (!currentProduct) return;
    const added = await addCurrentToCart();
    if (added) {
        window.location.href = 'giohang.html';
    }
}

document.addEventListener('DOMContentLoaded', function() {
    loadProductDetail();

    const qtyInput = document.getElementById('quantity');
    if (qtyInput) {
        qtyInput.addEventListener('change', () => {
            const maxStock = getMaxAvailableStock();
            let val = parseInt(qtyInput.value, 10) || 1;
            if (val < 1) val = 1;
            if (maxStock > 0 && val > maxStock) {
                val = maxStock;
                if (typeof showNotification === 'function') {
                    showNotification(`Sản phẩm chỉ còn ${maxStock} chiếc trong kho!`, 'warning');
                }
            }
            qtyInput.value = val;
        });
    }
});
