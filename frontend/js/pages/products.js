/**
 * Products Page Controller
 * Truy vấn danh sách sản phẩm trực tiếp từ Node.js REST API
 * Hỗ trợ tìm kiếm, lọc theo thương hiệu, mức giá, cấu hình, sắp xếp và phân trang
 */

let currentPage = 1;
const limit = 12;
let totalProducts = 0;
let currentAiFilter = 'all';
let aiRecommendationMeta = null;

/**
 * Thu thập toàn bộ các giá trị bộ lọc từ DOM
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
    if (minPriceInput && minPriceInput.value) filters.minPrice = minPriceInput.value;
    if (maxPriceInput && maxPriceInput.value) filters.maxPrice = maxPriceInput.value;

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

async function ensureRecommendationTagsLoaded() {
    if (aiRecommendationMeta || typeof PersonalizationService === 'undefined' || typeof PersonalizationService.getRecommendationTags !== 'function') {
        return aiRecommendationMeta;
    }
    try {
        const res = await PersonalizationService.getRecommendationTags();
        aiRecommendationMeta = (res && (res.data || res)) || null;
        updateAiFilterCounts();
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
        summaryEl.textContent = wCf > 0
            ? `Đang áp dụng Hybrid có trọng số: ${wCf}% Lọc cộng tác + ${wCb}% Lọc nội dung + ${wPop}% Độ phổ biến`
            : (wCb > 0
                ? `Đang áp dụng Cold-Start Hybrid: ${wCb}% Lọc nội dung + ${wPop}% Độ phổ biến`
                : 'Đang áp dụng Độ phổ biến (100%) cho khách chưa đăng nhập');
    }
}

function attachRecommendationBadges(product) {
    if (!product || !aiRecommendationMeta || !aiRecommendationMeta.tagsByProductId) return product;
    const tag = aiRecommendationMeta.tagsByProductId[String(product.id || product._id)];
    if (!tag) return product;
    return {
        ...product,
        recommendationSource: tag.primarySource || 'hybrid',
        recommendationLabel: tag.primaryLabel || 'Kết hợp Hybrid',
        recommendationSources: tag.sources || [],
        recommendationLabels: tag.labels || [],
        hybridScore: tag.hybridScore || null,
        hybridRank: tag.hybridRank || null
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

        if (currentAiFilter === 'hybrid' && aiRecommendationMeta && Array.isArray(aiRecommendationMeta.hybridProducts)) {
            await (typeof syncUserWishlistIds === 'function' ? syncUserWishlistIds() : Promise.resolve());
            const aiList = aiRecommendationMeta.hybridProducts.map(attachRecommendationBadges);
            totalProducts = aiList.length;

            if (countElement) {
                countElement.textContent = `Đề xuất Kết hợp (Hybrid): ${totalProducts} sản phẩm`;
            }

            if (aiList.length === 0) {
                if (emptyState) emptyState.style.display = 'block';
                container.innerHTML = '';
                container.style.display = 'none';
            } else {
                container.innerHTML = aiList.map(product => renderProductCard(product)).join('');
                container.style.display = '';
                if (emptyState) emptyState.style.display = 'none';
            }
            renderPagination(0);
            return;
        }

        const filters = getActiveFilters();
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
 * Áp dụng bộ lọc
 */
function applyFilters() {
    currentAiFilter = 'all';
    document.querySelectorAll('#aiProductFilterGroup button').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-ai-filter') === 'all');
    });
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
    if (sortSelect) sortSelect.selectedIndex = 0;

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
    const container = document.getElementById('catalogAccessoriesList');
    if (!container) return;

    const filtered = type === 'all'
        ? allCatalogAccessories
        : allCatalogAccessories.filter(a => String(a.type || '').toLowerCase() === type.toLowerCase());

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