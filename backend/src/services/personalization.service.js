const personalizationRepo = require('../repositories/personalization.repository');
const productRepo = require('../repositories/product.repository');
const userRepo = require('../repositories/user.repository');
const { Product } = require('../models');

function parseJsonSafe(val, fallback = null) {
    if (val === null || val === undefined) return fallback;
    if (typeof val === 'object') return val;
    if (typeof val === 'string') {
        try {
            return JSON.parse(val);
        } catch (e) {
            return fallback;
        }
    }
    return fallback;
}

class PersonalizationService {
    // ==========================================
    // 1. SỔ ĐỊA CHỈ
    // ==========================================
    async getAddresses(userId) {
        return await personalizationRepo.getAddresses(userId);
    }

    async addAddress(userId, addressData) {
        const existingAddresses = await personalizationRepo.getAddresses(userId);
        if (existingAddresses.length === 0 || addressData.isDefault) {
            await personalizationRepo.resetDefaultAddresses(userId);
            addressData.isDefault = true;
        }

        return await personalizationRepo.createAddress({
            userId,
            ...addressData,
            district: addressData.district || ''
        });
    }

    async updateAddress(id, userId, addressData) {
        if (addressData.isDefault) {
            await personalizationRepo.resetDefaultAddresses(userId);
        }
        const updated = await personalizationRepo.updateAddress(id, userId, addressData);
        if (!updated) {
            throw new Error('Địa chỉ không tồn tại hoặc không thuộc quyền sở hữu');
        }
        return updated;
    }

    async setDefaultAddress(id, userId) {
        const target = await personalizationRepo.getAddressById(id, userId);
        if (!target) {
            throw new Error('Địa chỉ không tồn tại hoặc không thuộc quyền sở hữu');
        }
        await personalizationRepo.resetDefaultAddresses(userId);
        return await personalizationRepo.updateAddress(id, userId, { isDefault: true });
    }

    async deleteAddress(id, userId) {
        const target = await personalizationRepo.getAddressById(id, userId);
        if (!target) {
            throw new Error('Địa chỉ không tồn tại hoặc không thể xóa');
        }
        await personalizationRepo.deleteAddress(id, userId);

        // Nếu vừa xóa địa chỉ mặc định và vẫn còn địa chỉ khác -> tự động chọn địa chỉ mới nhất làm mặc định
        if (target.isDefault) {
            const remaining = await personalizationRepo.getAddresses(userId);
            if (remaining.length > 0 && !remaining.some(a => a.isDefault)) {
                await personalizationRepo.updateAddress(remaining[0].id, userId, { isDefault: true });
            }
        }
        return true;
    }

    // ==========================================
    // 2. SẢN PHẨM YÊU THÍCH (Wishlist)
    // ==========================================
    async getWishlist(userId) {
        const items = await personalizationRepo.getWishlist(userId);
        return items.map(item => item.product).filter(Boolean);
    }

    async toggleWishlist(userId, productId) {
        const product = await productRepo.findById(productId);
        if (!product) {
            throw new Error('Sản phẩm không tồn tại');
        }

        const existing = await personalizationRepo.checkWishlist(userId, productId);
        if (existing) {
            await personalizationRepo.removeWishlist(userId, productId);
            return { wishlisted: false, message: 'Đã xóa khỏi danh sách yêu thích' };
        } else {
            await personalizationRepo.addWishlist(userId, productId);
            return { wishlisted: true, message: 'Đã thêm vào danh sách yêu thích' };
        }
    }

    async checkWishlistStatus(userId, productId) {
        const item = await personalizationRepo.checkWishlist(userId, productId);
        return { isWishlisted: !!item };
    }

    // ==========================================
    // 3. LỊCH SỬ XEM HÀNG
    // ==========================================
    async recordProductView(userId, productId, options = {}) {
        const product = await productRepo.findById(productId);
        if (!product) return null;
        return await personalizationRepo.recordView(userId, productId, options);
    }

    async getRecentlyViewed(userId, limit = 8) {
        const history = await personalizationRepo.getBrowsingHistory(userId, limit);
        return history.map(item => ({
            ...item.product?.toJSON(),
            viewCount: item.viewCount,
            lastViewedAt: item.lastViewedAt
        })).filter(item => item.id);
    }

    async clearHistory(userId) {
        return await personalizationRepo.clearBrowsingHistory(userId);
    }

    // =========================================================================
    // 4. BA BỘ LỌC CÁ NHÂN HÓA (THREE RECOMMENDER FILTERING ENGINES)
    // =========================================================================

    /**
     * BỘ LỌC 1: LỌC ĐỘ PHỔ BIẾN (Popularity-based Filtering)
     * Gợi ý các sản phẩm hot nhất, bán chạy nhất, nhiều sao nhất toàn sàn.
     * Thích hợp cho người dùng mới (Cold-Start) hoặc hiển thị tại Trang chủ.
     */
    async recommendByPopularity(limit = 8) {
        return await personalizationRepo.getPopularProducts(limit);
    }

    async recordCartAddition(productId, count = 1) {
        return await personalizationRepo.recordCartAdd(productId, count);
    }

