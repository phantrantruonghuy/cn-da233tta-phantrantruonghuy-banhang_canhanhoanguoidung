const swiper = new Swiper(".bannerSwiper", {
    loop: true,
    autoplay: { delay: 4000 },
    pagination: { el: ".swiper-pagination", clickable: true },
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
  });

// Brands marquee initializer: clone items for seamless loop and enable pause on hover
      document.addEventListener('DOMContentLoaded', function() {
        const track = document.getElementById('brandsTrack');
        if (!track) return;

        // Duplicate children to allow seamless infinite scroll
        const children = Array.from(track.children);
        children.forEach(node => {
          const clone = node.cloneNode(true);
          track.appendChild(clone);
        });

        // Pause on hover
        track.parentElement.addEventListener('mouseenter', () => track.classList.add('paused'));
        track.parentElement.addEventListener('mouseleave', () => track.classList.remove('paused'));
      });

// === Flash sale swiper init ===
      document.addEventListener('DOMContentLoaded', function () {
        if (typeof Swiper !== 'undefined' && document.querySelector('.flashSwiper')) {
          new Swiper('.flashSwiper', {
            slidesPerView: 3,
            spaceBetween: 20,
            loop: true,
            navigation: {
              nextEl: '.flashSwiper .swiper-button-next',
              prevEl: '.flashSwiper .swiper-button-prev',
            },
            pagination: {
              el: '.flashSwiper .swiper-pagination',
              clickable: true,
            },
            breakpoints: {
              0: { slidesPerView: 1 },
              576: { slidesPerView: 2 },
              992: { slidesPerView: 3 }
            }
          });
        }

        // === Flash sale countdown ===
        const countdownEl = document.getElementById('flashCountdown');
        if (countdownEl) {
          // target: 2025-11-07 00:00 local time (adjust as needed)
          const target = new Date('2025-11-07T00:00:00');

          function updateCountdown() {
            const now = new Date();
            let diff = Math.max(0, Math.floor((target - now) / 1000));

            const days = Math.floor(diff / 86400); diff %= 86400;
            const hours = Math.floor(diff / 3600); diff %= 3600;
            const minutes = Math.floor(diff / 60); const seconds = diff % 60;

            countdownEl.innerHTML = `
              <div class="badge bg-danger text-white py-2 px-3">${String(days).padStart(2,'0')}</div>
              <div class="badge bg-danger text-white py-2 px-3">${String(hours).padStart(2,'0')}</div>
              <div class="badge bg-danger text-white py-2 px-3">${String(minutes).padStart(2,'0')}</div>
              <div class="badge bg-danger text-white py-2 px-3">${String(seconds).padStart(2,'0')}</div>
            `;
          }

          updateCountdown();
          setInterval(updateCountdown, 1000);
        }

        // === Hot products countdown ===
        const hotCountdownEl = document.getElementById('hotCountdown');
        if (hotCountdownEl) {
          // Get target from localStorage or use default
          const savedHotTarget = localStorage.getItem('hotCountdownTarget');
          const target = savedHotTarget ? new Date(savedHotTarget) : new Date('2025-12-31T23:59:59');

          function updateHotCountdown() {
            const now = new Date();
            let diff = Math.floor((target - now) / 1000);

            if (diff <= 0) {
              hotCountdownEl.innerHTML = '<span class="text-muted">Đã hết hạn</span> <button class="btn btn-sm btn-outline-primary ms-2" onclick="resetHotCountdown()">Reset</button>';
              hotCountdownEl.closest('.countdown-container').classList.remove('bg-danger');
              hotCountdownEl.closest('.countdown-container').classList.add('bg-secondary');
              return;
            }

            const days = Math.floor(diff / 86400); diff %= 86400;
            const hours = Math.floor(diff / 3600); diff %= 3600;
            const minutes = Math.floor(diff / 60); const seconds = diff % 60;

            hotCountdownEl.innerHTML = `
              <div class="badge bg-light text-danger py-1 px-2">${String(days).padStart(2,'0')}d</div>
              <div class="badge bg-light text-danger py-1 px-2">${String(hours).padStart(2,'0')}h</div>
              <div class="badge bg-light text-danger py-1 px-2">${String(minutes).padStart(2,'0')}m</div>
              <div class="badge bg-light text-danger py-1 px-2">${String(seconds).padStart(2,'0')}s</div>
            `;
          }

          updateHotCountdown();
          setInterval(updateHotCountdown, 1000);
        }

        // === Discount products countdown ===
        const discountCountdownEl = document.getElementById('discountCountdown');
        if (discountCountdownEl) {
          // Get target from localStorage or use default
          const savedDiscountTarget = localStorage.getItem('discountCountdownTarget');
          const target = savedDiscountTarget ? new Date(savedDiscountTarget) : new Date('2025-12-31T23:59:59');

          function updateDiscountCountdown() {
            const now = new Date();
            let diff = Math.floor((target - now) / 1000);

            if (diff <= 0) {
              discountCountdownEl.innerHTML = '<span class="text-muted">Đã hết hạn</span> <button class="btn btn-sm btn-outline-success ms-2" onclick="resetDiscountCountdown()">Reset</button>';
              discountCountdownEl.closest('.countdown-container').classList.remove('bg-success');
              discountCountdownEl.closest('.countdown-container').classList.add('bg-secondary');
              return;
            }

            const days = Math.floor(diff / 86400); diff %= 86400;
            const hours = Math.floor(diff / 3600); diff %= 3600;
            const minutes = Math.floor(diff / 60); const seconds = diff % 60;

            discountCountdownEl.innerHTML = `
              <div class="badge bg-light text-success py-1 px-2">${String(days).padStart(2,'0')}d</div>
              <div class="badge bg-light text-success py-1 px-2">${String(hours).padStart(2,'0')}h</div>
              <div class="badge bg-light text-success py-1 px-2">${String(minutes).padStart(2,'0')}m</div>
              <div class="badge bg-light text-success py-1 px-2">${String(seconds).padStart(2,'0')}s</div>
            `;
          }

          updateDiscountCountdown();
          setInterval(updateDiscountCountdown, 1000);
        }
      });

      // Reset countdown functions
      function resetHotCountdown() {
        // Reset to 30 days from now
        const newTarget = new Date();
        newTarget.setDate(newTarget.getDate() + 30);
        localStorage.setItem('hotCountdownTarget', newTarget.toISOString());
        location.reload();
      }

      function resetDiscountCountdown() {
        // Reset to 30 days from now
        const newTarget = new Date();
        newTarget.setDate(newTarget.getDate() + 30);
        localStorage.setItem('discountCountdownTarget', newTarget.toISOString());
        location.reload();
      }

// =========================================================================
// HỆ THỐNG KHẢO SÁT CÁ NHÂN HÓA LẦN ĐẦU (6 CÂU HỎI) & 4 BỘ LỌC GỢI Ý
// =========================================================================

const ONBOARDING_STORAGE_KEY = 'tgdd_onboarding_survey_v1';
const ONBOARDING_SKIPPED_KEY = 'tgdd_onboarding_skipped_session';

let currentSurveyStep = 1;
let onboardingModalInstance = null;
let currentRecommenderFilter = 'hybrid';

// Tập ID sản phẩm đã hiển thị ở khối Gợi ý cá nhân hóa (Hybrid / Cộng tác / Nội dung)
// Dùng để loại trùng ở các danh sách Độ phổ biến / Top 10 / Bán chạy bên dưới và đôn sản phẩm khác lên
if (typeof window !== 'undefined') {
    window.personalizedProductIds = window.personalizedProductIds instanceof Set ? window.personalizedProductIds : new Set();
    if (document.getElementById('personalizedProducts')) {
        window._resolvePersonalizedReady = null;
        window.personalizedProductIdsReady = new Promise(resolve => {
            window._resolvePersonalizedReady = resolve;
        });
    }
}

function updatePersonalizedExclusionSet(products = []) {
    if (typeof window === 'undefined') return;
    window.personalizedProductIds = new Set(
        (Array.isArray(products) ? products : [])
            .map(p => Number(p?.id || p?._id))
            .filter(id => Number.isFinite(id) && id > 0)
    );
    if (typeof window._resolvePersonalizedReady === 'function') {
        window._resolvePersonalizedReady(window.personalizedProductIds);
        window._resolvePersonalizedReady = null;
    }
}

function getSurveyStorageKey() {
    try {
        const user = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;
        return user && user.id ? `${ONBOARDING_STORAGE_KEY}_user_${user.id}` : ONBOARDING_STORAGE_KEY;
    } catch (e) {
        return ONBOARDING_STORAGE_KEY;
    }
}

