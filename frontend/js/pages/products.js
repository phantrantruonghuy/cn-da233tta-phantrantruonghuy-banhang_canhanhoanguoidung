/**
 * Products Page Controller
 * Truy vấn danh sách sản phẩm trực tiếp từ Node.js REST API
 * Hỗ trợ tìm kiếm, lọc đa tiêu chí (giá, hãng, RAM, ROM, màn hình, pin),
 * sắp xếp/lọc cá nhân hóa Weighted Hybrid AI và ưu tiên phụ kiện tương thích theo hãng.
 */

let currentPage = 1;
const limit = 12;
let totalProducts = 0;
let currentAiFilter = 'all';
let aiRecommendationMeta = null;
let hasInitializedDefaultSort = false;
let currentAccessoryType = 'all';

/**
 * Thu thập toàn bộ các giá trị bộ lọc từ DOM & URL
 */
function getActiveFilters() {
    const filters = {
        page: currentPage,
        limit: limit
    };

    // Tìm kiếm từ input trang sản phẩm hoặc URL
    const searchInput = document.getElementById('pageSearchInput') || document.getElementById('searchInput');
    const urlParams = new URLSearchParams(window.location.search);
    const searchParam = urlParams.get('search');

    if (searchInput && searchInput.value.trim()) {
        filters.search = searchInput.value.trim();
    } else if (searchParam) {
        filters.search = searchParam;
        if (searchInput) searchInput.value = searchParam;
    }

    // Giá tùy chỉnh
    const minPriceInput = document.getElementById('minPrice');
    const maxPriceInput = document.getElementById('maxPrice');
    if (minPriceInput && minPriceInput.value) filters.minPrice = Number(minPriceInput.value);
    if (maxPriceInput && maxPriceInput.value) filters.maxPrice = Number(maxPriceInput.value);

    // Khoảng giá radio (nếu chưa nhập min/max tùy chỉnh)
    if (!filters.minPrice && !filters.maxPrice) {
        const checkedPrice = document.querySelector('input[name="price"]:checked');
        if (checkedPrice) {
            const [min, max] = checkedPrice.value.split('-');
            if (min) filters.minPrice = Number(min) * 1000000;
            if (max) filters.maxPrice = Number(max) * 1000000;
        }
    }

    // Thương hiệu
    const checkedBrand = document.querySelector('input[name="brand"]:checked');
    if (checkedBrand) {
        filters.brand = checkedBrand.value;
    } else if (urlParams.get('brand')) {
        filters.brand = urlParams.get('brand');
        const radio = document.querySelector(`input[name="brand"][value="${filters.brand}"]`);
        if (radio) radio.checked = true;
    }

    // RAM
    const checkedRam = document.querySelector('input[name="ram"]:checked');
    if (checkedRam) filters.ram = checkedRam.value;

    // Bộ nhớ trong (Storage)
    const checkedStorage = document.querySelector('input[name="storage"]:checked');
    if (checkedStorage) filters.storage = checkedStorage.value;

    // Kích thước màn hình
    const checkedScreen = document.querySelector('input[name="screen"]:checked');
    if (checkedScreen) filters.screen = checkedScreen.value;

    // Dung lượng pin
    const checkedBattery = document.querySelector('input[name="battery"]:checked');
    if (checkedBattery) filters.battery = checkedBattery.value;

    // Sắp xếp
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect && sortSelect.value) {
        filters.sort = sortSelect.value;
    }

    // Lọc sản phẩm khuyến mãi (-10%) khi bấm từ Trang chủ (?discount=true hoặc ?promo=flash)
    if (urlParams.get('discount') === 'true' || urlParams.get('promo') === 'flash') {
        filters.discount = true;
    }

    return filters;
}

function parseSpecsObject(specs) {
    if (!specs) return {};
    if (typeof specs === 'object') return specs;
    try {
        return JSON.parse(specs) || {};
    } catch (e) {
        return {};
    }
}

