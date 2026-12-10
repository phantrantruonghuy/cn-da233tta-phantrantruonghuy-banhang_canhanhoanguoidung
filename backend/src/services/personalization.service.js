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
            viewCount: Number(item.viewCount || 0),
            dwellSeconds: Number(item.dwellSeconds || 0),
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

        // Câu 1: Thương hiệu yêu thích từ Khảo sát (favoriteBrands) vs Hãng từng tương tác trong lịch sử (historyBrands)
        const favoriteBrands = Array.isArray(criteria.favoriteBrands) ? criteria.favoriteBrands : [];
        const historyBrands = Array.isArray(criteria.historyBrands) ? criteria.historyBrands : [];
        const pBrandLower = String(p.brand || '').toLowerCase();
        const matchedSurveyBrand = favoriteBrands.some(b => String(b).toLowerCase() === pBrandLower);
        if (matchedSurveyBrand) {
            score += 26;
            matchReasons.push(`Đúng hãng ${p.brand}`);
        } else if (historyBrands.some(b => String(b).toLowerCase() === pBrandLower)) {
            score += 20;
            matchReasons.push(`Cùng hãng bạn quan tâm (${p.brand})`);
        } else if (favoriteBrands.length > 0) {
            score -= 16;
        }

        // Câu 2: Khoảng ngân sách (minBudget, maxBudget) — phạt rõ ràng khi vượt ngân sách nhiều
        const minBudget = Number(criteria.minBudget || 0);
        const maxBudget = Number(criteria.maxBudget || 0);
        let matchedExactBudget = false;
        if (minBudget > 0 || maxBudget > 0) {
            const effectiveMax = maxBudget > 0 ? maxBudget : Infinity;
            if (price >= minBudget && price <= effectiveMax) {
                score += 26;
                matchedExactBudget = true;
                matchReasons.push('Đúng tầm ngân sách');
            } else if (price >= minBudget * 0.8 && price <= (effectiveMax === Infinity ? Infinity : effectiveMax * 1.2)) {
                score += 6;
                matchReasons.push('Gần tầm ngân sách');
            } else if (effectiveMax !== Infinity && price > effectiveMax * 2.0) {
                score -= 45;
            } else if (effectiveMax !== Infinity && price > effectiveMax * 1.5) {
                score -= 35;
            } else if (effectiveMax !== Infinity && price > effectiveMax * 1.2) {
                score -= 16;
            } else if (minBudget > 0 && price < minBudget * 0.45) {
                score -= 22;
            } else if (minBudget > 0 && price < minBudget * 0.8) {
                score -= 12;
            }
        }

        // Thưởng đồng khớp cả Hãng yêu thích lẫn Đúng tầm ngân sách khảo sát
        if (matchedSurveyBrand && matchedExactBudget) {
            score += 10;
        }

        // Câu 3: Mục đích sử dụng chính (usageNeeds: ['gaming', 'camera', 'battery', 'daily'])
        const usageNeeds = Array.isArray(criteria.usageNeeds) ? criteria.usageNeeds : [];
        if (usageNeeds.includes('gaming')) {
            if (ram >= 8 || /snapdragon 8|a17|a18|a20|a16|dimensity 9|gaming/i.test(specsText + ' ' + descLower)) {
                score += 10;
                matchReasons.push('Hiệu năng Chiến Game mạnh');
            }
        }
        if (usageNeeds.includes('camera')) {
            if (/200mp|50mp|48mp|leica|hasselblad|zeiss|zoom|camera/i.test(specsText + ' ' + descLower)) {
                score += 10;
                matchReasons.push('Camera chụp/quay sắc nét');
            }
        }
        if (usageNeeds.includes('battery')) {
            if (/5000|5030|5400|5500|45w|67w|80w|90w|100w|120w|4685|4900/i.test(specsText)) {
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
        if (ramStorageLevel === 'basic' && (ram <= 8 && storage <= 128)) {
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
        if (screenPreference === 'foldable' && /flip|fold|gập|duo|phụ/i.test(nameLower + ' ' + specsText + ' ' + descLower)) {
            score += 16;
            matchReasons.push('Thiết kế màn hình gập thời thượng');
        } else if (screenPreference === 'large' && (/6\.6|6\.7|6\.8|6\.9|pro max|ultra|plus/i.test(nameLower + ' ' + specsText))) {
            score += 12;
            matchReasons.push('Màn hình lớn giải trí cực đã');
        } else if (screenPreference === 'compact' && (/6\.1|6\.2|6\.3|6\.4/i.test(specsText) || !(/pro max|ultra|fold|6\.7|6\.8|6\.9/i.test(nameLower + ' ' + specsText)))) {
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

        const matchPercent = Math.min(99, Math.max(15, Math.round(score)));
        return {
            ...p,
            specs,
            matchScore: matchPercent,
            matchReasons: matchReasons.slice(0, 2)
        };
    }

    /**
     * Rút trích tiêu chí cấu hình (RAM/ROM, màn hình, nhu cầu) từ lịch sử tương tác
     * khi người dùng chưa hoàn tất khảo sát các trường tương ứng.
     */
    inferCriteriaFromInteractedProducts(interactedProducts = []) {
        if (!Array.isArray(interactedProducts) || interactedProducts.length === 0) {
            return { usageNeeds: [], ramStorageLevel: '', screenPreference: '' };
        }

        let avgRam = 0;
        let avgStorage = 0;
        let ramCount = 0;
        let storageCount = 0;
        let foldableCount = 0;
        let largeCount = 0;
        let compactCount = 0;
        const needCounts = { gaming: 0, camera: 0, battery: 0 };

        interactedProducts.forEach(prod => {
            const p = typeof prod.toJSON === 'function' ? prod.toJSON() : prod;
            const specs = parseJsonSafe(p.specs, {}) || {};
            const text = `${p.name || ''} ${JSON.stringify(specs)} ${p.description || ''}`.toLowerCase();
            const ram = Number(p.ram || 0);
            const storage = Number(p.storage || 0);

            if (ram > 0) { avgRam += ram; ramCount += 1; }
            if (storage > 0) { avgStorage += storage; storageCount += 1; }

            if (/flip|fold|gập|duo/i.test(text)) foldableCount += 1;
            else if (/6\.6|6\.7|6\.8|6\.9|pro max|ultra|plus/i.test(text)) largeCount += 1;
            else compactCount += 1;

            if (ram >= 12 || /snapdragon 8|dimensity 9|a17|a18|a20|gaming/i.test(text)) needCounts.gaming += 1;
            if (/200mp|leica|hasselblad|zeiss|zoom/i.test(text)) needCounts.camera += 1;
            if (/5000|5400|5500|80w|90w|100w|120w/i.test(text)) needCounts.battery += 1;
        });

        let ramStorageLevel = '';
        if (ramCount > 0 || storageCount > 0) {
            const r = ramCount > 0 ? avgRam / ramCount : 8;
            const s = storageCount > 0 ? avgStorage / storageCount : 128;
            if (r >= 12 && s >= 400) ramStorageLevel = 'high';
            else if (r >= 8 && s >= 200) ramStorageLevel = 'standard';
            else ramStorageLevel = 'basic';
        }

        let screenPreference = '';
        if (foldableCount > 0 && foldableCount >= largeCount && foldableCount >= compactCount) {
            screenPreference = 'foldable';
        } else if (largeCount >= compactCount) {
            screenPreference = 'large';
        } else {
            screenPreference = 'compact';
        }

        const usageNeeds = Object.entries(needCounts)
            .filter(([, count]) => count >= Math.max(1, Math.ceil(interactedProducts.length * 0.4)))
            .sort((a, b) => b[1] - a[1])
            .slice(0, 2)
            .map(([need]) => need);

        return { usageNeeds, ramStorageLevel, screenPreference };
    }

    /**
     * Phân bổ danh sách gợi ý theo quy tắc:
     * - Khi người dùng có chọn khoảng ngân sách (minBudget/maxBudget): ƯU TIÊN TUYỆT ĐỐI các sản phẩm nằm đúng
     *   khoảng ngân sách khảo sát trước (80% Hãng yêu thích trong ngân sách + phần còn lại khám phá đa hãng trong ngân sách),
     *   chỉ nới nhẹ ±20% nếu toàn cửa hàng không đủ số lượng máy trong khung giá đó.
     * - Khi chọn "Linh hoạt mọi mức giá" (0 - 0): áp dụng 80% Hãng yêu thích + 20% Khám phá đa hãng trên toàn kho.
     */
    applyBrandExplorationSplit(scoredProducts = [], targetBrands = [], limit = 8, budgetRange = null) {
        if (!Array.isArray(scoredProducts) || scoredProducts.length === 0) return [];

        const minBudget = Number(budgetRange?.minBudget || 0);
        const maxBudget = Number(budgetRange?.maxBudget || 0);
        const hasBudgetConstraint = minBudget > 0 || maxBudget > 0;
        const effectiveMax = maxBudget > 0 ? maxBudget : Infinity;

        const isInBudget = (item) => {
            if (!hasBudgetConstraint) return true;
            const price = Number(item?.price || 0);
            return price >= minBudget && price <= effectiveMax;
        };

        const isNearBudget = (item) => {
            if (!hasBudgetConstraint) return true;
            const price = Number(item?.price || 0);
            const nearMin = minBudget * 0.8;
            const nearMax = effectiveMax === Infinity ? Infinity : effectiveMax * 1.2;
            return price >= nearMin && price <= nearMax;
        };

        const normalizedTargets = (Array.isArray(targetBrands) ? targetBrands : [])
            .map(b => String(b || '').trim().toLowerCase())
            .filter(Boolean);

        const diversifyByBrand = (items) => {
            const firstPass = [];
            const usedBrands = new Set();
            const rest = [];
            items.forEach(item => {
                const bKey = String(item.brand || '').trim().toLowerCase();
                if (bKey && !usedBrands.has(bKey)) {
                    usedBrands.add(bKey);
                    firstPass.push(item);
                } else {
                    rest.push(item);
                }
            });
            return [...firstPass, ...rest];
        };

        const pool = hasBudgetConstraint ? scoredProducts.filter(isInBudget) : scoredProducts;

        // Nếu người dùng chưa có hãng yêu thích cụ thể -> ưu tiên đúng ngân sách trước, sau đó gần ngân sách
        if (normalizedTargets.length === 0 || limit <= 1) {
            if (!hasBudgetConstraint) return scoredProducts.slice(0, limit);
            const res = pool.slice(0, limit);
            if (res.length < limit) {
                const picked = new Set(res.map(p => Number(p.id)));
                for (const item of scoredProducts.filter(isNearBudget)) {
                    if (!picked.has(Number(item.id))) {
                        res.push(item);
                        picked.add(Number(item.id));
                        if (res.length >= limit) break;
                    }
                }
            }
            return (res.length > 0 ? res : scoredProducts).slice(0, limit);
        }

        const primaryQuota = Math.max(1, Math.round(limit * 0.8));
        const explorationQuota = Math.max(1, limit - primaryQuota);

        const preferredInPool = [];
        const otherInPool = [];
        pool.forEach(item => {
            const brandLower = String(item.brand || '').trim().toLowerCase();
            if (normalizedTargets.includes(brandLower)) {
                preferredInPool.push(item);
            } else {
                otherInPool.push(item);
            }
        });

        const selectedPreferred = preferredInPool.slice(0, primaryQuota);
        const explorationCandidates = diversifyByBrand(otherInPool);
        const targetExplorationCount = Math.max(explorationQuota, limit - selectedPreferred.length);
        const selectedExploration = explorationCandidates.slice(0, targetExplorationCount).map(item => ({
            ...item,
            matchReasons: Array.isArray(item.matchReasons) && item.matchReasons.length > 0
                ? item.matchReasons
                : [`Gợi ý khám phá ${item.brand || ''}`.trim()]
        }));

        const result = [...selectedPreferred, ...selectedExploration];
        const pickedIds = new Set(result.map(p => Number(p.id)));

        // Bù thêm các SP khác còn lại TRONG ĐÚNG NGÂN SÁCH (nếu vẫn chưa đủ limit)
        if (result.length < limit) {
            for (const candidate of pool) {
                if (!pickedIds.has(Number(candidate.id))) {
                    result.push(candidate);
                    pickedIds.add(Number(candidate.id));
                    if (result.length >= limit) break;
                }
            }
        }

        // Chỉ nới nhẹ ±20% ngân sách khi toàn kho không đủ máy trong khung giá khảo sát (KHÔNG nhồi máy vượt xa ngân sách)
        if (hasBudgetConstraint && result.length < limit) {
            const nearPool = scoredProducts.filter(isNearBudget);
            for (const candidate of nearPool) {
                if (!pickedIds.has(Number(candidate.id))) {
                    result.push(candidate);
                    pickedIds.add(Number(candidate.id));
                    if (result.length >= limit) break;
                }
            }
        }

        // Trường hợp cực hiếm toàn bộ không có SP nào trong/gần ngân sách -> fallback top điểm
        if (result.length === 0) {
            return scoredProducts.slice(0, limit);
        }

        return result.slice(0, limit);
    }

    /**
     * BỘ LỌC 2: LỌC NỘI DUNG (Content-based Filtering)
     * Gợi ý sản phẩm có đặc trưng tương đồng (cùng hãng, tầm giá, cấu hình 5 câu hỏi khảo sát + trích xuất từ lịch sử tương tác).
     * Bảo toàn hồ sơ khảo sát gốc của người dùng (chỉ dọn lịch sử xem quá 30 ngày, KHÔNG xóa favoriteBrands khảo sát).
     */
    async recommendByContent(userId, limit = 8, options = {}) {
        const skipSplit = Boolean(options && options.skipSplit);
        const excludePurchased = options?.excludePurchased !== false && !skipSplit;
        const [interactedProducts, pref, excludeIds, purchasedIds, allActive] = await Promise.all([
            personalizationRepo.getUserInteractedProducts(userId, 8),
            personalizationRepo.getPreference(userId),
            personalizationRepo.getUserInteractedProductIds(userId),
            excludePurchased && typeof personalizationRepo.getUserPurchasedProductIds === 'function'
                ? personalizationRepo.getUserPurchasedProductIds(userId)
                : Promise.resolve([]),
            personalizationRepo.getAllActiveProducts()
        ]);
        const purchasedSet = new Set((Array.isArray(purchasedIds) ? purchasedIds : []).map(Number));

        const surveyBrands = parseJsonSafe(pref?.favoriteBrands, []) || [];
        const surveyData = parseJsonSafe(pref?.surveyData, {}) || {};

        let historyOnlyBrands = [];
        let minBudget = Number(pref?.minBudget || 0);
        let maxBudget = Number(pref?.maxBudget || 0);
        let inferred = { usageNeeds: [], ramStorageLevel: '', screenPreference: '' };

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

            inferred = this.inferCriteriaFromInteractedProducts(interactedProducts);
        }

        const primaryBrandsForSplit = surveyBrands.length > 0 ? surveyBrands : historyOnlyBrands;
        const effectiveUsageNeeds = (Array.isArray(surveyData.usageNeeds) && surveyData.usageNeeds.length > 0)
            ? surveyData.usageNeeds
            : inferred.usageNeeds;
        const effectiveRamStorage = surveyData.ramStorageLevel || inferred.ramStorageLevel || '';
        const effectiveScreen = surveyData.screenPreference || inferred.screenPreference || '';

        const hasPersonalSignals = Boolean(
            surveyBrands.length > 0 ||
            historyOnlyBrands.length > 0 ||
            minBudget > 0 ||
            maxBudget > 0 ||
            effectiveUsageNeeds.length > 0 ||
            effectiveRamStorage ||
            effectiveScreen ||
            surveyData.prioritizeDiscount
        );

        const criteria = {
            favoriteBrands: surveyBrands,
            historyBrands: historyOnlyBrands,
            minBudget,
            maxBudget,
            usageNeeds: effectiveUsageNeeds,
            ramStorageLevel: effectiveRamStorage,
            screenPreference: effectiveScreen,
            prioritizeDiscount: !!surveyData.prioritizeDiscount,
            accessoryTypes: surveyData.accessoryTypes || []
        };

        // Chấm điểm sản phẩm đang hoạt động theo tiêu chí cá nhân + lịch sử (loại bỏ SP đã mua thành công)
        const candidateActive = excludePurchased && purchasedSet.size > 0
            ? allActive.filter(prod => !purchasedSet.has(Number(prod.id)))
            : allActive;
        const scoredProducts = candidateActive.map(prod => {
            const scored = this.scoreProductByCriteria(prod, criteria);
            // Ưu tiên sản phẩm chưa tương tác lên trước một chút để tăng tính khám phá
            const alreadySeen = excludeIds.includes(Number(scored.id));
            return {
                ...scored,
                _hasPersonalSignals: hasPersonalSignals,
                _rankScore: scored.matchScore - (alreadySeen ? 4 : 0)
            };
        });

        scoredProducts.sort((a, b) => b._rankScore - a._rankScore);
        const budgetConstraint = (Number(pref?.minBudget || 0) > 0 || Number(pref?.maxBudget || 0) > 0)
            ? { minBudget: Number(pref?.minBudget || 0), maxBudget: Number(pref?.maxBudget || 0) }
            : null;
        const finalList = skipSplit
            ? scoredProducts.slice(0, limit)
            : this.applyBrandExplorationSplit(scoredProducts, primaryBrandsForSplit, limit, budgetConstraint);

        return finalList.map(p => ({
            ...p,
            recommendationSource: 'content',
            recommendationLabel: 'Lọc nội dung'
        }));
    }

    /**
     * BỘ LỌC 3: LỌC CỘNG TÁC (User-Based Collaborative Filtering + Cosine Similarity)
     * Chỉ dùng duy nhất 1 tiêu chí: LỊCH SỬ MUA HÀNG giống nhau (Purchase-only).
     * Tìm những người dùng có vector mua hàng tương tự bằng Cosine Similarity:
     * sim(u, v) = (u . v) / (||u|| * ||v||)
     * và chỉ gợi ý sản phẩm đối phương đã mua mà người dùng hiện tại chưa mua (KHÔNG bù từ bộ lọc khác).
     */
    async recommendByCollaborative(userId, limit = 8) {
        const purchasedIds = await personalizationRepo.getUserPurchasedProductIds(userId);
        if (purchasedIds.length === 0) {
            return [];
        }

        const candidates = await personalizationRepo.getCollaborativeRecommendationsByCosine(userId, purchasedIds, limit);
        return candidates.slice(0, limit);
    }

    /**
     * BỘ LỌC KẾT HỢP CÓ TRỌNG SỐ (Weighted Hybrid Filtering)
     * Kết hợp đồng thời 3 mô hình thành 1 điểm tổng hợp duy nhất:
     * - Khi có dữ liệu Lọc cộng tác (lịch sử mua): 35% Collaborative (Cosine) + 45% Content-Based + 20% Popularity
     * - Khi Cold-start có tín hiệu Nội dung (khảo sát/lịch sử xem/tim): 70% Content-Based + 30% Popularity
     * - Khi khách vãng lai hoặc tài khoản chưa có khảo sát/tương tác: 100% Popularity
     */
    async recommendByHybrid(userId = null, limit = 8, options = {}) {
        const maxLimit = limit === null || limit === 'all' ? 200 : Math.min(Number(limit) || 8, 200);
        const excludePurchased = options?.excludePurchased !== false;
        const poolLimit = 100;

        let purchasedIds = [];
        let collabPure = [];
        let contentList = [];
        let userPref = null;
        let strongInteractedProducts = [];

        const popList = await this.recommendByPopularity(poolLimit);

        if (userId) {
            const strongFetcher = typeof personalizationRepo.getUserStrongInteractedProducts === 'function'
                ? personalizationRepo.getUserStrongInteractedProducts(userId, 8)
                : personalizationRepo.getUserInteractedProducts(userId, 8);
            [purchasedIds, userPref, strongInteractedProducts] = await Promise.all([
                personalizationRepo.getUserPurchasedProductIds(userId),
                this.getPreference(userId).catch(() => null),
                strongFetcher.catch(() => [])
            ]);
            const [cPure, cContent] = await Promise.all([
                purchasedIds.length > 0
                    ? personalizationRepo.getCollaborativeRecommendationsByCosine(userId, purchasedIds, poolLimit)
                    : Promise.resolve([]),
                this.recommendByContent(userId, poolLimit, { skipSplit: true })
            ]);
            collabPure = cPure || [];
            contentList = cContent || [];
        }

        const behaviorBrands = Array.from(new Set(
            (Array.isArray(strongInteractedProducts) ? strongInteractedProducts : [])
                .map(p => String(p?.brand || '').trim())
                .filter(Boolean)
        ));
        const surveyBrandSet = new Set(
            [
                ...(Array.isArray(userPref?.favoriteBrands) ? userPref.favoriteBrands : []),
                ...behaviorBrands
            ]
                .map(b => String(b || '').trim().toLowerCase())
                .filter(Boolean)
        );
        const topPopularIdSet = new Set(
            popList.slice(0, 8)
                .filter(p => Number(p.popularityScore || 0) > 6)
                .map(p => Number(p.id))
        );

        const hasCollab = collabPure.length > 0;
        const hasContent = contentList.some(p =>
            p._hasPersonalSignals === true ||
            (p._hasPersonalSignals === undefined && Number(p.matchScore || 0) > 40)
        );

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
                    isTopPopular: topPopularIdSet.has(pid),
                    matchesSurveyBrand: surveyBrandSet.size === 0 || surveyBrandSet.has(String(prod.brand || '').trim().toLowerCase()),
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
            const resolvedBrand = String(p.brand || entry.product?.brand || '').trim().toLowerCase();
            if (resolvedBrand) {
                entry.matchesSurveyBrand = surveyBrandSet.size === 0 || surveyBrandSet.has(resolvedBrand);
            }
            const mScore = Number(p.matchScore || 15);
            // Nếu người dùng đã chọn hãng khảo sát cụ thể (VD: Apple), sản phẩm KHÁC hãng không được tính điểm Lọc nội dung
            const brandAllowedForContent = entry.matchesSurveyBrand;
            entry.cbNorm = (hasContent && brandAllowedForContent)
                ? Math.min(1, Math.max(0, (mScore - 15) / 84))
                : 0;
            entry.contentMatchScore = brandAllowedForContent ? mScore : 15;
            if (hasContent && brandAllowedForContent && Array.isArray(p.matchReasons)) {
                entry.reasons.push(...p.matchReasons);
            }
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
            // Đẩy nhóm cá nhân hóa thực thụ (Lọc cộng tác HOẶC đúng Hãng khảo sát/hành vi) lên trên nhóm phổ biến khác hãng
            const isPersonalizedPriority =
                (entry.cfNorm > 0 && weights.collaborative > 0) ||
                (hasContent && surveyBrandSet.size > 0 && entry.matchesSurveyBrand);
            const brandPriorityBoost = isPersonalizedPriority ? 0.15 : 0;
            const rawWeighted =
                weights.collaborative * entry.cfNorm +
                weights.content * entry.cbNorm +
                weights.popularity * entry.popNorm;

            const alreadyPurchased = purchasedSet.has(pid);
            const seenPenalty = alreadyPurchased ? 0.28 : 0;
            const finalScore = Math.max(0, rawWeighted - seenPenalty);
            const sortKey = Math.max(0, finalScore + brandPriorityBoost);
            const hybridScore = Math.min(99, Math.max(40, Math.round(40 + finalScore * 59)));

            // Chỉ gắn nhãn đúng nguồn mà sản phẩm THỰC SỰ đạt điều kiện (không gắn bừa lên hãng khác)
            const sources = [];
            if (entry.cfNorm > 0 && weights.collaborative > 0) sources.push('collaborative');
            if (weights.content > 0 && entry.matchesSurveyBrand && (surveyBrandSet.size > 0 || entry.cbNorm >= 0.40)) {
                sources.push('content');
            }
            if (entry.isTopPopular && entry.popNorm > 0 && weights.popularity > 0) sources.push('popularity');

            const isPersonalizedMatch = sources.includes('collaborative') || sources.includes('content');
            const sourceLabels = sources.map(s => labelMap[s]);
            const uniqueReasons = Array.from(new Set(entry.reasons.filter(Boolean))).slice(0, 2);
            if (uniqueReasons.length === 0 && sourceLabels.length > 0) {
                uniqueReasons.push(`Kết hợp ${sourceLabels.join(' + ')}`);
            }

            const { _hasPersonalSignals, _rankScore, ...baseProduct } = entry.product;

            return {
                ...baseProduct,
                alreadyPurchased,
                recommendationSource: isPersonalizedMatch ? 'hybrid' : (sources.includes('popularity') ? 'popularity' : null),
                recommendationLabel: isPersonalizedMatch ? 'Kết hợp Hybrid' : (sources.includes('popularity') ? 'Độ phổ biến' : null),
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
                _sortKey: sortKey
            };
        });

        ranked.sort((a, b) => b._sortKey - a._sortKey);
        const finalRanked = excludePurchased
            ? ranked.filter(item => !item.alreadyPurchased)
            : ranked;
        return finalRanked.slice(0, maxLimit).map((item, idx) => {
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
     * Lấy bản đồ nhãn Hybrid cho toàn bộ danh mục & danh sách Đề xuất Hybrid đã LỌC theo cá nhân hóa
     * - tagsByProductId: Gắn nhãn điểm & thứ hạng Hybrid cho toàn bộ kho (dùng khi xem Tất cả SP)
     * - hybridProducts: Danh sách ĐÃ LỌC (loại sản phẩm đã mua, cắt ngưỡng điểm phù hợp, giới hạn Top 12)
     */
    async getProductRecommendationTags(userId = null) {
        const strongFetcher = userId
            ? (typeof personalizationRepo.getUserStrongInteractedProducts === 'function'
                ? personalizationRepo.getUserStrongInteractedProducts(userId, 8).catch(() => [])
                : personalizationRepo.getUserInteractedProducts(userId, 8).catch(() => []))
            : Promise.resolve([]);

        const [hybridList, pref, strongInteracted] = await Promise.all([
            this.recommendByHybrid(userId, 200, { excludePurchased: false }),
            userId ? this.getPreference(userId).catch(() => null) : Promise.resolve(null),
            strongFetcher
        ]);

        const tagsByProductId = {};

        hybridList.forEach(item => {
            const pid = String(item.id);
            const sources = Array.isArray(item.recommendationSources) ? item.recommendationSources : [];
            // Chỉ đưa vào tagsByProductId những sản phẩm thực sự thuộc ít nhất 1 bộ lọc (tránh gắn nhãn bừa lên mọi SP)
            if (sources.length === 0) return;
            const isPersonalizedTag = sources.includes('collaborative') || sources.includes('content');
            tagsByProductId[pid] = {
                productId: Number(item.id),
                primarySource: isPersonalizedTag ? 'hybrid' : sources[0],
                primaryLabel: isPersonalizedTag ? 'Kết hợp Hybrid' : ((item.recommendationLabels && item.recommendationLabels[0]) || ''),
                sources,
                labels: item.recommendationLabels || [],
                hybridScore: isPersonalizedTag ? (item.hybridScore || null) : null,
                hybridRank: item.hybridRank || null,
                alreadyPurchased: Boolean(item.alreadyPurchased),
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

        const isPersonalized = Boolean(userId && (weights.content > 0 || weights.collaborative > 0));

        // Lọc thật sự danh sách Đề xuất Hybrid cho trang Sản phẩm (không đổ toàn bộ 43 SP trong kho)
        const unpurchased = hybridList.filter(item => !item.alreadyPurchased);
        const basePool = unpurchased.length > 0 ? unpurchased : hybridList;

        const surveyBrands = Array.isArray(pref?.favoriteBrands) ? pref.favoriteBrands.filter(Boolean) : [];
        const strongBehaviorBrands = Array.from(new Set(
            (Array.isArray(strongInteracted) ? strongInteracted : [])
                .map(p => String(p?.brand || '').trim())
                .filter(Boolean)
        ));
        const combinedPreferredBrands = Array.from(new Set([...surveyBrands, ...strongBehaviorBrands]));
        const surveyBrandSet = new Set(combinedPreferredBrands.map(b => String(b).trim().toLowerCase()));
        const prefMinBudget = Number(pref?.minBudget || 0);
        const prefMaxBudget = Number(pref?.maxBudget || 0);
        const hasSurveyBudget = prefMinBudget > 0 || prefMaxBudget > 0;
        const effectiveSurveyMax = prefMaxBudget > 0 ? prefMaxBudget : Infinity;

        let filteredHybridProducts;
        if (isPersonalized) {
            const matchesSurveyStrict = (item) => {
                const brandOk = surveyBrandSet.size === 0 || surveyBrandSet.has(String(item.brand || '').trim().toLowerCase());
                const price = Number(item.price || 0);
                const budgetOk = !hasSurveyBudget || (price >= prefMinBudget && price <= effectiveSurveyMax);
                return brandOk && budgetOk;
            };

            const exactSurveyMatches = basePool.filter(matchesSurveyStrict);
            const sameBrandMatches = surveyBrandSet.size > 0
                ? basePool.filter(item => surveyBrandSet.has(String(item.brand || '').trim().toLowerCase()))
                : [];
            const collabMatches = basePool.filter(item => Number(item.hybridBreakdown?.collaborative?.normalized || 0) > 0);

            if (surveyBrandSet.size > 0 && (exactSurveyMatches.length > 0 || sameBrandMatches.length > 0 || collabMatches.length > 0)) {
                // Thứ tự ưu tiên: (1) Đúng Hãng + đúng Ngân sách -> (2) Ứng viên Lọc cộng tác (nếu có) -> (3) Các mẫu khác cùng Hãng khảo sát/hành vi
                const merged = [];
                const seenIds = new Set();
                for (const item of [...exactSurveyMatches, ...collabMatches, ...sameBrandMatches]) {
                    const idNum = Number(item.id);
                    if (!seenIds.has(idNum)) {
                        seenIds.add(idNum);
                        merged.push(item);
                    }
                }
                filteredHybridProducts = merged.slice(0, 12);
            } else {
                const strongMatches = basePool.filter(item => {
                    const cfNorm = Number(item.hybridBreakdown?.collaborative?.normalized || 0);
                    const cbNorm = Number(item.hybridBreakdown?.content?.normalized || 0);
                    return cfNorm > 0 || cbNorm >= 0.40;
                });
                filteredHybridProducts = strongMatches.length > 0
                    ? strongMatches.slice(0, 12)
                    : basePool.slice(0, 8);
            }
        } else {
            filteredHybridProducts = basePool.slice(0, 12);
        }

        const preferredBrands = combinedPreferredBrands.length > 0
            ? combinedPreferredBrands
            : (isPersonalized
                ? Array.from(new Set(filteredHybridProducts.slice(0, 4).map(p => p.brand).filter(Boolean)))
                : []);

        return {
            mode: 'weighted_hybrid',
            isPersonalized,
            preferredBrands,
            weights,
            totalHybridProducts: filteredHybridProducts.length,
            totalCatalogProducts: hybridList.length,
            tagsByProductId,
            hybridProducts: filteredHybridProducts,
            allRankedProducts: hybridList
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

        const budgetConstraint = (minBudget > 0 || maxBudget > 0) ? { minBudget, maxBudget } : null;
        const scoredProducts = this.applyBrandExplorationSplit(scoredAll, favoriteBrands, limit, budgetConstraint).map(p => ({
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