    /**
     * Chấm điểm độ phù hợp của 1 sản phẩm dựa trên Bộ 6 câu hỏi khảo sát (Onboarding Survey)
     * và lịch sử tương tác của người dùng.
     */
    scoreProductByCriteria(product, criteria = {}) {
        const p = typeof product.toJSON === 'function' ? product.toJSON() : { ...product };
        const specs = parseJsonSafe(p.specs, {}) || {};
        const specsText = JSON.stringify(specs).toLowerCase();
        const nameLower = (p.name || '').toLowerCase();
        const descLower = (p.description || '').toLowerCase();
        const price = Number(p.price || 0);
        const ram = Number(p.ram || 0);
        const storage = Number(p.storage || 0);

        let score = 20; // Điểm cơ sở
        const matchReasons = [];

        // Câu 1: Thương hiệu yêu thích từ Khảo sát (favoriteBrands) vs Hãng từng mua trong lịch sử (historyBrands)
        const favoriteBrands = Array.isArray(criteria.favoriteBrands) ? criteria.favoriteBrands : [];
        const historyBrands = Array.isArray(criteria.historyBrands) ? criteria.historyBrands : [];
        const pBrandLower = String(p.brand || '').toLowerCase();
        const matchedSurveyBrand = favoriteBrands.some(b => String(b).toLowerCase() === pBrandLower);
        if (matchedSurveyBrand) {
            score += 22;
            matchReasons.push(`Đúng hãng ${p.brand}`);
        } else if (historyBrands.some(b => String(b).toLowerCase() === pBrandLower)) {
            score += 10;
            matchReasons.push(`Cùng hãng đã mua (${p.brand})`);
        }

        // Câu 2: Khoảng ngân sách (minBudget, maxBudget)
        const minBudget = Number(criteria.minBudget || 0);
        const maxBudget = Number(criteria.maxBudget || 0);
        if (minBudget > 0 || maxBudget > 0) {
            const effectiveMax = maxBudget > 0 ? maxBudget : Infinity;
            if (price >= minBudget && price <= effectiveMax) {
                score += 18;
                matchReasons.push('Đúng tầm ngân sách');
            } else if (price >= minBudget * 0.75 && price <= (effectiveMax === Infinity ? Infinity : effectiveMax * 1.25)) {
                score += 7;
            } else if ((effectiveMax !== Infinity && price > effectiveMax * 1.35) || (minBudget > 0 && price < minBudget * 0.45)) {
                score -= 10;
            }
        }

        // Câu 3: Mục đích sử dụng chính (usageNeeds: ['gaming', 'camera', 'battery', 'daily'])
        const usageNeeds = Array.isArray(criteria.usageNeeds) ? criteria.usageNeeds : [];
        if (usageNeeds.includes('gaming')) {
            if (ram >= 8 || /snapdragon 8|a17|a16|dimensity 9|gaming/i.test(specsText + ' ' + descLower)) {
                score += 10;
                matchReasons.push('Hiệu năng Chiến Game mạnh');
            }
        }
        if (usageNeeds.includes('camera')) {
            if (/200mp|50mp|48mp|leica|hasselblad|zoom|camera/i.test(specsText + ' ' + descLower)) {
                score += 10;
                matchReasons.push('Camera chụp/quay sắc nét');
            }
        }
        if (usageNeeds.includes('battery')) {
            if (/5000|45w|67w|80w|90w|100w|120w|4422/i.test(specsText)) {
                score += 10;
                matchReasons.push('Pin bền & Sạc nhanh');
            }
        }
        if (usageNeeds.includes('daily')) {
            if (Number(p.rating || 5) >= 4.5) {
                score += 8;
                matchReasons.push('Ổn định cho công việc & học tập');
            }
        }

        // Câu 4: Mức cấu hình RAM & Bộ nhớ (ramStorageLevel: 'basic' | 'standard' | 'high')
        const ramStorageLevel = criteria.ramStorageLevel || '';
        if (ramStorageLevel === 'basic' && (ram <= 8 || storage <= 128)) {
            score += 10;
            matchReasons.push(`Cấu hình tiết kiệm ${ram}GB/${storage}GB`);
        } else if (ramStorageLevel === 'standard' && ram >= 8 && storage === 256) {
            score += 11;
            matchReasons.push(`Đa nhiệm mượt ${ram}GB/${storage}GB`);
        } else if (ramStorageLevel === 'high' && (ram >= 12 && storage >= 512)) {
            score += 14;
            matchReasons.push(`Bộ nhớ khủng ${ram}GB/${storage}GB`);
        }

        // Câu 5: Kiểu dáng & Kích thước màn hình (screenPreference: 'large' | 'compact' | 'foldable')
        const screenPreference = criteria.screenPreference || '';
        if (screenPreference === 'foldable' && /flip|fold|gập|phụ/i.test(nameLower + ' ' + specsText + ' ' + descLower)) {
            score += 16;
            matchReasons.push('Thiết kế màn hình gập thời thượng');
        } else if (screenPreference === 'large' && (/6\.7|6\.8|pro max|ultra|plus/i.test(nameLower + ' ' + specsText))) {
            score += 12;
            matchReasons.push('Màn hình lớn giải trí cực đã');
        } else if (screenPreference === 'compact' && !(/pro max|ultra/i.test(nameLower))) {
            score += 11;
            matchReasons.push('Kiểu dáng gọn nhẹ dễ cầm');
        }

        // Câu 6: Ưu tiên giảm giá sâu (prioritizeDiscount)
        if (criteria.prioritizeDiscount && Number(p.discount || 0) > 0) {
            score += 6 + Math.min(8, Math.round(Number(p.discount || 0) * 0.4));
            matchReasons.push(`Ưu đãi giảm ${p.discount}%`);
        }

        // Điểm cộng nhỏ cho sản phẩm Hot / Bán chạy
        if (p.hot) score += 2;
        if (p.bestSelling) score += 2;

        const matchPercent = Math.min(99, Math.max(40, Math.round(score)));
        return {
            ...p,
            specs,
            matchScore: matchPercent,
            matchReasons: matchReasons.slice(0, 2)
        };
    }