function normalizeSearchQuery(rawSearch) {
    return String(rawSearch || '')
        .trim()
        .replace(/\bip\s*(\d+)/gi, 'iPhone $1')
        .replace(/\bip\b/gi, 'iPhone')
        .replace(/\bss\s*([a-z\d]+)/gi, 'Samsung $1')
        .replace(/\bss\b/gi, 'Samsung')
        .toLowerCase();
}

/**
 * Kiểm tra 1 sản phẩm có thỏa mãn các điều kiện bộ lọc Sidebar hay không
 * (giúp kết hợp mượt mà Bộ lọc Sidebar với danh sách Hybrid AI)
 */
function matchesSidebarFilters(product, filters = {}) {
    if (!product) return false;

    if (filters.search) {
        const normalized = normalizeSearchQuery(filters.search);
        const words = normalized.split(/\s+/).filter(Boolean);
        const haystack = `${product.name || ''} ${product.brand || ''}`.toLowerCase();
        if (!words.every(w => haystack.includes(w))) return false;
    }

    if (filters.brand && String(product.brand || '').toLowerCase() !== String(filters.brand).toLowerCase()) {
        return false;
    }

    const price = Number(product.price || 0);
    if (filters.minPrice && price < Number(filters.minPrice)) return false;
    if (filters.maxPrice && price > Number(filters.maxPrice)) return false;

    if (filters.ram) {
        const ramFilter = Number(filters.ram);
        const prodRam = Number(product.ram || 0);
        if (ramFilter >= 12 ? prodRam < ramFilter : prodRam !== ramFilter) return false;
    }

    if (filters.storage) {
        const storageFilter = Number(filters.storage);
        const prodStorage = Number(product.storage || 0);
        if (storageFilter >= 512 ? prodStorage < storageFilter : prodStorage !== storageFilter) return false;
    }

    if (filters.discount && Number(product.discount || 0) <= 0) {
        return false;
    }

    if (filters.screen || filters.battery) {
        const specsObj = parseSpecsObject(product.specs);
        const specsStr = JSON.stringify(specsObj);

        if (filters.screen) {
            const screenText = String(specsObj['Màn hình'] || specsObj.screen || specsStr || '');
            const sizeMatch = screenText.match(/(\d+(?:\.\d+)?)\s*(?:"|''|inch)/i);
            const inch = sizeMatch ? parseFloat(sizeMatch[1]) : null;
            if (filters.screen === 'small' && (inch === null || inch >= 6.5)) return false;
            if (filters.screen === 'large' && (inch === null || inch < 6.5)) return false;
        }

        if (filters.battery) {
            const batteryText = String(specsObj['Pin'] || specsObj.battery || specsStr || '');
            const mahMatch = batteryText.match(/(\d{4,5})\s*mah/i);
            const mah = mahMatch ? parseInt(mahMatch[1], 10) : null;
            const [minB, maxB] = String(filters.battery).split('-').map(Number);
            if (mah === null) return false;
            if (Number.isFinite(minB) && mah < minB) return false;
            if (Number.isFinite(maxB) && mah > maxB) return false;
        }
    }

    return true;
}

function sortProductList(list, sortKey = 'hybrid') {
    const arr = [...list];
    if (sortKey === 'price-asc') {
        arr.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortKey === 'price-desc') {
        arr.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortKey === 'name-asc') {
        arr.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi'));
    } else if (sortKey === 'name-desc') {
        arr.sort((a, b) => String(b.name || '').localeCompare(String(a.name || ''), 'vi'));
    } else if (sortKey === 'rating-desc') {
        arr.sort((a, b) => (Number(b.rating || 0) - Number(a.rating || 0)) || (Number(b.viewCount || 0) - Number(a.viewCount || 0)));
    } else if (sortKey === 'hybrid') {
        arr.sort((a, b) => (Number(a.hybridRank || 999) - Number(b.hybridRank || 999)) || (Number(b.hybridScore || 0) - Number(a.hybridScore || 0)));
    }
    return arr;
}

async function ensureRecommendationTagsLoaded() {
    if (aiRecommendationMeta || typeof PersonalizationService === 'undefined' || typeof PersonalizationService.getRecommendationTags !== 'function') {
        return aiRecommendationMeta;
    }
    try {
        const res = await PersonalizationService.getRecommendationTags();
        aiRecommendationMeta = (res && (res.data || res)) || null;
        updateAiFilterCounts();

        // Khi tài khoản đã đăng nhập và có dữ liệu cá nhân hóa, tự động ưu tiên sắp xếp Hybrid AI
        if (!hasInitializedDefaultSort) {
            hasInitializedDefaultSort = true;
            const sortSelect = document.getElementById('sortSelect');
            if (sortSelect && sortSelect.value === 'default' && aiRecommendationMeta?.isPersonalized) {
                sortSelect.value = 'hybrid';
            }
        }

        // Nếu phụ kiện đã tải xong trước khi có preferredBrands -> xếp lại theo hãng yêu thích
        if (allCatalogAccessories.length > 0 && aiRecommendationMeta?.preferredBrands?.length > 0) {
            renderCatalogAccessoriesList(currentAccessoryType);
        }
    } catch (err) {
        aiRecommendationMeta = null;
    }
    return aiRecommendationMeta;
}

function updateAiFilterCounts() {
    const totalHybrid = Number(aiRecommendationMeta?.totalHybridProducts || aiRecommendationMeta?.hybridProducts?.length || 0);
    const cHybrid = document.getElementById('countAiHybrid');
    if (cHybrid) cHybrid.textContent = totalHybrid;

    const summaryEl = document.getElementById('hybridWeightsSummary');
    const w = aiRecommendationMeta?.weights;
    if (summaryEl && w) {
        const wCf = Math.round((w.collaborative || 0) * 100);
        const wCb = Math.round((w.content || 0) * 100);
        const wPop = Math.round((w.popularity || 0) * 100);
        const prefBrands = Array.isArray(aiRecommendationMeta?.preferredBrands) && aiRecommendationMeta.preferredBrands.length > 0
            ? ` • Ưu tiên: ${aiRecommendationMeta.preferredBrands.join(', ')}`
            : '';
        summaryEl.textContent = wCf > 0
            ? `Đang áp dụng Hybrid có trọng số: ${wCf}% Lọc cộng tác + ${wCb}% Lọc nội dung + ${wPop}% Độ phổ biến${prefBrands}`
            : (wCb > 0
                ? `Đang áp dụng Cold-Start Hybrid: ${wCb}% Lọc nội dung + ${wPop}% Độ phổ biến${prefBrands}`
                : 'Đang áp dụng Độ phổ biến (100%) — hãy đăng nhập hoặc làm khảo sát để nhận gợi ý cá nhân hóa');
    }
}

function attachRecommendationBadges(product) {
    if (!product || !aiRecommendationMeta || !aiRecommendationMeta.tagsByProductId) return product;
    const tag = aiRecommendationMeta.tagsByProductId[String(product.id || product._id)];
    if (!tag) {
        return {
            ...product,
            recommendationSource: null,
            recommendationLabel: null,
            recommendationSources: [],
            recommendationLabels: [],
            hybridScore: null
        };
    }
    return {
        ...product,
        recommendationSource: tag.primarySource || null,
        recommendationLabel: tag.primaryLabel || null,
        recommendationSources: tag.sources || [],
        recommendationLabels: tag.labels || [],
        hybridScore: tag.hybridScore || null,
        hybridRank: tag.hybridRank || null,
        alreadyPurchased: Boolean(tag.alreadyPurchased)
    };
}

function setAiProductFilter(filterKey, btnEl) {
    currentAiFilter = filterKey || 'all';
    currentPage = 1;
    document.querySelectorAll('#aiProductFilterGroup button').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-ai-filter') === currentAiFilter);
    });
    fetchAndRenderProducts();
}