function getLocalSurveyData() {
    try {
        const raw = localStorage.getItem(getSurveyStorageKey());
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function saveLocalSurveyData(data) {
    try {
        localStorage.setItem(getSurveyStorageKey(), JSON.stringify(data));
    } catch (e) {
        // ignore
    }
}

/**
 * Đồng bộ trạng thái khảo sát (isSurveyCompleted, surveyCompletedCount, surveyResumeStep)
 * vào localStorage / sessionStorage
 */
function setUserSurveyStatusInStorage(isCompleted, completedCount = 0, resumeStep = 1) {
    try {
        const userKey = (typeof API_CONFIG !== 'undefined' && API_CONFIG.USER_KEY) ? API_CONFIG.USER_KEY : 'auth_user';
        [localStorage, sessionStorage].forEach(storage => {
            const raw = storage.getItem(userKey);
            if (raw) {
                const userObj = JSON.parse(raw);
                userObj.isSurveyCompleted = Boolean(isCompleted);
                userObj.surveyCompletedCount = Number(completedCount || 0);
                userObj.surveyResumeStep = Number(resumeStep || 1);
                storage.setItem(userKey, JSON.stringify(userObj));
            }
        });
    } catch (e) {
        // ignore
    }
}

function markUserSurveyCompletedInStorage() {
    setUserSurveyStatusInStorage(true, 5, 5);
}

/**
 * Render thẻ sản phẩm kèm Huy hiệu Độ phù hợp (Match Score) & Lý do gợi ý
 */
function renderPersonalizedProductCard(product) {
    if (!product) return '';
    const detailUrl = `${getCardPagePath('chitiet.html')}?id=${product.id || product._id}`;
    const matchScore = product.matchScore ? Number(product.matchScore) : null;
    const reasons = Array.isArray(product.matchReasons) ? product.matchReasons : [];
    const filterBadgeHtml = typeof renderRecommendationFilterBadges === 'function'
        ? renderRecommendationFilterBadges(product, { showAllSources: false })
        : '';

    const priceNum = Number(product.price || 0);
    const oldPriceNum = Number(product.oldPrice || 0);
    const hasPromo = oldPriceNum > priceNum && priceNum > 0;
    const discountPct = hasPromo
        ? (Number(product.discount) > 0 ? Number(product.discount) : Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100))
        : 0;

    return `
        <div class="col-md-3 col-sm-6 col-6">
            <div class="card product-card h-100 shadow-sm border-0 position-relative">
                ${hasPromo && discountPct > 0 ? `<span class="badge bg-danger position-absolute top-0 start-0 m-2" style="z-index:2;">-${discountPct}%</span>` : ''}
                ${matchScore ? `<span class="badge bg-primary position-absolute top-0 end-0 m-2" style="z-index:2;"><i class="fas fa-bullseye me-1"></i>Phù hợp ${matchScore}%</span>` : ''}
                <a href="${detailUrl}" class="text-center p-3 mt-2">
                    <img src="${product.image}" class="card-img-top img-fluid" alt="${product.name}" style="max-height: 190px; object-fit: contain;">
                </a>
                <div class="card-body d-flex flex-column justify-content-between pt-2">
                    <div>
                        ${filterBadgeHtml}
                        ${reasons.length > 0 ? `<div class="mb-2">${reasons.map(r => `<span class="match-reason-tag">${r}</span>`).join('')}</div>` : ''}
                        <h6 class="card-title mb-1">
                            <a href="${detailUrl}" class="text-decoration-none text-dark fw-bold line-clamp-2">${product.name}</a>
                        </h6>
                        <div class="small text-muted mb-1">
                            ${product.ram ? `RAM ${product.ram}GB` : ''} ${product.storage ? `• ${product.storage}GB` : ''}
                        </div>
                        <div class="product-rating mb-2">
                            ${renderStars(product.rating || 5)}
                        </div>
                    </div>
                    <div>
                        <div class="product-price mb-3">
                            <span class="price-current text-danger fw-bold fs-5">${formatPrice(priceNum)}</span>
                            ${hasPromo ? `<small class="price-old text-muted text-decoration-line-through ms-2">${formatPrice(oldPriceNum)}</small>` : ''}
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

/**
 * Hiển thị thanh tóm tắt các tiêu chí khảo sát mà người dùng đã chọn
 */
function renderActiveSurveySummary(survey) {
    const summaryEl = document.getElementById('activeSurveySummary');
    if (!summaryEl) return;

    if (!survey || (!survey.favoriteBrands?.length && !survey.usageNeeds?.length && !survey.screenPreference)) {
        summaryEl.classList.add('d-none');
        return;
    }

    const usageMap = {
        gaming: '🎮 Chiến Game',
        camera: '📸 Chụp ảnh/Vlog',
        battery: '🔋 Pin trâu',
        daily: '💼 Công việc/Học tập'
    };
    const ramMap = {
        basic: 'RAM 6-8GB / 128GB',
        standard: 'RAM 8-12GB / 256GB',
        high: 'RAM 12-16GB / 512GB+'
    };
    const screenMap = {
        large: '📱 Màn hình lớn 6.7"-6.8"',
        compact: '✋ Nhỏ gọn 6.1"-6.4"',
        foldable: '🦋 Màn hình gập'
    };

    const tags = [];
    if (Array.isArray(survey.favoriteBrands) && survey.favoriteBrands.length > 0) {
        tags.push(`<span class="badge bg-light text-dark border"><i class="fas fa-tag text-primary me-1"></i>Hãng: ${survey.favoriteBrands.join(', ')}</span>`);
    }
    if (Number(survey.maxBudget) > 0 || Number(survey.minBudget) > 0) {
        const minB = Number(survey.minBudget || 0);
        const maxB = Number(survey.maxBudget || 0);
        let label;
        if (minB > 0 && maxB > 0 && Math.abs(maxB - minB) < 200000) {
            label = `Mức ${formatSurveyMillion(minB)}`;
        } else if (maxB >= 90000000) {
            label = `Từ ${formatSurveyMillion(minB)} trở lên`;
        } else if (minB === 0) {
            label = `Dưới ${formatSurveyMillion(maxB)}`;
        } else {
            label = `${formatSurveyMillion(minB)} – ${formatSurveyMillion(maxB)}`;
        }
        tags.push(`<span class="badge bg-light text-dark border"><i class="fas fa-wallet text-success me-1"></i>Ngân sách: ${label}</span>`);
    }
    if (Array.isArray(survey.usageNeeds) && survey.usageNeeds.length > 0) {
        tags.push(`<span class="badge bg-light text-dark border">${survey.usageNeeds.map(u => usageMap[u] || u).join(', ')}</span>`);
    }
    if (survey.ramStorageLevel && ramMap[survey.ramStorageLevel]) {
        tags.push(`<span class="badge bg-light text-dark border"><i class="fas fa-microchip text-warning me-1"></i>${ramMap[survey.ramStorageLevel]}</span>`);
    }
    if (survey.screenPreference && screenMap[survey.screenPreference]) {
        tags.push(`<span class="badge bg-light text-dark border">${screenMap[survey.screenPreference]}</span>`);
    }

    summaryEl.className = 'mt-3 d-flex align-items-center gap-2 flex-wrap';
    summaryEl.innerHTML = `
        <small class="text-white-50 me-1"><i class="fas fa-check-circle text-warning me-1"></i>Hồ sơ của bạn:</small>
        ${tags.join('')}
    `;
}

/**
 * Chuyển đổi giữa 4 Bộ lọc Gợi ý Cá nhân hóa trên Trang chủ
 */
async function switchRecommenderFilter(filterType, btnEl) {
    currentRecommenderFilter = filterType || 'hybrid';

    document.querySelectorAll('#recommenderFilterTabs .recommender-tab, #recommenderQuickTabs button').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-filter') === currentRecommenderFilter);
    });

    const subtitleEl = document.getElementById('personalizedSubtitle');
    const descriptions = {
        hybrid: 'Kết hợp thông minh cả 3 bộ lọc: Lọc cộng tác + Lọc nội dung + Độ phổ biến',
        content: 'Lọc theo Nội dung (Content-based): Khớp với hồ sơ sở thích & các dòng máy bạn đã xem',
        collaborative: 'Lọc Cộng tác (Cosine Similarity): Đề xuất từ những khách hàng có hành vi tương đồng với bạn',
        popularity: 'Lọc Độ phổ biến (Popularity-based): Top sản phẩm Hot, Bán chạy và được đánh giá cao nhất'
    };
    if (subtitleEl && descriptions[currentRecommenderFilter]) {
        subtitleEl.textContent = descriptions[currentRecommenderFilter];
    }

    await loadPersonalizedRecommendations(currentRecommenderFilter);
    if (typeof window.reloadTopPopularSection === 'function') {
        window.reloadTopPopularSection();
    }
}

/**
 * Chia tỉ lệ hiển thị khối Gợi ý thông minh (Hybrid AI) trên Trang chủ:
 * - Tối đa 2 sản phẩm từ Lọc cộng tác + 6 sản phẩm từ Lọc nội dung (tổng 8 sản phẩm).
 * - Nếu số SP Lọc cộng tác ít hơn 2 (VD: 0 hoặc 1 SP), tự động lấy thêm Lọc nội dung cho đủ 8 SP.
 */
function buildHomeHybridSplit(hybridList = [], collabQuota = 2, contentQuota = 6) {
    if (!Array.isArray(hybridList) || hybridList.length === 0) return [];
    const totalTarget = collabQuota + contentQuota;
    const picked = [];
    const pickedIds = new Set();

    const tryAdd = (item) => {
        const pid = Number(item?.id || item?._id);
        if (!pid || item?.alreadyPurchased || pickedIds.has(pid)) return false;
        pickedIds.add(pid);
        picked.push(item);
        return true;
    };

    const getSources = (item) => Array.isArray(item?.recommendationSources) ? item.recommendationSources : [];

    // 1. Chọn tối đa 2 sản phẩm Lọc cộng tác có điểm Hybrid cao nhất
    let collabAdded = 0;
    for (const item of hybridList) {
        if (collabAdded >= collabQuota) break;
        if (getSources(item).includes('collaborative')) {
            if (tryAdd(item)) collabAdded++;
        }
    }

    // 2. Chọn sản phẩm Lọc nội dung (6 SP nếu đủ 2 cộng tác, hoặc bù đủ 8 SP nếu cộng tác < 2)
    const contentTarget = totalTarget - picked.length;
    let contentAdded = 0;
    for (const item of hybridList) {
        if (contentAdded >= contentTarget) break;
        if (getSources(item).includes('content')) {
            if (tryAdd(item)) contentAdded++;
        }
    }

    // 3. Dự phòng nếu vẫn chưa đủ 8 SP
    for (const item of hybridList) {
        if (picked.length >= totalTarget) break;
        tryAdd(item);
    }

    return picked.slice(0, totalTarget);
}

/**
 * Tải danh sách sản phẩm từ Backend theo Bộ lọc cá nhân hóa đang chọn
 */
async function loadPersonalizedRecommendations(filterType = 'hybrid') {
    const container = document.getElementById('personalizedProducts');
    const accWrapper = document.getElementById('personalizedAccessoriesWrapper');
    const accContainer = document.getElementById('personalizedAccessories');
    if (!container) return;

    container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';

    try {
        const isLoggedIn = typeof AuthService !== 'undefined' && AuthService.isAuthenticated();
        const localSurvey = getLocalSurveyData();
        let products = [];
        let accessories = [];

        // Khi CHƯA đăng nhập: Tuyệt đối KHÔNG chạy cá nhân hóa, luôn luôn nạp Lọc độ phổ biến (Popularity-based)
        if (!isLoggedIn) {
            const res = await PersonalizationService.getPopularRecommendations(8);
            products = (res && (res.data || res.products || res)) || [];
        } else if (filterType === 'popularity') {
            const res = await PersonalizationService.getPopularRecommendations(8);
            products = (res && (res.data || res.products || res)) || [];
        } else if (isLoggedIn) {
            if (filterType === 'hybrid') {
                const res = await PersonalizationService.getRecommendations('hybrid', 24);
                const rawHybrid = (res && (res.data || res.products || res)) || [];
                products = buildHomeHybridSplit(rawHybrid, 2, 6);
            } else {
                const res = await PersonalizationService.getRecommendations(filterType, 8);
                products = (res && (res.data || res.products || res)) || [];
            }
        } else if (localSurvey) {
            const res = await PersonalizationService.submitOnboardingSurvey(localSurvey, 8);
            const data = (res && res.data) || res || {};
            products = data.products || [];
            accessories = data.accessories || [];
        } else {
            const res = await PersonalizationService.getPopularRecommendations(8);
            products = (res && (res.data || res.products || res)) || [];
        }

        if (Array.isArray(products) && products.length > 0) {
            updatePersonalizedExclusionSet(products);
            const firstWeights = products[0]?.hybridWeights;
            const subtitleEl = document.getElementById('personalizedSubtitle');
            if (subtitleEl && firstWeights && isLoggedIn) {
                const wCf = Math.round((firstWeights.collaborative || 0) * 100);
                const wCb = Math.round((firstWeights.content || 0) * 100);
                const wPop = Math.round((firstWeights.popularity || 0) * 100);
                subtitleEl.textContent = wCf > 0
                    ? `Phương pháp Kết hợp (Weighted Hybrid): ${wCf}% Lọc cộng tác + ${wCb}% Lọc nội dung + ${wPop}% Độ phổ biến`
                    : (wCb > 0
                        ? `Phương pháp Kết hợp (Cold-Start Hybrid): ${wCb}% Lọc nội dung + ${wPop}% Độ phổ biến`
                        : 'Đang áp dụng Lọc độ phổ biến (100%)');
            }
            container.innerHTML = products.map(p => renderPersonalizedProductCard(p)).join('');
        } else {
            updatePersonalizedExclusionSet([]);
            const emptyMsg = filterType === 'collaborative'
                ? 'Chưa có gợi ý Lọc cộng tác vì tài khoản chưa có lịch sử mua hàng trùng khớp với khách hàng khác.'
                : 'Chưa có sản phẩm gợi ý phù hợp';
            container.innerHTML = `<div class="col-12 text-center text-muted py-4">${emptyMsg}</div>`;
        }

        if (accWrapper && accContainer) {
            if (!Array.isArray(accessories) || accessories.length === 0) {
                try {
                    const accRes = await ProductService.getAllAccessories();
                    const allAcc = (accRes && (accRes.data || accRes.accessories || (Array.isArray(accRes) ? accRes : []))) || [];
                    const preferredBrands = (localSurvey?.favoriteBrands || products.map(p => p.brand))
                        .filter(Boolean)
                        .map(b => String(b).trim().toLowerCase());
                    if (preferredBrands.length > 0) {
                        const brandRules = [
                            { key: 'apple', pattern: /\b(apple|iphone|airpods|magsafe|lightning|mfi)\b/i },
                            { key: 'samsung', pattern: /\b(samsung|galaxy|buds\s?3|super fast charging)\b/i },
                            { key: 'xiaomi', pattern: /\b(xiaomi|redmi|poco)\b/i },
                            { key: 'oppo', pattern: /\b(oppo|enco|reno)\b/i },
                            { key: 'vivo', pattern: /\b(vivo|iqoo)\b/i },
                            { key: 'realme', pattern: /\brealme\b/i }
                        ];
                        const targetKeys = preferredBrands.map(b => (b.includes('iphone') || b === 'apple') ? 'apple' : b);

                        const scoredAcc = allAcc.map(a => {
                            const txt = `${a.name || ''} ${a.brand || ''} ${a.compatible || ''}`;
                            const isUniversal = /dùng chung|đa hãng|universal/i.test(String(a.compatible || ''));
                            const accKeys = brandRules.filter(r => r.pattern.test(txt)).map(r => r.key);
                            if (targetKeys.some(k => accKeys.includes(k))) return { a, score: 20 };
                            if (accKeys.length > 0 && !isUniversal) return { a, score: -100 };
                            if (isUniversal || accKeys.length === 0) return { a, score: 8 };
                            return { a, score: -100 };
                        }).filter(x => x.score > 0).sort((x, y) => y.score - x.score);

                        accessories = scoredAcc.slice(0, 4).map(x => x.a);
                    } else {
                        accessories = allAcc.slice(0, 4);
                    }
                } catch (e) {
                    accessories = [];
                }
            }

            if (Array.isArray(accessories) && accessories.length > 0) {
                accWrapper.classList.remove('d-none');
                accContainer.innerHTML = accessories.slice(0, 4).map(a => renderAccessoryCard(a)).join('');
            } else {
                accWrapper.classList.add('d-none');
            }
        }
    } catch (err) {
        console.warn('[loadPersonalizedRecommendations] Fallback to Popular:', err);
        try {
            const res = await ProductService.getHotProducts(8);
            const list = (res && (res.data || res.products || res)) || [];
            updatePersonalizedExclusionSet(Array.isArray(list) ? list : []);
            container.innerHTML = Array.isArray(list) ? list.map(p => renderPersonalizedProductCard(p)).join('') : '';
        } catch (e) {
            updatePersonalizedExclusionSet([]);
            container.innerHTML = '<div class="col-12 text-center text-muted py-4">Đang kết nối tới máy chủ gợi ý...</div>';
        }
    }
}

// ==================== ĐIỀU KHIỂN MODAL KHẢO SÁT 5 CÂU HỎI (THEO DÕI TIẾN ĐỘ X/5 & TỰ ĐỘNG TIẾP TỤC) ====================

let surveyCatalogProducts = [];
let surveyCatalogLoadPromise = null;

async function ensureSurveyCatalogProducts() {
    if (surveyCatalogProducts.length > 0) return surveyCatalogProducts;
    if (surveyCatalogLoadPromise) return surveyCatalogLoadPromise;
    if (typeof ProductService === 'undefined' || typeof ProductService.getAll !== 'function') {
        return [];
    }
    surveyCatalogLoadPromise = ProductService.getAll({ limit: 200 })
        .then(res => {
            const list = (res && (res.data || res.products || (Array.isArray(res) ? res : []))) || [];
            surveyCatalogProducts = Array.isArray(list) ? list : [];
            return surveyCatalogProducts;
        })
        .catch(() => [])
        .finally(() => {
            surveyCatalogLoadPromise = null;
        });
    return surveyCatalogLoadPromise;
}

function formatSurveyMillion(price) {
    const m = Number(price || 0) / 1000000;
    if (m <= 0) return '0 triệu';
    return `${Number(m.toFixed(1)).toLocaleString('vi-VN')} triệu`;
}

/**
 * Tự động tạo các mức ngân sách THẬT dựa trên giá sản phẩm đang bán của (các) hãng đã chọn ở Bước 1.
 * Đảm bảo mọi khoảng giá hiển thị (min - max) đều phản ánh đúng mức giá thực tế có máy trong kho,
 * không bao giờ hiển thị mốc giá không tồn tại (VD: Apple rẻ nhất 13,7 triệu sẽ không ghi "Từ 7 triệu").
 */
function buildDynamicBudgetBuckets(brandProducts = []) {
    const realPhones = brandProducts.filter(p => Number(p.price || 0) >= 500000);
    const sourceList = (realPhones.length > 0 ? realPhones : brandProducts)
        .filter(p => Number(p.price || 0) > 0)
        .sort((a, b) => Number(a.price) - Number(b.price));

    if (sourceList.length === 0) return [];

    const tierDefs = [
        { min: 0, max: 7000000, icon: 'fa-coins', iconCls: 'bg-success-subtle text-success' },
        { min: 7000000, max: 15000000, icon: 'fa-wallet', iconCls: 'bg-primary-subtle text-primary' },
        { min: 15000000, max: 25000000, icon: 'fa-gem', iconCls: 'bg-info-subtle text-info' },
        { min: 25000000, max: 35000000, icon: 'fa-crown', iconCls: 'bg-warning-subtle text-warning' },
        { min: 35000000, max: Infinity, icon: 'fa-star', iconCls: 'bg-danger-subtle text-danger' }
    ];

    const grouped = tierDefs
        .map(tier => ({
            ...tier,
            items: sourceList.filter(p => {
                const pr = Number(p.price || 0);
                return pr >= tier.min && (tier.max === Infinity ? true : pr < tier.max);
            })
        }))
        .filter(g => g.items.length > 0);

    // Nếu có đủ cả 5 nhóm giá -> gộp 2 nhóm cao cấp nhất (25-35M và 35M+) thành 1 nhóm để hiển thị gọn tối đa 4 ô
    if (grouped.length > 4) {
        const last = grouped.pop();
        grouped[grouped.length - 1].items = [...grouped[grouped.length - 1].items, ...last.items];
        grouped[grouped.length - 1].max = Infinity;
    }

    return grouped.map(g => {
        const prices = g.items.map(p => Number(p.price || 0));
        const actualMin = Math.min(...prices);
        const actualMax = Math.max(...prices);
        const isSinglePrice = g.items.length === 1 || Math.abs(actualMax - actualMin) < 200000;
        const title = isSinglePrice
            ? `Mức ${formatSurveyMillion(actualMin)}`
            : `Từ ${formatSurveyMillion(actualMin)} – ${formatSurveyMillion(actualMax)}`;

        const sampleNames = g.items.slice(0, 2).map(p => p.name);
        const desc = g.items.length > sampleNames.length
            ? `${sampleNames.join(', ')}...`
            : sampleNames.join(', ');

        return {
            min: Math.round(actualMin),
            max: Math.round(actualMax),
            title,
            desc,
            icon: g.icon,
            iconCls: g.iconCls
        };
    });
}

function selectMatchingBudgetBox(budgetGroup, minB, maxB, budgetSelected = false) {
    if (!budgetGroup) return;
    const boxes = Array.from(budgetGroup.querySelectorAll('.survey-option-box'));
    if (boxes.length === 0) return;

    // 1. Trường hợp chọn "Linh hoạt mọi mức giá" (0 - 0)
    if (budgetSelected && minB === 0 && maxB === 0) {
        const flex = boxes.find(b => Number(b.getAttribute('data-min')) === 0 && Number(b.getAttribute('data-max')) === 0);
        if (flex) flex.classList.add('active');
        return;
    }

    if (minB <= 0 && maxB <= 0) return;

    // 2. Khớp chính xác data-min & data-max
    let matched = boxes.find(b =>
        Number(b.getAttribute('data-min')) === minB &&
        Number(b.getAttribute('data-max')) === maxB
    );

    // 3. Nếu dữ liệu lưu từ khung giá cũ trước đây -> khớp ô có khoảng giá giao nhau nhiều nhất
    if (!matched) {
        const targetMax = maxB > 0 ? maxB : Infinity;
        let bestOverlap = 0;
        boxes.forEach(b => {
            const bMin = Number(b.getAttribute('data-min') || 0);
            const bMax = Number(b.getAttribute('data-max') || 0);
            if (bMin === 0 && bMax === 0) return;
            const overlapStart = Math.max(minB, bMin);
            const overlapEnd = Math.min(targetMax, bMax);
            if (overlapEnd >= overlapStart) {
                const overlap = (overlapEnd - overlapStart) + 1;
                if (overlap > bestOverlap) {
                    bestOverlap = overlap;
                    matched = b;
                }
            }
        });
    }

    if (matched) matched.classList.add('active');
}

/**
 * Đồng bộ Bước 2 (Ngân sách) theo ĐÚNG mức giá thực tế của (các) Hãng đã chọn ở Bước 1.
 * Tự động render lại các ô ngân sách theo giá bán thật trong kho của hãng đó (không hiển thị mốc giá ảo).
 */
function syncSurveyBudgetOptionsByBrands(restoreBudgetOverride = null) {
    const budgetGroup = document.getElementById('surveyBudgetGroup');
    if (!budgetGroup) return;

    const currentActive = budgetGroup.querySelector('.survey-option-box.active');
    const prevSelection = restoreBudgetOverride || (currentActive ? {
        minBudget: Number(currentActive.getAttribute('data-min') || 0),
        maxBudget: Number(currentActive.getAttribute('data-max') || 0),
        budgetSelected: true
    } : null);

    const selectedBrands = Array.from(document.querySelectorAll('#surveyBrandsGroup .survey-chip-card.active'))
        .map(el => el.getAttribute('data-value'))
        .filter(Boolean);
    const selectedBrandKeys = selectedBrands.map(b => b.trim().toLowerCase());
    const hintEl = document.getElementById('surveyBudgetBrandHint');

    if (surveyCatalogProducts.length === 0) {
        if (hintEl) hintEl.classList.add('d-none');
        return;
    }

    const brandProducts = selectedBrandKeys.length > 0
        ? surveyCatalogProducts.filter(p => selectedBrandKeys.includes(String(p.brand || '').trim().toLowerCase()))
        : surveyCatalogProducts;

    const buckets = buildDynamicBudgetBuckets(brandProducts);
    const realPrices = brandProducts.map(p => Number(p.price || 0)).filter(v => v >= 500000);
    const effectivePrices = realPrices.length > 0 ? realPrices : brandProducts.map(p => Number(p.price || 0)).filter(v => v > 0);
    const minBrandPrice = effectivePrices.length > 0 ? Math.min(...effectivePrices) : 0;
    const maxBrandPrice = effectivePrices.length > 0 ? Math.max(...effectivePrices) : 0;
    const realCount = realPrices.length > 0 ? realPrices.length : brandProducts.length;

    if (hintEl) {
        if (selectedBrands.length > 0 && realCount > 0) {
            hintEl.classList.remove('d-none');
            hintEl.innerHTML = `<i class="fas fa-info-circle text-primary me-1"></i>Hãng <strong>${selectedBrands.join(', ')}</strong> có các mức giá từ <strong>${formatSurveyMillion(minBrandPrice)}</strong> đến <strong>${formatSurveyMillion(maxBrandPrice)}</strong>.`;
        } else {
            hintEl.classList.add('d-none');
        }
    }

    const colClass = buckets.length === 1 ? 'col-12' : 'col-12 col-md-6';
    const cardsHtml = buckets.map(bk => `
        <div class="${colClass}">
            <div class="survey-option-box d-flex align-items-center gap-3" data-min="${bk.min}" data-max="${bk.max}" onclick="selectSurveySingleOption('#surveyBudgetGroup', this)">
                <span class="survey-check-dot"><i class="fas fa-check"></i></span>
                <div class="survey-opt-icon ${bk.iconCls}">
                    <i class="fas ${bk.icon}"></i>
                </div>
                <div>
                    <div class="fw-bold text-dark">${bk.title}</div>
                    <small class="text-muted d-block">${bk.desc}</small>
                </div>
            </div>
        </div>
    `).join('');

    const flexLabel = selectedBrands.length > 0 && realCount > 0
        ? `(${selectedBrands.join(', ')}: từ ${formatSurveyMillion(minBrandPrice)} – ${formatSurveyMillion(maxBrandPrice)})`
        : '(Ưu tiên máy phù hợp nhu cầu nhất)';

    budgetGroup.innerHTML = `
        ${cardsHtml}
        <div class="col-12">
            <div class="survey-option-box d-flex align-items-center justify-content-center gap-2 py-2" data-min="0" data-max="0" onclick="selectSurveySingleOption('#surveyBudgetGroup', this)">
                <span class="survey-check-dot"><i class="fas fa-check"></i></span>
                <i class="fas fa-wand-magic-sparkles text-primary"></i>
                <span class="fw-bold text-dark">Linh hoạt mọi mức giá</span>
                <small class="text-muted" id="surveyFlexibleBudgetSub">${flexLabel}</small>
            </div>
        </div>
    `;

    if (prevSelection) {
        selectMatchingBudgetBox(
            budgetGroup,
            Number(prevSelection.minBudget || 0),
            Number(prevSelection.maxBudget || 0),
            Boolean(prevSelection.budgetSelected)
        );
    }

    // Đồng bộ dây chuyền Bước 3 -> Bước 4 -> Bước 5 dựa trên tập sản phẩm thỏa Bước 1 (Hãng) + Bước 2 (Ngân sách đang chọn)
    syncSurveyOtherStepsByBrands(brandProducts);
}

/**
 * Lọc tập sản phẩm đang khớp với Bước 1 (Hãng) và Bước 2 (Ngân sách nếu đã chọn mức cụ thể)
 */
function filterProductsByCurrentBudget(brandProducts = []) {
    const activeBudget = document.querySelector('#surveyBudgetGroup .survey-option-box.active');
    if (!activeBudget) return brandProducts;
    const minB = Number(activeBudget.getAttribute('data-min') || 0);
    const maxB = Number(activeBudget.getAttribute('data-max') || 0);
    if (minB === 0 && maxB === 0) return brandProducts; // Linh hoạt mọi mức giá

    const effectiveMax = maxB > 0 ? maxB : Infinity;
    const inBudget = brandProducts.filter(p => {
        const pr = Number(p.price || 0);
        return pr >= minB && pr <= effectiveMax;
    });
    return inBudget.length > 0 ? inBudget : brandProducts;
}

function getSurveyProductSpecsText(product) {
    let specsObj = product?.specs || {};
    if (typeof specsObj === 'string') {
        try { specsObj = JSON.parse(specsObj); } catch (e) { specsObj = {}; }
    }
    specsObj = specsObj || {};
    return {
        specsObj,
        specsText: JSON.stringify(specsObj).toLowerCase(),
        nameLower: String(product?.name || '').toLowerCase(),
        descLower: String(product?.description || '').toLowerCase()
    };
}

function formatRangeValues(values, unit = '') {
    const nums = Array.from(new Set(values.map(Number).filter(v => Number.isFinite(v) && v > 0))).sort((a, b) => a - b);
    if (nums.length === 0) return '';
    if (nums.length === 1) return `${nums[0]}${unit}`;
    return `${nums[0]}–${nums[nums.length - 1]}${unit}`;
}

function productMatchesUsage(p, usageKey) {
    const { specsText, descLower } = getSurveyProductSpecsText(p);
    const ram = Number(p.ram || 0);
    if (usageKey === 'gaming') return ram >= 8 || /snapdragon 8|a17|a18|a20|a16|dimensity 9|gaming/i.test(specsText + ' ' + descLower);
    if (usageKey === 'camera') return /200mp|50mp|48mp|leica|hasselblad|zeiss|zoom|camera/i.test(specsText + ' ' + descLower);
    if (usageKey === 'battery') return /5000|5030|5400|5500|45w|67w|80w|90w|100w|120w|4685|4900/i.test(specsText);
    if (usageKey === 'daily') return Number(p.rating || 5) >= 4.5;
    return false;
}

function productMatchesRamLevel(p, level) {
    const ram = Number(p.ram || 0);
    const storage = Number(p.storage || 0);
    if (level === 'basic') return ram <= 8 && storage <= 128;
    if (level === 'standard') return ram >= 8 && storage === 256;
    if (level === 'high') return ram >= 12 && storage >= 512;
    return false;
}

/**
 * Đồng bộ dây chuyền Bước 3 (Nhu cầu) -> Bước 4 (RAM/Bộ nhớ) -> Bước 5 (Kiểu màn hình & Ưu đãi)
 * trên ĐÚNG tập máy thỏa mãn các bước đã chọn trước đó (Bước 1 Hãng + Bước 2 Ngân sách + ...).
 * Tùy chọn nào không có máy đáp ứng sẽ ẩn hoàn toàn và tự bỏ chọn (không hiển thị số lượng).
 */
function syncSurveyOtherStepsByBrands(brandProducts = []) {
    const realProducts = brandProducts.filter(p => Number(p.price || 0) >= 500000);
    const baseList = realProducts.length > 0 ? realProducts : brandProducts;
    if (!Array.isArray(baseList) || baseList.length === 0) return;

    // Bước 2 -> Bước 3: Lọc tiếp theo khoảng ngân sách đã chọn ở Bước 2
    const step3Pool = filterProductsByCurrentBudget(baseList);

    // --- BƯỚC 3: Nhu cầu sử dụng (#surveyUsageGroup) ---
    const usageGroup = document.getElementById('surveyUsageGroup');
    if (usageGroup) {
        const usageMatches = {
            gaming: step3Pool.filter(p => productMatchesUsage(p, 'gaming')),
            camera: step3Pool.filter(p => productMatchesUsage(p, 'camera')),
            battery: step3Pool.filter(p => productMatchesUsage(p, 'battery')),
            daily: step3Pool.filter(p => productMatchesUsage(p, 'daily'))
        };

        const visibleUsageCount = Object.values(usageMatches).filter(arr => arr.length > 0).length;
        const usageColCls = visibleUsageCount === 1 ? 'col-12' : 'col-12 col-md-6';

        usageGroup.querySelectorAll('.survey-option-box[data-value]').forEach(box => {
            const val = box.getAttribute('data-value');
            const matched = usageMatches[val] || [];
            const colEl = box.closest('[class*="col-"]');
            if (matched.length === 0) {
                box.classList.remove('active');
                if (colEl) colEl.classList.add('d-none');
            } else {
                if (colEl) colEl.className = usageColCls;
                if (val === 'battery') {
                    const mahList = matched.map(p => {
                        const { specsObj, specsText } = getSurveyProductSpecsText(p);
                        const m = String(specsObj['Pin'] || specsText).match(/(\d{4,5})\s*mah/i);
                        return m ? parseInt(m[1], 10) : 0;
                    }).filter(v => v > 0);
                    const mahRange = formatRangeValues(mahList, 'mAh');
                    const subEl = box.querySelector('small');
                    if (subEl && mahRange) {
                        subEl.textContent = `Dung lượng pin ${mahRange} dùng liên tục cả ngày`;
                    }
                }
            }
        });
    }

    // Bước 3 -> Bước 4: Lọc tiếp theo nhu cầu đã chọn ở Bước 3 (nếu có máy khớp)
    const selectedUsages = Array.from(document.querySelectorAll('#surveyUsageGroup .survey-option-box.active'))
        .map(el => el.getAttribute('data-value'))
        .filter(Boolean);
    let step4Pool = step3Pool;
    if (selectedUsages.length > 0) {
        const matchedUsagePool = step3Pool.filter(p => selectedUsages.some(u => productMatchesUsage(p, u)));
        if (matchedUsagePool.length > 0) step4Pool = matchedUsagePool;
    }

    // --- BƯỚC 4: Dung lượng RAM & Bộ nhớ (#surveyRamStorageGroup) ---
    const ramGroup = document.getElementById('surveyRamStorageGroup');
    if (ramGroup) {
        const ramMatches = {
            basic: step4Pool.filter(p => productMatchesRamLevel(p, 'basic')),
            standard: step4Pool.filter(p => productMatchesRamLevel(p, 'standard')),
            high: step4Pool.filter(p => productMatchesRamLevel(p, 'high'))
        };
        const titlePrefixMap = {
            basic: 'Cơ bản tiết kiệm',
            standard: 'Tiêu chuẩn phổ biến',
            high: 'Dung lượng khủng'
        };

        ramGroup.querySelectorAll('.survey-option-box[data-value]').forEach(box => {
            const val = box.getAttribute('data-value');
            const matched = ramMatches[val] || [];
            const colEl = box.closest('[class*="col-"]');
            if (matched.length === 0) {
                box.classList.remove('active');
                if (colEl) colEl.classList.add('d-none');
            } else {
                if (colEl) colEl.classList.remove('d-none');
                const ramStr = formatRangeValues(matched.map(p => p.ram), 'GB');
                const storageStr = formatRangeValues(matched.map(p => p.storage), 'GB');
                const titleEl = box.querySelector('.fw-bold');
                if (titleEl && ramStr && storageStr) {
                    titleEl.textContent = `${titlePrefixMap[val]} (RAM ${ramStr} / Bộ nhớ ${storageStr})`;
                }
            }
        });
    }

    // Bước 4 -> Bước 5: Lọc tiếp theo mức RAM/Bộ nhớ đã chọn ở Bước 4 (nếu có máy khớp)
    const activeRamEl = document.querySelector('#surveyRamStorageGroup .survey-option-box.active');
    const selectedRamLevel = activeRamEl ? activeRamEl.getAttribute('data-value') : '';
    let step5Pool = step4Pool;
    if (selectedRamLevel) {
        const matchedRamPool = step4Pool.filter(p => productMatchesRamLevel(p, selectedRamLevel));
        if (matchedRamPool.length > 0) step5Pool = matchedRamPool;
    }

    // --- BƯỚC 5: Kiểu dáng màn hình (#surveyScreenGroup) & Ưu đãi ---
    const screenGroup = document.getElementById('surveyScreenGroup');
    if (screenGroup) {
        const screenMatches = { large: [], compact: [], foldable: [] };
        const screenInches = { large: [], compact: [], foldable: [] };

        step5Pool.forEach(p => {
            const { specsObj, specsText, nameLower, descLower } = getSurveyProductSpecsText(p);
            const screenRaw = String(specsObj['Màn hình'] || specsObj.screen || specsText);
            const sizeMatch = screenRaw.match(/(\d+(?:\.\d+)?)\s*(?:"|''|inch)/i);
            const inch = sizeMatch ? parseFloat(sizeMatch[1]) : null;
            const isFoldable = /flip|fold|gập|duo|phụ/i.test(nameLower + ' ' + specsText + ' ' + descLower);

            if (isFoldable) {
                screenMatches.foldable.push(p);
                if (inch) screenInches.foldable.push(inch);
            } else if ((inch !== null && inch >= 6.5) || /6\.6|6\.7|6\.8|6\.9|pro max|ultra|plus/i.test(nameLower + ' ' + specsText)) {
                screenMatches.large.push(p);
                if (inch) screenInches.large.push(inch);
            } else {
                screenMatches.compact.push(p);
                if (inch) screenInches.compact.push(inch);
            }
        });

        const visibleKeys = Object.keys(screenMatches).filter(k => screenMatches[k].length > 0);
        const colCls = visibleKeys.length === 1 ? 'col-12' : visibleKeys.length === 2 ? 'col-12 col-md-6' : 'col-12 col-md-4';

        const screenDescTail = {
            large: 'xem phim, chiến game đã',
            compact: 'dễ cầm nắm bằng 1 tay',
            foldable: 'thiết kế gập thời thượng, độc đáo'
        };

        screenGroup.querySelectorAll('.survey-option-box[data-value]').forEach(box => {
            const val = box.getAttribute('data-value');
            const matched = screenMatches[val] || [];
            const colEl = box.closest('[class*="col-"]');
            if (matched.length === 0) {
                box.classList.remove('active');
                if (colEl) colEl.classList.add('d-none');
            } else {
                if (colEl) {
                    colEl.className = colCls;
                }
                const inchStr = formatRangeValues(screenInches[val], '"');
                const subEl = box.querySelector('small');
                if (subEl) {
                    subEl.textContent = inchStr
                        ? `${inchStr} ${screenDescTail[val]}`
                        : screenDescTail[val];
                }
            }
        });
    }

    // Ẩn công tắc ưu tiên khuyến mãi nếu tập máy thỏa điều kiện không có máy nào đang giảm giá
    const discountToggle = document.getElementById('surveyPrioritizeDiscount');
    const discountBox = discountToggle ? discountToggle.closest('.form-check') : null;
    if (discountToggle && discountBox) {
        const hasDiscount = step5Pool.some(p => Number(p.discount || 0) > 0);
        discountBox.classList.toggle('d-none', !hasDiscount);
        if (!hasDiscount) discountToggle.checked = false;
    }
}

function getCurrentSelectedBrandProducts() {
    if (surveyCatalogProducts.length === 0) return [];
    const selectedBrandKeys = Array.from(document.querySelectorAll('#surveyBrandsGroup .survey-chip-card.active'))
        .map(el => String(el.getAttribute('data-value') || '').trim().toLowerCase())
        .filter(Boolean);
    return selectedBrandKeys.length > 0
        ? surveyCatalogProducts.filter(p => selectedBrandKeys.includes(String(p.brand || '').trim().toLowerCase()))
        : surveyCatalogProducts;
}

function toggleSurveyMultiChip(el) {
    if (!el) return;
    el.classList.toggle('active');
    if (el.closest('#surveyBrandsGroup')) {
        syncSurveyBudgetOptionsByBrands();
    } else if (el.closest('#surveyUsageGroup')) {
        syncSurveyOtherStepsByBrands(getCurrentSelectedBrandProducts());
    }
    updateSurveyModalStepUI();
}

function selectSurveySingleOption(groupSelector, el) {
    const group = document.querySelector(groupSelector);
    if (!group || !el) return;
    if (el.classList.contains('survey-option-disabled') || el.getAttribute('aria-disabled') === 'true') {
        if (typeof showNotification === 'function') {
            showNotification('Hãng bạn đã chọn ở Bước 1 hiện không có sản phẩm trong khoảng ngân sách này!', 'warning');
        }
        return;
    }
    group.querySelectorAll('.survey-option-box').forEach(item => item.classList.remove('active'));
    el.classList.add('active');
    if (groupSelector === '#surveyBudgetGroup' || groupSelector === '#surveyRamStorageGroup') {
        syncSurveyOtherStepsByBrands(getCurrentSelectedBrandProducts());
    }
    updateSurveyModalStepUI();
}

/**
 * Thu thập trạng thái hiện tại của 5 câu hỏi khảo sát trên Modal
 * và tính toán số câu đã trả lời (X/5) cùng câu hỏi đầu tiên còn thiếu
 */
function collectCurrentSurveyFormState() {
    // Câu 1: Thương hiệu yêu thích
    const favoriteBrands = Array.from(document.querySelectorAll('#surveyBrandsGroup .survey-chip-card.active'))
        .map(el => el.getAttribute('data-value'))
        .filter(Boolean);

    // Câu 2: Khoảng ngân sách
    const activeBudget = document.querySelector('#surveyBudgetGroup .survey-option-box.active');
    const budgetSelected = Boolean(activeBudget);
    const minBudget = activeBudget ? Number(activeBudget.getAttribute('data-min') || 0) : 0;
    const maxBudget = activeBudget ? Number(activeBudget.getAttribute('data-max') || 0) : 0;

    // Câu 3: Mục đích sử dụng chính
    const usageNeeds = Array.from(document.querySelectorAll('#surveyUsageGroup .survey-option-box.active'))
        .map(el => el.getAttribute('data-value'))
        .filter(Boolean);

    // Câu 4: Mức RAM & Bộ nhớ
    const activeRamStorage = document.querySelector('#surveyRamStorageGroup .survey-option-box.active');
    const ramStorageLevel = activeRamStorage ? activeRamStorage.getAttribute('data-value') : '';

    // Câu 5: Kiểu màn hình
    const activeScreen = document.querySelector('#surveyScreenGroup .survey-option-box.active');
    const screenPreference = activeScreen ? activeScreen.getAttribute('data-value') : '';

    // Phụ kiện đi kèm & Ưu tiên giảm giá
    const accessoryTypes = Array.from(document.querySelectorAll('#surveyAccessoriesGroup .survey-option-box.active'))
        .map(el => el.getAttribute('data-value'))
        .filter(Boolean);
    const prioritizeDiscount = Boolean(document.getElementById('surveyPrioritizeDiscount')?.checked);

    const stepStatus = {
        1: favoriteBrands.length > 0,
        2: budgetSelected,
        3: usageNeeds.length > 0,
        4: Boolean(ramStorageLevel),
        5: Boolean(screenPreference)
    };
    const completedCount = Object.values(stepStatus).filter(Boolean).length;

    let firstIncompleteStep = 1;
    for (let s = 1; s <= 5; s++) {
        if (!stepStatus[s]) {
            firstIncompleteStep = s;
            break;
        }
    }

    return {
        payload: {
            favoriteBrands,
            minBudget,
            maxBudget,
            budgetSelected,
            usageNeeds,
            ramStorageLevel,
            screenPreference,
            accessoryTypes,
            prioritizeDiscount,
            lastStep: currentSurveyStep
        },
        stepStatus,
        completedCount,
        firstIncompleteStep
    };
}

/**
 * Khôi phục các câu trả lời đã lưu trước đó lên giao diện Modal Khảo sát
 */
function restoreSurveySelectionsToModal(survey) {
    const modalEl = document.getElementById('onboardingSurveyModal');
    if (!modalEl) return;

    modalEl.querySelectorAll('.survey-chip-card.active, .survey-option-box.active').forEach(el => {
        el.classList.remove('active');
    });
    const discountToggle = document.getElementById('surveyPrioritizeDiscount');
    if (discountToggle) {
        discountToggle.checked = false;
    }

    if (!survey || typeof survey !== 'object') return;

    // Câu 1: Thương hiệu
    if (Array.isArray(survey.favoriteBrands)) {
        survey.favoriteBrands.forEach(brand => {
            const chip = modalEl.querySelector(`#surveyBrandsGroup .survey-chip-card[data-value="${brand}"]`);
            if (chip) chip.classList.add('active');
        });
    }

    // Câu 2: Ngân sách (đồng bộ theo hãng vừa khôi phục ở Câu 1)
    const hasBudget = Boolean(survey.budgetSelected) || Number(survey.minBudget || 0) > 0 || Number(survey.maxBudget || 0) > 0;
    const budgetOverride = hasBudget ? {
        minBudget: Number(survey.minBudget || 0),
        maxBudget: Number(survey.maxBudget || 0),
        budgetSelected: Boolean(survey.budgetSelected)
    } : null;

    if (surveyCatalogProducts.length > 0) {
        syncSurveyBudgetOptionsByBrands(budgetOverride);
    } else if (hasBudget) {
        selectMatchingBudgetBox(
            modalEl.querySelector('#surveyBudgetGroup'),
            budgetOverride.minBudget,
            budgetOverride.maxBudget,
            budgetOverride.budgetSelected
        );
    }

    // Câu 3: Nhu cầu sử dụng
    if (Array.isArray(survey.usageNeeds)) {
        survey.usageNeeds.forEach(need => {
            const box = modalEl.querySelector(`#surveyUsageGroup .survey-option-box[data-value="${need}"]`);
            if (box) box.classList.add('active');
        });
    }

    // Câu 4: RAM & Bộ nhớ
    if (survey.ramStorageLevel) {
        const ramBox = modalEl.querySelector(`#surveyRamStorageGroup .survey-option-box[data-value="${survey.ramStorageLevel}"]`);
        if (ramBox) ramBox.classList.add('active');
    }

    // Câu 5: Màn hình & Ưu đãi
    if (survey.screenPreference) {
        const screenBox = modalEl.querySelector(`#surveyScreenGroup .survey-option-box[data-value="${survey.screenPreference}"]`);
        if (screenBox) screenBox.classList.add('active');
    }
    if (discountToggle && survey.prioritizeDiscount) {
        discountToggle.checked = true;
    }
}