    /**
     * Phân bổ danh sách gợi ý theo quy tắc:
     * - Bước 2: 80% sản phẩm thuộc Hãng yêu thích (VD: Apple/iPhone)
     * - Bước 3: 20% sản phẩm Sai số / Khám phá hãng khác (Ưu tiên Samsung hoặc hãng ngoài danh sách yêu thích)
     * Hiển thị chuẩn 8 sản phẩm tại Trang chủ.
     */
    applyBrandExplorationSplit(scoredProducts = [], targetBrands = [], limit = 8) {
        if (!Array.isArray(scoredProducts) || scoredProducts.length === 0) return [];

        const normalizedTargets = (Array.isArray(targetBrands) ? targetBrands : [])
            .map(b => String(b || '').trim().toLowerCase())
            .filter(Boolean);

        // Nếu người dùng chưa có hãng yêu thích cụ thể -> trả về top limit theo điểm
        if (normalizedTargets.length === 0 || limit <= 1) {
            return scoredProducts.slice(0, limit);
        }

        // Tỷ lệ 80% Hãng yêu thích - 20% Sai số (với 8 SP: 6 SP hãng chính + 2 SP sai số khám phá)
        const primaryQuota = Math.max(1, Math.round(limit * 0.8));
        const explorationQuota = Math.max(1, limit - primaryQuota);

        const preferredBucket = [];
        const otherBrandsBucket = [];

        scoredProducts.forEach(item => {
            const brandLower = String(item.brand || '').trim().toLowerCase();
            if (normalizedTargets.includes(brandLower)) {
                preferredBucket.push(item);
            } else {
                otherBrandsBucket.push(item);
            }
        });

        // Bước 3: Sai số ưu tiên hãng Samsung (nếu Samsung chưa nằm trong hãng yêu thích), sau đó tới các hãng khác
        let explorationCandidates = otherBrandsBucket;
        if (!normalizedTargets.includes('samsung')) {
            const samsungItems = otherBrandsBucket.filter(p => String(p.brand || '').trim().toLowerCase() === 'samsung');
            const nonSamsungOtherItems = otherBrandsBucket.filter(p => String(p.brand || '').trim().toLowerCase() !== 'samsung');
            explorationCandidates = [...samsungItems, ...nonSamsungOtherItems];
        }

        const selectedPreferred = preferredBucket.slice(0, primaryQuota);
        const selectedExploration = explorationCandidates.slice(0, explorationQuota).map(item => ({
            ...item,
            matchReasons: Array.isArray(item.matchReasons) && item.matchReasons.length > 0
                ? item.matchReasons
                : [`Gợi ý khám phá ${item.brand || ''}`.trim()]
        }));

        const result = [...selectedPreferred, ...selectedExploration];

        // Nếu một trong hai nhóm không đủ số lượng thì bù từ phần còn lại để luôn đủ 8 sản phẩm
        if (result.length < limit) {
            const pickedIds = new Set(result.map(p => Number(p.id)));
            for (const candidate of scoredProducts) {
                if (!pickedIds.has(Number(candidate.id))) {
                    result.push(candidate);
                    pickedIds.add(Number(candidate.id));
                    if (result.length >= limit) break;
                }
            }
        }

        return result.slice(0, limit);
    }