/**
 * Gọi REST API tải danh sách sản phẩm và hiển thị
 */
async function fetchAndRenderProducts() {
    const container = document.getElementById('productsList');
    const countElement = document.getElementById('productCount');
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');

    if (!container) return;

    if (loadingState) loadingState.style.display = 'block';
    if (emptyState) emptyState.style.display = 'none';
    container.style.display = 'none';

    try {
        await ensureRecommendationTagsLoaded();
        const filters = getActiveFilters();

        // 1. Chế độ "Đề xuất Hybrid cho bạn": hiển thị danh sách ĐÃ LỌC theo cá nhân hóa + kết hợp bộ lọc Sidebar
        if (currentAiFilter === 'hybrid' && aiRecommendationMeta && Array.isArray(aiRecommendationMeta.hybridProducts)) {
            await (typeof syncUserWishlistIds === 'function' ? syncUserWishlistIds() : Promise.resolve());
            const filteredAi = aiRecommendationMeta.hybridProducts
                .map(attachRecommendationBadges)
                .filter(p => matchesSidebarFilters(p, filters));

            const sortKey = filters.sort && filters.sort !== 'default' ? filters.sort : 'hybrid';
            const aiList = sortProductList(filteredAi, sortKey);

            totalProducts = aiList.length;
            const offset = (currentPage - 1) * limit;
            const pagedAi = aiList.slice(offset, offset + limit);

            if (countElement) {
                countElement.textContent = aiRecommendationMeta.isPersonalized
                    ? `Đề xuất Hybrid cá nhân hóa: ${totalProducts} sản phẩm phù hợp nhất`
                    : `Đề xuất nổi bật (Độ phổ biến): ${totalProducts} sản phẩm`;
            }

            if (pagedAi.length === 0) {
                if (emptyState) emptyState.style.display = 'block';
                container.innerHTML = '';
                container.style.display = 'none';
            } else {
                container.innerHTML = pagedAi.map(product => renderProductCard(product)).join('');
                container.style.display = '';
                if (emptyState) emptyState.style.display = 'none';
            }
            renderPagination(totalProducts);
            return;
        }

        // 2. Chế độ "Tất cả SP" kèm Sắp xếp Hybrid AI (mặc định cho tài khoản đã đăng nhập có cá nhân hóa)
        if (filters.sort === 'hybrid' && aiRecommendationMeta && Array.isArray(aiRecommendationMeta.allRankedProducts)) {
            await (typeof syncUserWishlistIds === 'function' ? syncUserWishlistIds() : Promise.resolve());
            const matchedAll = aiRecommendationMeta.allRankedProducts
                .map(attachRecommendationBadges)
                .filter(p => matchesSidebarFilters(p, filters));

            totalProducts = matchedAll.length;
            const offset = (currentPage - 1) * limit;
            const paged = matchedAll.slice(offset, offset + limit);

            if (countElement) {
                countElement.textContent = `Tìm thấy ${totalProducts} sản phẩm (Ưu tiên theo Hybrid AI)`;
            }

            if (paged.length === 0) {
                if (emptyState) emptyState.style.display = 'block';
                container.innerHTML = '';
                container.style.display = 'none';
            } else {
                container.innerHTML = paged.map(product => renderProductCard(product)).join('');
                container.style.display = '';
                if (emptyState) emptyState.style.display = 'none';
            }

            renderPagination(totalProducts);
            return;
        }

        // 3. Chế độ "Tất cả SP" với sắp xếp chuẩn (giá, tên, đánh giá, mặc định)
        const [res] = await Promise.all([
            ProductService.getAll(filters),
            typeof syncUserWishlistIds === 'function' ? syncUserWishlistIds() : Promise.resolve()
        ]);

        const list = ((res && (res.data || res.products || (Array.isArray(res) ? res : []))) || []).map(attachRecommendationBadges);
        totalProducts = (res && (res.total !== undefined ? res.total : list.length)) || 0;

        if (countElement) {
            countElement.textContent = `Tìm thấy ${totalProducts} sản phẩm`;
        }

        if (list.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
            container.innerHTML = '';
            container.style.display = 'none';
        } else {
            container.innerHTML = list.map(product => renderProductCard(product)).join('');
            container.style.display = '';
            if (emptyState) emptyState.style.display = 'none';
        }

        renderPagination(totalProducts);
    } catch (err) {
        console.error('[fetchAndRenderProducts] Lỗi kết nối API:', err);
        if (emptyState) {
            emptyState.style.display = 'block';
            const h4 = emptyState.querySelector('h4');
            if (h4) h4.textContent = 'Không thể kết nối tới máy chủ';
        }
        if (countElement) countElement.textContent = 'Lỗi kết nối';
    } finally {
        if (loadingState) loadingState.style.display = 'none';
    }
}