function updateSurveyModalStepUI() {
    const stepSubtitles = {
        1: 'Bước 1/5 • Chọn thương hiệu yêu thích',
        2: 'Bước 2/5 • Khoảng ngân sách dự kiến',
        3: 'Bước 3/5 • Nhu cầu sử dụng thực tế',
        4: 'Bước 4/5 • Dung lượng RAM & Bộ nhớ',
        5: 'Bước 5/5 • Kiểu dáng màn hình & Ưu đãi'
    };

    for (let i = 1; i <= 5; i++) {
        const pane = document.getElementById(`surveyStep${i}`);
        if (pane) {
            pane.classList.toggle('d-none', i !== currentSurveyStep);
        }
    }

    const state = collectCurrentSurveyFormState();

    const badgeEl = document.getElementById('surveyStepBadge');
    if (badgeEl) {
        badgeEl.textContent = `Câu ${currentSurveyStep} / 5 • Đã điền ${state.completedCount}/5`;
    }

    const subtitleEl = document.getElementById('surveyStepSubtitle');
    if (subtitleEl && stepSubtitles[currentSurveyStep]) {
        subtitleEl.textContent = `${stepSubtitles[currentSurveyStep]} (Hoàn thành: ${state.completedCount}/5 câu)`;
    }

    const progressEl = document.getElementById('surveyProgressBar');
    if (progressEl) {
        progressEl.style.width = `${currentSurveyStep * 20}%`;
    }

    const prevBtn = document.getElementById('btnSurveyPrev');
    const nextBtn = document.getElementById('btnSurveyNext');
    const submitBtn = document.getElementById('btnSurveySubmit');

    if (prevBtn) prevBtn.classList.toggle('d-none', currentSurveyStep === 1);
    if (nextBtn) nextBtn.classList.toggle('d-none', currentSurveyStep === 5);
    if (submitBtn) submitBtn.classList.toggle('d-none', currentSurveyStep !== 5);
}