    /**
     * BỘ LỌC 2: LỌC NỘI DUNG (Content-based Filtering)
     * Gợi ý sản phẩm có đặc trưng tương đồng (cùng hãng, cùng tầm giá, thông số 6 câu hỏi khảo sát)
     * với hồ sơ sở thích (Onboarding Survey) và các sản phẩm người dùng ĐÃ MUA / ĐÁNH GIÁ 5 SAO / XEM LÂU (50s) / THẢ TIM.
     * Áp dụng tỷ lệ 80% Hãng yêu thích + 20% Sai số (Samsung / hãng khác) & Quy tắc 30 ngày không tác động thì xóa bỏ.
     */
    async recommendByContent(userId, limit = 8) {
        const [interactedProducts, pref, excludeIds, allActive] = await Promise.all([
            personalizationRepo.getUserInteractedProducts(userId, 8),
            personalizationRepo.getPreference(userId),
            personalizationRepo.getUserInteractedProductIds(userId),
            personalizationRepo.getAllActiveProducts()
        ]);

        let prefBrands = parseJsonSafe(pref?.favoriteBrands, []) || [];
        const surveyData = parseJsonSafe(pref?.surveyData, {}) || {};

        // Quy tắc 30 ngày: Nếu 30 ngày chưa có bất kỳ tác động nào và hồ sơ sở thích cũ hơn 30 ngày -> xóa bỏ hãng cũ
        const cutoff30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        if (
            userId &&
            interactedProducts.length === 0 &&
            prefBrands.length > 0 &&
            pref?.updatedAt &&
            new Date(pref.updatedAt) < cutoff30Days
        ) {
            await personalizationRepo.updatePreference(userId, { favoriteBrands: [] });
            prefBrands = [];
        }

        const surveyBrands = [...prefBrands];
        let historyOnlyBrands = [];
        let minBudget = Number(pref?.minBudget || 0);
        let maxBudget = Number(pref?.maxBudget || 0);

        if (interactedProducts.length > 0) {
            // Tách hãng từ lịch sử mua/xem tích cực (ưu tiên xếp sau hãng khảo sát chính thức)
            const surveyBrandSet = new Set(surveyBrands.map(b => String(b).toLowerCase()));
            historyOnlyBrands = [...new Set(
                interactedProducts
                    .map(p => p.brand)
                    .filter(b => b && !surveyBrandSet.has(String(b).toLowerCase()))
            )];

            if (minBudget === 0 && maxBudget === 0) {
                const avgPrice = interactedProducts.reduce((sum, p) => sum + Number(p.price || 0), 0) / interactedProducts.length;
                if (avgPrice > 0) {
                    minBudget = Math.max(0, avgPrice * 0.65);
                    maxBudget = avgPrice * 1.35;
                }
            }
        }

        const primaryBrandsForSplit = surveyBrands.length > 0 ? surveyBrands : historyOnlyBrands;

        const criteria = {
            favoriteBrands: surveyBrands,
            historyBrands: historyOnlyBrands,
            minBudget,
            maxBudget,
            usageNeeds: surveyData.usageNeeds || [],
            ramStorageLevel: surveyData.ramStorageLevel || '',
            screenPreference: surveyData.screenPreference || '',
            prioritizeDiscount: !!surveyData.prioritizeDiscount,
            accessoryTypes: surveyData.accessoryTypes || []
        };

        // Chấm điểm toàn bộ sản phẩm đang hoạt động theo 6 tiêu chí + lịch sử
        const scoredProducts = allActive.map(prod => {
            const scored = this.scoreProductByCriteria(prod, criteria);
            // Ưu tiên sản phẩm chưa xem lên trước một chút để tăng tính khám phá
            const alreadySeen = excludeIds.includes(Number(scored.id));
            return {
                ...scored,
                _rankScore: scored.matchScore - (alreadySeen ? 4 : 0)
            };
        });

        scoredProducts.sort((a, b) => b._rankScore - a._rankScore);
        return this.applyBrandExplorationSplit(scoredProducts, primaryBrandsForSplit, limit).map(p => ({
            ...p,
            recommendationSource: 'content',
            recommendationLabel: 'Lọc nội dung'
        }));
    }

    /**
     * BỘ LỌC 3: LỌC CỘNG TÁC (User-Based Collaborative Filtering + Cosine Similarity)
     * Tìm những người dùng có vector hành vi mua sắm tương tự bằng công thức Cosine Similarity:
     * sim(u, v) = (u . v) / (||u|| * ||v||)
     * sau đó dự đoán điểm quan tâm cho các sản phẩm mà người dùng hiện tại chưa mua/xem.
     */
    async recommendByCollaborative(userId, limit = 8) {
        const purchasedIds = await personalizationRepo.getUserPurchasedProductIds(userId);
        
        // Nếu user mới chưa có lịch sử mua hàng -> Tự động chuyển tiếp sang Lọc nội dung / Độ phổ biến
        if (purchasedIds.length === 0) {
            return await this.recommendByContent(userId, limit);
        }

        // Bước 1 & 2: Tìm người dùng có sở thích mua giống nhau bằng Cosine Similarity và gợi ý sản phẩm đối phương đã mua mà user chưa mua
        let candidates = await personalizationRepo.getCollaborativeRecommendationsByCosine(userId, purchasedIds, limit);

        // Nếu ma trận thưa (chưa đủ dữ liệu cộng tác), bổ sung thêm bằng Lọc nội dung để đủ 8 sản phẩm
        if (candidates.length < limit) {
            const contentCandidates = await this.recommendByContent(userId, limit);
            const currentIds = new Set(candidates.map(c => Number(c.id)));
            for (const p of contentCandidates) {
                if (!currentIds.has(Number(p.id))) {
                    candidates.push(p);
                    currentIds.add(Number(p.id));
                    if (candidates.length >= limit) break;
                }
            }
        }

        return candidates.slice(0, limit);
    }