/**
 * Hiển thị thanh phân trang
 */
function renderPagination(total) {
    const paginationEl = document.getElementById('pagination');
    if (!paginationEl) return;

    const totalPages = Math.ceil(total / limit);
    if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        return;
    }

    let html = '';

    // Nút Trước
    html += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="javascript:void(0)" onclick="changePage(${currentPage - 1})">
                <i class="fas fa-chevron-left"></i>
            </a>
        </li>
    `;

    // Các số trang
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            html += `
                <li class="page-item ${i === currentPage ? 'active' : ''}">
                    <a class="page-link" href="javascript:void(0)" onclick="changePage(${i})">${i}</a>
                </li>
            `;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            html += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
        }
    }

    // Nút Kế tiếp
    html += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="javascript:void(0)" onclick="changePage(${currentPage + 1})">
                <i class="fas fa-chevron-right"></i>
            </a>
        </li>
    `;

    paginationEl.innerHTML = html;
}

/**
 * Chuyển trang
 */
function changePage(page) {
    if (page < 1) return;
    currentPage = page;
    fetchAndRenderProducts();
    window.scrollTo({ top: 300, behavior: 'smooth' });
}

/**
 * Áp dụng bộ lọc (giữ nguyên tab Hybrid nếu đang bật thay vì tự reset về 'all')
 */