function changeSurveyStep(delta) {
    const nextStep = currentSurveyStep + delta;
    if (nextStep < 1 || nextStep > 5) return;
    currentSurveyStep = nextStep;
    if (currentSurveyStep >= 2) {
        syncSurveyBudgetOptionsByBrands();
    }
    updateSurveyModalStepUI();

    // Tự động lưu tiến độ tạm thời (lastStep & các câu đã chọn) để nếu thoát đột ngột lần đăng nhập sau sẽ mở đúng câu đang làm
    const state = collectCurrentSurveyFormState();
    saveLocalSurveyData(state.payload);
    setUserSurveyStatusInStorage(state.completedCount >= 5, state.completedCount, currentSurveyStep);
    if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
        PersonalizationService.submitOnboardingSurvey(state.payload, 8).catch(() => {});
    }
}

function openOnboardingSurveyModal(isManualOpen = false, resumeStepOverride = null, savedSurveyData = null) {
    // Chốt chặn bắt buộc: Tuyệt đối không mở Form Khảo Sát khi chưa đăng nhập
    const isLoggedIn = typeof AuthService !== 'undefined' && AuthService.isAuthenticated();
    if (!isLoggedIn) {
        return;
    }

    const modalEl = document.getElementById('onboardingSurveyModal');
    if (!modalEl || typeof bootstrap === 'undefined') return;

    // Khôi phục dữ liệu các câu đã chọn trước đó (nếu có)
    const surveyToRestore = savedSurveyData || getLocalSurveyData();
    const savedBudgetOverride = (surveyToRestore && (Boolean(surveyToRestore.budgetSelected) || Number(surveyToRestore.minBudget || 0) > 0 || Number(surveyToRestore.maxBudget || 0) > 0))
        ? {
            minBudget: Number(surveyToRestore.minBudget || 0),
            maxBudget: Number(surveyToRestore.maxBudget || 0),
            budgetSelected: Boolean(surveyToRestore.budgetSelected)
        }
        : null;
    restoreSurveySelectionsToModal(surveyToRestore);
    syncSurveyBudgetOptionsByBrands(savedBudgetOverride);
    ensureSurveyCatalogProducts().then(() => {
        syncSurveyBudgetOptionsByBrands(savedBudgetOverride);
        updateSurveyModalStepUI();
    });

    const state = collectCurrentSurveyFormState();
    let targetStep = 1;
    if (resumeStepOverride && resumeStepOverride >= 1 && resumeStepOverride <= 5) {
        targetStep = Number(resumeStepOverride);
    } else if (!isManualOpen && state.completedCount > 0 && state.completedCount < 5) {
        targetStep = state.firstIncompleteStep;
    } else if (!isManualOpen && surveyToRestore?.lastStep && state.completedCount < 5) {
        targetStep = Math.min(5, Math.max(1, Number(surveyToRestore.lastStep)));
    }

    currentSurveyStep = targetStep;
    updateSurveyModalStepUI();

    if (!onboardingModalInstance) {
        onboardingModalInstance = new bootstrap.Modal(modalEl, {
            backdrop: isManualOpen ? true : 'static',
            keyboard: true
        });
    }
    onboardingModalInstance.show();

    if (!isManualOpen && state.completedCount > 0 && state.completedCount < 5 && typeof showNotification === 'function') {
        showNotification(`Bạn đã hoàn thành ${state.completedCount}/5 câu khảo sát. Mời bạn tiếp tục từ Câu ${currentSurveyStep} để đủ 5/5 câu!`, 'info');
    }
}