    /**
     * BỘ LỌC KẾT HỢP CÓ TRỌNG SỐ (Weighted Hybrid Filtering)
     * Kết hợp đồng thời 3 mô hình thành 1 điểm tổng hợp duy nhất:
     * - Khi có dữ liệu Lọc cộng tác: 45% Collaborative (Cosine) + 35% Content-Based + 20% Popularity
     * - Khi Cold-start (chưa có láng giềng cộng tác): 70% Content-Based + 30% Popularity
     * - Khi khách vãng lai chưa có hồ sơ: 100% Popularity
     */
    async recommendByHybrid(userId = null, limit = 8) {
        const maxLimit = limit === null || limit === 'all' ? 200 : Math.min(Number(limit) || 8, 200);
        const poolLimit = 100;

        let purchasedIds = [];
        let collabPure = [];
        let contentList = [];

        const popList = await this.recommendByPopularity(poolLimit);

        if (userId) {
            purchasedIds = await personalizationRepo.getUserPurchasedProductIds(userId);
            const [cPure, cContent] = await Promise.all([
                purchasedIds.length > 0
                    ? personalizationRepo.getCollaborativeRecommendationsByCosine(userId, purchasedIds, poolLimit)
                    : Promise.resolve([]),
                this.recommendByContent(userId, poolLimit)
            ]);
            collabPure = cPure || [];
            contentList = cContent || [];
        }

        const hasCollab = collabPure.length > 0;
        const hasContent = contentList.length > 0;

        const weights = hasCollab
            ? { collaborative: 0.35, content: 0.45, popularity: 0.20 }
            : (hasContent
                ? { collaborative: 0.0, content: 0.70, popularity: 0.30 }
                : { collaborative: 0.0, content: 0.0, popularity: 1.0 });

        const maxCollabScore = collabPure.reduce((mx, p) => Math.max(mx, Number(p.collaborativeScore || 0)), 0);
        const maxPopScore = popList.reduce((mx, p) => Math.max(mx, Number(p.popularityScore || 0)), 0);

        const candidateMap = new Map();
        const ensureEntry = (prod) => {
            const pid = Number(prod.id);
            if (!candidateMap.has(pid)) {
                candidateMap.set(pid, {
                    product: prod,
                    cfNorm: 0,
                    cbNorm: 0,
                    popNorm: 0,
                    cosineSimilarity: null,
                    collaborativeScore: null,
                    contentMatchScore: null,
                    popularityScore: null,
                    reasons: []
                });
            }
            return candidateMap.get(pid);
        };

        collabPure.forEach(p => {
            const entry = ensureEntry(p);
            const rawCf = Number(p.collaborativeScore || 0);
            const normScore = maxCollabScore > 0 ? (rawCf / maxCollabScore) : 0;
            const cosSim = Number(p.cosineSimilarity || 0);
            entry.cfNorm = Math.min(1, Math.max(0, 0.50 * normScore + 0.50 * cosSim));
            entry.cosineSimilarity = cosSim;
            entry.collaborativeScore = rawCf;
            if (Array.isArray(p.matchReasons)) entry.reasons.push(...p.matchReasons);
        });

        contentList.forEach(p => {
            const entry = ensureEntry(p);
            const mScore = Number(p.matchScore || 40);
            entry.cbNorm = Math.min(1, Math.max(0, (mScore - 40) / 59));
            entry.contentMatchScore = mScore;
            if (Array.isArray(p.matchReasons)) entry.reasons.push(...p.matchReasons);
        });

        popList.forEach(p => {
            const entry = ensureEntry(p);
            const pScore = Number(p.popularityScore || 0);
            entry.popNorm = maxPopScore > 0 ? Math.min(1, Math.max(0, pScore / maxPopScore)) : 0;
            entry.popularityScore = pScore;
        });

        const purchasedSet = new Set(purchasedIds.map(Number));
        const labelMap = {
            collaborative: 'Lọc cộng tác',
            content: 'Lọc nội dung',
            popularity: 'Độ phổ biến'
        };

        const ranked = Array.from(candidateMap.values()).map(entry => {
            const pid = Number(entry.product.id);
            const rawWeighted =
                weights.collaborative * entry.cfNorm +
                weights.content * entry.cbNorm +
                weights.popularity * entry.popNorm;

            const seenPenalty = purchasedSet.has(pid) ? 0.08 : 0;
            const finalScore = Math.max(0, rawWeighted - seenPenalty);
            const hybridScore = Math.min(99, Math.max(50, Math.round(50 + finalScore * 49)));

            const sources = [];
            if (entry.cfNorm > 0 && weights.collaborative > 0) sources.push('collaborative');
            if (entry.cbNorm > 0 && weights.content > 0) sources.push('content');
            if (entry.popNorm > 0 && weights.popularity > 0) sources.push('popularity');
            if (sources.length === 0) sources.push('popularity');

            const sourceLabels = sources.map(s => labelMap[s]);
            const uniqueReasons = Array.from(new Set(entry.reasons.filter(Boolean))).slice(0, 2);
            if (uniqueReasons.length === 0) {
                uniqueReasons.push(`Kết hợp ${sourceLabels.join(' + ')}`);
            }

            return {
                ...entry.product,
                recommendationSource: 'hybrid',
                recommendationLabel: 'Kết hợp Hybrid',
                recommendationSources: sources,
                recommendationLabels: sourceLabels,
                hybridScore,
                matchScore: hybridScore,
                matchReasons: uniqueReasons,
                hybridWeights: weights,
                hybridBreakdown: {
                    collaborative: {
                        normalized: Number(entry.cfNorm.toFixed(3)),
                        weight: weights.collaborative,
                        cosineSimilarity: entry.cosineSimilarity,
                        collaborativeScore: entry.collaborativeScore
                    },
                    content: {
                        normalized: Number(entry.cbNorm.toFixed(3)),
                        weight: weights.content,
                        contentMatchScore: entry.contentMatchScore
                    },
                    popularity: {
                        normalized: Number(entry.popNorm.toFixed(3)),
                        weight: weights.popularity,
                        popularityScore: entry.popularityScore
                    },
                    rawWeightedScore: Number(finalScore.toFixed(4))
                },
                _sortKey: finalScore
            };
        });

        ranked.sort((a, b) => b._sortKey - a._sortKey);
        return ranked.slice(0, maxLimit).map((item, idx) => {
            const { _sortKey, ...clean } = item;
            return {
                ...clean,
                hybridRank: idx + 1
            };
        });
    }

