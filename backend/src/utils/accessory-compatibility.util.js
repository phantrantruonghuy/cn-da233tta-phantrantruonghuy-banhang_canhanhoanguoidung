/**
 * Chuẩn hóa Thương hiệu & Khả năng tương thích theo từng Hãng cho Phụ kiện.
 * Đảm bảo nguyên tắc: Phụ kiện hãng nào chỉ tương thích đúng hãng đó;
 * phụ kiện chuẩn chung (Type-C / PD / Giá đỡ) mới đánh dấu Dùng chung đa hãng.
 */

const PHONE_BRAND_RULES = [
    { key: 'apple', label: 'Apple (iPhone)', pattern: /\b(apple|iphone|airpods|magsafe|lightning|mfi)\b/i },
    { key: 'samsung', label: 'Samsung', pattern: /\b(samsung|galaxy|buds\s?3|super fast charging)\b/i },
    { key: 'xiaomi', label: 'Xiaomi', pattern: /\b(xiaomi|redmi|poco|mi\s)\b/i },
    { key: 'oppo', label: 'OPPO', pattern: /\b(oppo|reno|enco|find\s?x)\b/i },
    { key: 'vivo', label: 'Vivo', pattern: /\b(vivo|iqoo)\b/i },
    { key: 'realme', label: 'Realme', pattern: /\b(realme|narzo)\b/i }
];

const THIRD_PARTY_ACCESSORY_BRANDS = ['Anker', 'Baseus', 'Belkin', 'Ugreen', 'Spigen', 'JCPAL', 'Xmobile'];
const UNIVERSAL_DEFAULT_COMPATIBLE = 'Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)';

function inferAccessoryBrand(name = '', currentBrand = '') {
    const cleanCurrent = String(currentBrand || '').trim();
    if (cleanCurrent && cleanCurrent.toLowerCase() !== 'chính hãng') {
        return cleanCurrent;
    }

    const txt = String(name || '');
    for (const thirdParty of THIRD_PARTY_ACCESSORY_BRANDS) {
        if (new RegExp(`\\b${thirdParty}\\b`, 'i').test(txt)) {
            return thirdParty;
        }
    }
    if (/\b(apple|iphone|airpods)\b/i.test(txt)) return 'Apple';
    if (/\b(samsung|galaxy)\b/i.test(txt)) return 'Samsung';
    if (/\b(xiaomi|redmi|poco)\b/i.test(txt)) return 'Xiaomi';
    if (/\b(oppo|enco)\b/i.test(txt)) return 'OPPO';
    if (/\bvivo\b/i.test(txt)) return 'Vivo';
    if (/\brealme\b/i.test(txt)) return 'Realme';

    return cleanCurrent || 'Chính hãng';
}

function inferAccessoryCompatibility(name = '', type = '', brand = '') {
    const fullText = `${name || ''} ${brand || ''}`.trim();

    // 1. Trường hợp model máy cụ thể trong tên (ốp lưng / miếng dán)
    const specificMatches = [];
    const iphoneModelMatch = fullText.match(/iPhone\s+\d+(?:\s+Pro\s+Max|\s+Pro|\s+Plus)?/i);
    if (iphoneModelMatch) specificMatches.push(`Apple (${iphoneModelMatch[0].trim()})`);

    const galaxyModelMatch = fullText.match(/(?:Samsung\s+)?Galaxy\s+[A-Z]\d+(?:\s+Ultra|\s+Plus|\s+FE)?/i);
    if (galaxyModelMatch) specificMatches.push(`Samsung (${galaxyModelMatch[0].replace(/^Samsung\s+/i, '').trim()})`);

    if (specificMatches.length > 0) {
        return specificMatches.join(', ');
    }

    // 2. Phụ kiện gắn liền thương hiệu điện thoại cụ thể
    const matchedBrands = PHONE_BRAND_RULES
        .filter(rule => rule.pattern.test(fullText))
        .map(rule => rule.label);

    if (matchedBrands.length > 0) {
        return matchedBrands.join(', ');
    }

    // 3. Phụ kiện dùng chung (củ sạc GaN PD, cáp Type-C to Type-C, giá đỡ, pin dự phòng đa năng...)
    return UNIVERSAL_DEFAULT_COMPATIBLE;
}

function extractBrandKeysFromText(text = '') {
    const raw = String(text || '');
    const keys = new Set();
    for (const rule of PHONE_BRAND_RULES) {
        if (rule.pattern.test(raw)) {
            keys.add(rule.key);
        }
    }
    return keys;
}

function scoreAccessoryForBrand(accessory, targetBrand = '') {
    const brandLower = String(targetBrand || '').trim().toLowerCase();
    if (!brandLower) return 1;

    const targetKey = brandLower.includes('iphone') || brandLower === 'apple'
        ? 'apple'
        : brandLower;

    const accCombined = `${accessory?.name || ''} ${accessory?.brand || ''} ${accessory?.compatible || ''}`;
    const compatibleStr = String(accessory?.compatible || '').toLowerCase();
    const isUniversal = /dùng chung|đa hãng|universal/i.test(compatibleStr);
    const accBrandKeys = extractBrandKeysFromText(accCombined);

    // Ưu tiên cao nhất: phụ kiện khớp trực tiếp đúng hãng đó
    if (accBrandKeys.has(targetKey)) {
        return 20;
    }

    // Nếu phụ kiện dành riêng cho một/nhiều hãng KHÁC và KHÔNG phải dùng chung -> loại trừ
    if (accBrandKeys.size > 0 && !isUniversal) {
        return -100;
    }

    // Phụ kiện dùng chung đa hãng (Củ sạc PD, cáp Type-C, giá đỡ...)
    if (isUniversal || accBrandKeys.size === 0) {
        return 8;
    }

    return -100;
}

function filterAndRankAccessoriesForBrands(accessories = [], targetBrands = [], limit = 4) {
    const brands = (Array.isArray(targetBrands) ? targetBrands : [targetBrands])
        .map(b => String(b || '').trim())
        .filter(Boolean);

    if (brands.length === 0) {
        return accessories.slice(0, limit);
    }

    const scored = accessories
        .map(acc => {
            const bestScore = Math.max(...brands.map(b => scoreAccessoryForBrand(acc, b)));
            return { acc, score: bestScore };
        })
        .filter(item => item.score > 0)
        .sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return Number(b.acc?.rating || 0) - Number(a.acc?.rating || 0);
        });

    return scored.slice(0, limit).map(item => item.acc);
}

module.exports = {
    UNIVERSAL_DEFAULT_COMPATIBLE,
    inferAccessoryBrand,
    inferAccessoryCompatibility,
    scoreAccessoryForBrand,
    filterAndRankAccessoriesForBrands
};