function applyFilters() {
    currentPage = 1;
    fetchAndRenderProducts();
}

/**
 * Đặt lại toàn bộ bộ lọc về mặc định
 */
function resetFilters() {
    currentAiFilter = 'all';
    document.querySelectorAll('#aiProductFilterGroup button').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-ai-filter') === 'all');
    });
    currentPage = 1;

    const searchInput = document.getElementById('pageSearchInput') || document.getElementById('searchInput');
    if (searchInput) searchInput.value = '';

    const minPriceInput = document.getElementById('minPrice');
    const maxPriceInput = document.getElementById('maxPrice');
    if (minPriceInput) minPriceInput.value = '';
    if (maxPriceInput) maxPriceInput.value = '';

    document.querySelectorAll('input[type="radio"]:checked').forEach(r => r.checked = false);

    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.value = aiRecommendationMeta?.isPersonalized ? 'hybrid' : 'default';
    }

    // Xóa query param trên thanh địa chỉ mà không reload trang
    window.history.replaceState({}, document.title, window.location.pathname);

    fetchAndRenderProducts();
}

// Khởi chạy khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', function() {
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', applyFilters);
    }

    const searchInput = document.getElementById('pageSearchInput') || document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                applyFilters();
            }
        });
    }

    // Gắn sự kiện thay đổi radio để tự động lọc
    document.querySelectorAll('input[type="radio"]').forEach(radio => {
        radio.addEventListener('change', applyFilters);
    });

    fetchAndRenderProducts();
    loadCatalogAccessories();
});

let allCatalogAccessories = [];