    /**
     * TỔNG HỢP GỢI Ý CÁ NHÂN HÓA (Recommendation Router & Hybrid Filtering)
     * Cho phép truyền query: ?type=popularity | content | collaborative | hybrid
     */
    async getRecommendations(userId, type = 'hybrid', limit = 8) {
        const effectiveLimit = limit === 'all' ? 200 : Math.min(Number(limit) || 8, 200);

        switch (String(type || 'hybrid').toLowerCase()) {
            case 'popularity':
                return await this.recommendByPopularity(effectiveLimit);

            case 'content':
                return await this.recommendByContent(userId, effectiveLimit);

            case 'collaborative':
                return await this.recommendByCollaborative(userId, effectiveLimit);

            case 'hybrid':
            default:
                return await this.recommendByHybrid(userId, effectiveLimit);
        }
    }

    /**
     * Lấy bản đồ nhãn Hybrid & nguồn bộ lọc cho toàn bộ sản phẩm (Trang Sản phẩm hiển thị FULL)
     */
    async getProductRecommendationTags(userId = null) {
        const hybridList = await this.recommendByHybrid(userId, 200);
        const tagsByProductId = {};

        hybridList.forEach(item => {
            const pid = String(item.id);
            tagsByProductId[pid] = {
                productId: Number(item.id),
                primarySource: 'hybrid',
                primaryLabel: 'Kết hợp Hybrid',
                sources: item.recommendationSources || ['popularity'],
                labels: item.recommendationLabels || ['Độ phổ biến'],
                hybridScore: item.hybridScore || item.matchScore || null,
                hybridRank: item.hybridRank || null,
                hybridWeights: item.hybridWeights || null,
                hybridBreakdown: item.hybridBreakdown || null,
                matchReasons: item.matchReasons || []
            };
        });

        const weights = hybridList[0]?.hybridWeights || {
            collaborative: 0,
            content: 0,
            popularity: 1
        };

        return {
            mode: 'weighted_hybrid',
            weights,
            totalHybridProducts: hybridList.length,
            tagsByProductId,
            hybridProducts: hybridList
        };
    }

    // ==========================================
    // 5. SỞ THÍCH, KHẢO SÁT COLD-START & THIẾT LẬP
    // ==========================================
    async getPreference(userId) {
        const pref = await personalizationRepo.getPreference(userId);
        const json = typeof pref.toJSON === 'function' ? pref.toJSON() : { ...pref };
        json.favoriteBrands = parseJsonSafe(json.favoriteBrands, []);
        json.surveyData = parseJsonSafe(json.surveyData, null);
        return json;
    }

    async updatePreference(userId, data) {
        const payload = { ...data };
        if (payload.surveyData !== undefined && payload.onboardingCompleted === undefined) {
            payload.onboardingCompleted = true;
        }
        const pref = await personalizationRepo.updatePreference(userId, payload);
        const json = typeof pref.toJSON === 'function' ? pref.toJSON() : { ...pref };
        json.favoriteBrands = parseJsonSafe(json.favoriteBrands, []);
        json.surveyData = parseJsonSafe(json.surveyData, null);
        return json;
    }