/**
 * Xử lý khi người dùng bấm "Để sau" (Skip tạm thời)
 * - Lưu tiến độ các câu đã chọn + vị trí câu hiện tại (lastStep) lên Backend
 * - Nếu chưa đủ 5/5 câu: Giữ isSurveyCompleted = false để lần đăng nhập tiếp theo tự động mở lại ngay tại câu đang dở
 */
function skipOnboardingSurvey() {
    sessionStorage.setItem(ONBOARDING_SKIPPED_KEY, 'true');

    const state = collectCurrentSurveyFormState();
    saveLocalSurveyData(state.payload);

    const isFullDone = state.completedCount >= 5;
    const resumeAt = isFullDone ? 5 : (state.stepStatus[currentSurveyStep] ? state.firstIncompleteStep : currentSurveyStep);
    setUserSurveyStatusInStorage(isFullDone, state.completedCount, resumeAt);

    if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
        PersonalizationService.submitOnboardingSurvey({
            ...state.payload,
            lastStep: resumeAt,
            skip: false
        }, 8).catch(() => {});
    }

    if (onboardingModalInstance) {
        onboardingModalInstance.hide();
    }
    const popBtn = document.querySelector('#recommenderFilterTabs .recommender-tab[data-filter="popularity"]');
    switchRecommenderFilter('popularity', popBtn);

    if (typeof showNotification === 'function') {
        if (isFullDone) {
            showNotification('Đã lưu đủ 5/5 câu khảo sát sở thích của bạn!', 'success');
        } else {
            showNotification(`Đã lưu tiến độ khảo sát (${state.completedCount}/5 câu). Lần đăng nhập tiếp theo hệ thống sẽ mở lại từ Câu ${resumeAt}!`, 'info');
        }
    }
}