function rankAccessoriesForPreferredBrands(accessories = [], preferredBrands = []) {
    if (!Array.isArray(preferredBrands) || preferredBrands.length === 0) {
        return accessories;
    }

    const brandRules = [
        { key: 'apple', pattern: /\b(apple|iphone|airpods|magsafe|lightning|mfi)\b/i },
        { key: 'samsung', pattern: /\b(samsung|galaxy|buds\s?3|super fast charging)\b/i },
        { key: 'xiaomi', pattern: /\b(xiaomi|redmi|poco)\b/i },
        { key: 'oppo', pattern: /\b(oppo|enco|reno)\b/i },
        { key: 'vivo', pattern: /\b(vivo|iqoo)\b/i },
        { key: 'realme', pattern: /\brealme\b/i }
    ];

    const targetKeys = preferredBrands
        .map(b => String(b || '').trim().toLowerCase())
        .map(b => (b.includes('iphone') || b === 'apple') ? 'apple' : b)
        .filter(Boolean);

    if (targetKeys.length === 0) return accessories;

    const scored = accessories.map(a => {
        const txt = `${a.name || ''} ${a.brand || ''} ${a.compatible || ''}`;
        const isUniversal = /dùng chung|đa hãng|universal/i.test(String(a.compatible || ''));
        const accKeys = brandRules.filter(r => r.pattern.test(txt)).map(r => r.key);

        let compatScore = 0;
        if (targetKeys.some(k => accKeys.includes(k))) compatScore = 20;
        else if (isUniversal || accKeys.length === 0) compatScore = 8;
        else compatScore = -10;

        return { a, compatScore };
    });

    // Ưu tiên phụ kiện tương thích đúng hãng của người dùng lên đầu, giữ các phụ kiện dùng chung ở giữa
    scored.sort((x, y) => {
        if (y.compatScore !== x.compatScore) return y.compatScore - x.compatScore;
        return Number(y.a.rating || 0) - Number(x.a.rating || 0);
    });

    const compatibleOnly = scored.filter(x => x.compatScore > 0).map(x => x.a);
    return compatibleOnly.length > 0 ? compatibleOnly : scored.map(x => x.a);
}

async function loadCatalogAccessories() {
    const container = document.getElementById('catalogAccessoriesList');
    if (!container) return;

    try {
        container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
        const res = await ProductService.getAllAccessories();
        allCatalogAccessories = (res && (res.data || res.accessories || (Array.isArray(res) ? res : []))) || [];
        renderCatalogAccessoriesList('all');
    } catch (e) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-4">Không thể tải danh sách phụ kiện.</div>';
    }
}

function renderCatalogAccessoriesList(type = 'all') {
    currentAccessoryType = type || 'all';
    const container = document.getElementById('catalogAccessoriesList');
    const subtitleEl = document.getElementById('accessoriesCatalogSubtitle');
    if (!container) return;

    const preferredBrands = Array.isArray(aiRecommendationMeta?.preferredBrands) ? aiRecommendationMeta.preferredBrands : [];
    const rankedAccessories = rankAccessoriesForPreferredBrands(allCatalogAccessories, preferredBrands);

    if (subtitleEl) {
        subtitleEl.textContent = preferredBrands.length > 0
            ? `Đang ưu tiên phụ kiện tương thích với ${preferredBrands.join(', ')} và phụ kiện dùng chung`
            : 'Ốp lưng, củ sạc nhanh, cáp sạc, tai nghe và pin dự phòng tương thích mọi dòng máy';
    }

    const filtered = type === 'all'
        ? rankedAccessories
        : rankedAccessories.filter(a => {
            const t = String(a.type || '').toLowerCase();
            if (type === 'earphone') return t === 'earphone' || t === 'headphone';
            return t === type.toLowerCase();
        });

    if (filtered.length === 0) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-4">Chưa có phụ kiện thuộc danh mục này.</div>';
        return;
    }

    container.innerHTML = filtered.map(a => renderAccessoryCard(a)).join('');
}

function filterCatalogAccessories(type, btnEl) {
    if (btnEl) {
        document.querySelectorAll('#accessoryTypeFilterGroup button').forEach(btn => {
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-outline-primary');
        });
        btnEl.classList.remove('btn-outline-primary');
        btnEl.classList.add('btn-primary');
    }
    renderCatalogAccessoriesList(type);
}