    /**
     * Tính tiến độ hoàn thành 5 câu hỏi khảo sát (X/5) và xác định câu hỏi mở lại (resumeStep):
     * - Câu 1: Thương hiệu yêu thích (favoriteBrands)
     * - Câu 2: Khoảng ngân sách dự kiến (minBudget / maxBudget / budgetSelected)
     * - Câu 3: Nhu cầu sử dụng thực tế (usageNeeds)
     * - Câu 4: Dung lượng RAM & Bộ nhớ (ramStorageLevel)
     * - Câu 5: Kiểu dáng màn hình & Ưu đãi (screenPreference)
     */
    calculateSurveyProgress(pref) {
        if (!pref) {
            return {
                completedCount: 0,
                totalSteps: 5,
                resumeStep: 1,
                isFullCompleted: false,
                stepStatus: { 1: false, 2: false, 3: false, 4: false, 5: false }
            };
        }

        let favBrands = pref.favoriteBrands || [];
        if (typeof favBrands === 'string') {
            try { favBrands = JSON.parse(favBrands); } catch (e) { favBrands = []; }
        }
        let surveyData = pref.surveyData || {};
        if (typeof surveyData === 'string') {
            try { surveyData = JSON.parse(surveyData); } catch (e) { surveyData = {}; }
        }
        surveyData = surveyData || {};

        const step1Done = Array.isArray(favBrands) && favBrands.length > 0;
        const step3Done = Array.isArray(surveyData.usageNeeds) && surveyData.usageNeeds.length > 0;
        const step4Done = Boolean(surveyData.ramStorageLevel && String(surveyData.ramStorageLevel).trim());
        const step5Done = Boolean(surveyData.screenPreference && String(surveyData.screenPreference).trim());
        const step2Done = Boolean(
            surveyData.budgetSelected === true ||
            Number(pref.maxBudget || 0) > 0 ||
            Number(pref.minBudget || 0) > 0 ||
            (step1Done && step3Done && step4Done && step5Done && surveyData.completedAt)
        );

        const stepStatus = {
            1: step1Done,
            2: step2Done,
            3: step3Done,
            4: step4Done,
            5: step5Done
        };

        const completedCount = [step1Done, step2Done, step3Done, step4Done, step5Done].filter(Boolean).length;
        const isFullCompleted = completedCount === 5;

        let firstIncompleteStep = 5;
        for (let s = 1; s <= 5; s++) {
            if (!stepStatus[s]) {
                firstIncompleteStep = s;
                break;
            }
        }

        let resumeStep = firstIncompleteStep;
        const savedLastStep = Number(surveyData.lastStep || 0);
        if (!isFullCompleted) {
            if (savedLastStep >= 1 && savedLastStep <= 5) {
                resumeStep = savedLastStep;
            } else if (completedCount >= 1 && completedCount < 5) {
                resumeStep = completedCount;
            } else {
                resumeStep = firstIncompleteStep;
            }
        }

        return {
            completedCount,
            totalSteps: 5,
            resumeStep,
            firstIncompleteStep,
            isFullCompleted,
            stepStatus
        };
    }

    /**
     * Kiểm tra trạng thái Cold-Start & tiến độ 5 câu khảo sát (X/5) của người dùng
     */
    async getOnboardingStatus(userId) {
        const [user, pref, interactedIds] = await Promise.all([
            userRepo.findById(userId),
            this.getPreference(userId),
            personalizationRepo.getUserInteractedProductIds(userId)
        ]);

        const progress = this.calculateSurveyProgress(pref);
        const isSurveyCompleted = progress.isFullCompleted;

        // Đồng bộ lại cờ isSurveyCompleted trong bảng users nếu chưa đủ 5/5 câu
        if (user && Boolean(user.isSurveyCompleted) !== isSurveyCompleted) {
            try {
                await userRepo.update(userId, { isSurveyCompleted });
            } catch (e) {
                // ignore
            }
        }

        return {
            isSurveyCompleted,
            isColdStart: !isSurveyCompleted,
            onboardingCompleted: isSurveyCompleted,
            completedCount: progress.completedCount,
            totalSteps: progress.totalSteps,
            resumeStep: progress.resumeStep,
            firstIncompleteStep: progress.firstIncompleteStep,
            stepStatus: progress.stepStatus,
            interactionCount: interactedIds.length,
            preference: pref
        };
    }