/**
 * Thu thập dữ liệu 5 câu hỏi từ Modal và gửi lên Backend lưu vào user_preferences + nhận gợi ý
 * Nếu khách hàng chưa chọn đủ 5/5 câu: Lưu tiến độ hiện tại và chuyển tới câu còn thiếu để điền cho đủ 5/5
 */
async function submitOnboardingSurveyForm() {
    const state = collectCurrentSurveyFormState();
    const surveyPayload = state.payload;

    // Kiểm tra nếu chưa điền đủ 5/5 câu thì lưu tiến độ tạm thời và nhảy tới câu còn thiếu
    if (state.completedCount < 5) {
        saveLocalSurveyData(surveyPayload);
        setUserSurveyStatusInStorage(false, state.completedCount, state.firstIncompleteStep);
        if (typeof AuthService !== 'undefined' && AuthService.isAuthenticated()) {
            PersonalizationService.submitOnboardingSurvey({
                ...surveyPayload,
                lastStep: state.firstIncompleteStep
            }, 8).catch(() => {});
        }
        currentSurveyStep = state.firstIncompleteStep;
        updateSurveyModalStepUI();
        if (typeof showNotification === 'function') {
            showNotification(`Bạn mới hoàn thành ${state.completedCount}/5 câu. Vui lòng chọn thêm Câu ${state.firstIncompleteStep} để hoàn tất đủ 5/5 câu khảo sát!`, 'warning');
        }
        return;
    }

    const submitBtn = document.getElementById('btnSurveySubmit');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang phân tích sở thích...';
    }

    try {
        saveLocalSurveyData(surveyPayload);
        renderActiveSurveySummary(surveyPayload);

        const res = await PersonalizationService.submitOnboardingSurvey(surveyPayload, 8);
        const data = (res && res.data) || res || {};
        const products = data.products || [];
        const accessories = data.accessories || [];

        // Đã trả lời đủ 5/5 câu -> Khóa isSurveyCompleted = true
        markUserSurveyCompletedInStorage();

        const container = document.getElementById('personalizedProducts');
        if (container && products.length > 0) {
            updatePersonalizedExclusionSet(products);
            container.innerHTML = products.map(p => renderPersonalizedProductCard(p)).join('');
            if (typeof window.reloadHomeCatalogSections === 'function') {
                window.reloadHomeCatalogSections();
            }
        }

        const accWrapper = document.getElementById('personalizedAccessoriesWrapper');
        const accContainer = document.getElementById('personalizedAccessories');
        if (accWrapper && accContainer) {
            if (accessories.length > 0) {
                accWrapper.classList.remove('d-none');
                accContainer.innerHTML = accessories.map(a => renderAccessoryCard(a)).join('');
            } else {
                accWrapper.classList.add('d-none');
            }
        }

        // Đặt tab active sang Content-based / Hybrid
        const contentTab = document.querySelector('#recommenderFilterTabs .recommender-tab[data-filter="content"]');
        if (contentTab) {
            document.querySelectorAll('#recommenderFilterTabs .recommender-tab').forEach(b => b.classList.remove('active'));
            contentTab.classList.add('active');
        }

        if (onboardingModalInstance) {
            onboardingModalInstance.hide();
        }

        if (typeof showNotification === 'function') {
            showNotification('Đã hoàn tất đủ 5/5 câu khảo sát và cá nhân hóa danh sách sản phẩm cho bạn!', 'success');
        }

        const sectionEl = document.getElementById('personalizedSection');
        if (sectionEl) {
            sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    } catch (err) {
        console.error('[submitOnboardingSurveyForm] Lỗi:', err);
        markUserSurveyCompletedInStorage();
        if (typeof showNotification === 'function') {
            showNotification('Đã lưu đủ 5/5 câu khảo sát sở thích của bạn!', 'info');
        }
        if (onboardingModalInstance) onboardingModalInstance.hide();
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-check-circle me-1"></i> Hoàn tất & Xem gợi ý';
        }
    }
}