    /**
     * Xử lý kết quả 5 câu hỏi khảo sát (hỗ trợ lưu tạm từng bước X/5 hoặc hoàn tất 5/5)
     * Chỉ khi trả lời đủ 5/5 câu thì mới gán isSurveyCompleted = true
     */
    async submitSurveyAndRecommend(userId, surveyPayload = {}, limit = 8) {
        const currentPref = userId ? await this.getPreference(userId) : null;
        const prevSurveyData = (currentPref && currentPref.surveyData) || {};

        const favoriteBrands = Array.isArray(surveyPayload.favoriteBrands)
            ? surveyPayload.favoriteBrands
            : (Array.isArray(currentPref?.favoriteBrands) ? currentPref.favoriteBrands : []);

        const budgetSelected = surveyPayload.budgetSelected !== undefined
            ? Boolean(surveyPayload.budgetSelected)
            : Boolean(prevSurveyData.budgetSelected || Number(surveyPayload.maxBudget) > 0 || Number(surveyPayload.minBudget) > 0 || Number(currentPref?.maxBudget) > 0);

        const minBudget = surveyPayload.minBudget !== undefined
            ? Number(surveyPayload.minBudget || 0)
            : Number(currentPref?.minBudget || 0);
        const maxBudget = surveyPayload.maxBudget !== undefined
            ? Number(surveyPayload.maxBudget || 0)
            : Number(currentPref?.maxBudget || 0);

        const usageNeeds = Array.isArray(surveyPayload.usageNeeds)
            ? surveyPayload.usageNeeds
            : (Array.isArray(prevSurveyData.usageNeeds) ? prevSurveyData.usageNeeds : []);

        const ramStorageLevel = surveyPayload.ramStorageLevel !== undefined
            ? (surveyPayload.ramStorageLevel || '')
            : (prevSurveyData.ramStorageLevel || '');

        const screenPreference = surveyPayload.screenPreference !== undefined
            ? (surveyPayload.screenPreference || '')
            : (prevSurveyData.screenPreference || '');

        const accessoryTypes = Array.isArray(surveyPayload.accessoryTypes)
            ? surveyPayload.accessoryTypes
            : (Array.isArray(prevSurveyData.accessoryTypes) ? prevSurveyData.accessoryTypes : []);

        const prioritizeDiscount = surveyPayload.prioritizeDiscount !== undefined
            ? Boolean(surveyPayload.prioritizeDiscount)
            : Boolean(prevSurveyData.prioritizeDiscount);

        const lastStep = Number(surveyPayload.lastStep || prevSurveyData.lastStep || 1);

        const tempPrefForCalc = {
            favoriteBrands,
            minBudget,
            maxBudget,
            surveyData: {
                budgetSelected,
                usageNeeds,
                ramStorageLevel,
                screenPreference,
                accessoryTypes,
                prioritizeDiscount,
                lastStep
            }
        };

        const progress = this.calculateSurveyProgress(tempPrefForCalc);
        const isFullCompleted = progress.isFullCompleted;

        const surveyData = {
            budgetSelected,
            usageNeeds,
            ramStorageLevel,
            screenPreference,
            accessoryTypes,
            prioritizeDiscount,
            lastStep: isFullCompleted ? 5 : lastStep,
            completedCount: progress.completedCount,
            totalSteps: 5,
            completedAt: isFullCompleted ? new Date().toISOString() : (prevSurveyData.completedAt || null)
        };

        let savedPreference = null;
        if (userId) {
            savedPreference = await this.updatePreference(userId, {
                favoriteBrands,
                minBudget,
                maxBudget,
                surveyData,
                onboardingCompleted: isFullCompleted
            });
            await userRepo.update(userId, { isSurveyCompleted: isFullCompleted });
        }

        // Nếu người dùng bấm Bỏ qua và chưa chọn tiêu chí nào -> trả về gợi ý phổ biến nhưng giữ isSurveyCompleted = false
        if (surveyPayload.skip === true && progress.completedCount === 0) {
            const popularProducts = await this.recommendByPopularity(limit);
            return {
                products: popularProducts,
                accessories: [],
                isSurveyCompleted: false,
                completedCount: 0,
                totalSteps: 5,
                resumeStep: progress.resumeStep
            };
        }

        const criteria = {
            favoriteBrands,
            minBudget,
            maxBudget,
            usageNeeds,
            ramStorageLevel,
            screenPreference,
            accessoryTypes,
            prioritizeDiscount
        };

        const [allProducts, recommendedAccessories] = await Promise.all([
            personalizationRepo.getAllActiveProducts(),
            personalizationRepo.getRecommendedAccessories(accessoryTypes, 4, favoriteBrands)
        ]);

        const scoredAll = allProducts
            .map(p => this.scoreProductByCriteria(p, criteria))
            .sort((a, b) => b.matchScore - a.matchScore);

        const scoredProducts = this.applyBrandExplorationSplit(scoredAll, favoriteBrands, limit).map(p => ({
            ...p,
            recommendationSource: 'content',
            recommendationLabel: 'Lọc nội dung'
        }));

        return {
            products: scoredProducts,
            accessories: recommendedAccessories,
            isSurveyCompleted: isFullCompleted,
            completedCount: progress.completedCount,
            totalSteps: 5,
            resumeStep: progress.resumeStep,
            preference: savedPreference || {
                favoriteBrands,
                minBudget,
                maxBudget,
                surveyData,
                onboardingCompleted: isFullCompleted
            }
        };
    }

    // ==========================================
    // 6. THÔNG BÁO CÁ NHÂN
    // ==========================================
    async getNotifications(userId, limit = 20) {
        const [notifications, unreadCount] = await Promise.all([
            personalizationRepo.getNotifications(userId, limit),
            personalizationRepo.getUnreadCount(userId)
        ]);
        return { notifications, unreadCount };
    }

    async markNotificationAsRead(id, userId) {
        return await personalizationRepo.markNotificationAsRead(id, userId);
    }

    async markAllNotificationsAsRead(userId) {
        return await personalizationRepo.markAllNotificationsAsRead(userId);
    }
}

module.exports = new PersonalizationService();