/**
 * Khởi tạo luồng Cá nhân hóa & Tự động kiểm tra tiến độ 5 câu khảo sát ngay khi vào Trang chủ
 * - Nếu tài khoản đã đủ 5/5 câu (ví dụ Huy: 5/5): Không tự bật lại form.
 * - Nếu tài khoản chưa đủ 5/5 câu (ví dụ i: 3/5): Tự động bật form khảo sát và nhảy thẳng tới câu đang dở (Câu 3).
 */
async function initPersonalizationAndSurvey() {
    const isLoggedIn = typeof AuthService !== 'undefined' && AuthService.isAuthenticated();
    const currentUser = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;
    const surveyTriggerBtn = document.querySelector('button[onclick*="openOnboardingSurveyModal"]');
    const sectionHeading = document.getElementById('personalizedSectionHeading');
    const sectionIcon = document.getElementById('personalizedSectionIcon');
    const filterLegend = document.getElementById('personalizedFilterLegend');
    const subtitleEl = document.getElementById('personalizedSubtitle');

    // 1. Khi CHƯA đăng nhập:
    // - KHÔNG hiển thị "Gợi ý dành riêng cho bạn"
    // - Tự động đẩy sản phẩm của Lọc độ phổ biến lên với tiêu đề "Sản phẩm phổ biến nhất" (icon fa-fire text-danger)
    // - Tuyệt đối KHÔNG hiện Form Khảo Sát và ẩn nút khảo sát
    if (!isLoggedIn || !currentUser) {
        if (sectionHeading) {
            sectionHeading.textContent = 'Sản phẩm phổ biến nhất';
        }
        if (sectionIcon) {
            sectionIcon.className = 'fas fa-fire text-danger me-2';
        }
        if (surveyTriggerBtn) {
            surveyTriggerBtn.classList.add('d-none');
        }
        if (filterLegend) filterLegend.classList.add('d-none');
        if (subtitleEl) subtitleEl.textContent = 'Top sản phẩm bán chạy, đánh giá cao và được quan tâm nhiều nhất';
        renderActiveSurveySummary(null);
        if (onboardingModalInstance) {
            onboardingModalInstance.hide();
        }
        await loadPersonalizedRecommendations('popularity');
        return;
    }

    // 2. Khi ĐÃ đăng nhập:
    // - Hiển thị tiêu đề "Gợi ý thông minh cho bạn (Hybrid AI)"
    // - Hiển thị nút khảo sát và đồng bộ tiến độ X/5 câu từ Database
    if (sectionHeading) {
        sectionHeading.textContent = 'Gợi ý thông minh cho bạn (Hybrid AI)';
    }
    if (sectionIcon) {
        sectionIcon.className = 'fas fa-magic text-primary me-2';
    }
    if (surveyTriggerBtn) {
        surveyTriggerBtn.classList.remove('d-none');
    }
    if (filterLegend) filterLegend.classList.remove('d-none');

    const localSurvey = getLocalSurveyData();
    if (localSurvey) {
        renderActiveSurveySummary(localSurvey);
    }

    // Nạp trước danh mục sản phẩm để Bước 2 Form khảo sát đồng bộ ngay khung ngân sách theo hãng đã chọn
    ensureSurveyCatalogProducts();

    try {
        const statusRes = await PersonalizationService.getOnboardingStatus();
        const status = (statusRes && statusRes.data) || statusRes || {};

        let mergedSurvey = localSurvey || null;
        if (status.preference) {
            const rawSurveyData = status.preference.surveyData || {};
            mergedSurvey = {
                favoriteBrands: status.preference.favoriteBrands || [],
                minBudget: status.preference.minBudget || 0,
                maxBudget: status.preference.maxBudget || 0,
                ...rawSurveyData
            };
            saveLocalSurveyData(mergedSurvey);
            renderActiveSurveySummary(mergedSurvey);
        }

        const completedCount = Number(status.completedCount ?? currentUser.surveyCompletedCount ?? 0);
        const resumeStep = Number(status.resumeStep ?? currentUser.surveyResumeStep ?? 1);

        if (status.isSurveyCompleted === true && completedCount >= 5) {
            markUserSurveyCompletedInStorage();
        } else {
            // Chưa đủ 5/5 câu -> Cập nhật trạng thái chưa hoàn tất và tự động mở lại ngay tại câu hỏi đang dở
            setUserSurveyStatusInStorage(false, completedCount, resumeStep);
            setTimeout(() => openOnboardingSurveyModal(false, resumeStep, mergedSurvey), 350);
        }
    } catch (e) {
        // Fallback nếu không gọi được API trạng thái
        if (!currentUser.isSurveyCompleted) {
            const fallbackStep = Number(currentUser.surveyResumeStep || 1);
            setTimeout(() => openOnboardingSurveyModal(false, fallbackStep, localSurvey), 350);
        }
    }

    await loadPersonalizedRecommendations('hybrid');
}

document.addEventListener('DOMContentLoaded', function() {
    initPersonalizationAndSurvey();
});
