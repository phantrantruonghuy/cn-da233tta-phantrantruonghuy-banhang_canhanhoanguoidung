const { Product } = require('../models');
const { Op } = require('sequelize');
const personalizationRepo = require('./personalization.repository');

const PROMO_DISCOUNT_PERCENT = 10;

function applyProductPromoPricing(inputData, existingProduct = null) {
    const payload = { ...inputData };
    const hasPricingField =
        payload.price !== undefined ||
        payload.basePrice !== undefined ||
        payload.oldPrice !== undefined ||
        payload.discount !== undefined ||
        payload.isPromo !== undefined;

    if (!hasPricingField) {
        return payload;
    }

    const existingOld = existingProduct ? Number(existingProduct.oldPrice || 0) : 0;
    const existingPrice = existingProduct ? Number(existingProduct.price || 0) : 0;
    const existingWasPromo = existingOld > existingPrice && existingPrice > 0;

    let isPromo;
    if (payload.isPromo !== undefined) {
        isPromo = payload.isPromo === true || payload.isPromo === 'true';
    } else if (payload.discount !== undefined) {
        isPromo = Number(payload.discount) > 0;
    } else if (payload.oldPrice !== undefined) {
        const nextPrice = payload.price !== undefined ? Number(payload.price) : existingPrice;
        isPromo = Number(payload.oldPrice) > nextPrice && nextPrice > 0;
    } else {
        isPromo = existingWasPromo;
    }

    let basePrice = 0;
    if (Number(payload.basePrice) > 0) {
        basePrice = Math.round(Number(payload.basePrice));
    } else if (isPromo && Number(payload.oldPrice) > 0) {
        basePrice = Math.round(Number(payload.oldPrice));
    } else if (payload.price !== undefined && Number(payload.price) > 0) {
        basePrice = Math.round(Number(payload.price));
    } else if (existingWasPromo) {
        basePrice = Math.round(existingOld);
    } else if (existingPrice > 0) {
        basePrice = Math.round(existingPrice);
    }

    if (basePrice > 0) {
        if (isPromo) {
            payload.oldPrice = basePrice;
            payload.price = Math.round(basePrice * (1 - PROMO_DISCOUNT_PERCENT / 100));
            payload.discount = PROMO_DISCOUNT_PERCENT;
        } else {
            payload.price = basePrice;
            payload.oldPrice = 0;
            payload.discount = 0;
        }
    }

    delete payload.basePrice;
    delete payload.isPromo;
    return payload;
}

class ProductRepository {
    async findById(id) {
        return await Product.findByPk(id);
    }

    async findAll({ search, brand, minPrice, maxPrice, ram, storage, screen, battery, hot, discount, bestSelling, sort, page = 1, limit = 12, admin }) {
        const where = {};

        // Nếu KHÔNG phải Admin truy vấn (Web người dùng mua hàng):
        // Tự động đóng hiển thị sản phẩm hết hàng hoặc bị ẩn (isActive = true và stock > 0)
        if (admin !== true && admin !== 'true') {
            where.isActive = true;
            where.stock = { [Op.gt]: 0 };
        }

        if (search) {
            const rawSearch = String(search).trim();
            // Chuẩn hóa từ khóa viết tắt phổ biến (vd: ip 16, ip16 -> iPhone 16; ip -> iPhone; ss -> Samsung)
            const normalized = rawSearch
                .replace(/\bip\s*(\d+)/gi, 'iPhone $1')
                .replace(/\bip\b/gi, 'iPhone')
                .replace(/\bss\s*([a-z\d]+)/gi, 'Samsung $1')
                .replace(/\bss\b/gi, 'Samsung')
                .trim();

            const words = normalized.split(/\s+/).filter(Boolean);
            if (words.length > 1) {
                where[Op.and] = words.map(w => ({
                    [Op.or]: [
                        { name: { [Op.like]: `%${w}%` } },
                        { brand: { [Op.like]: `%${w}%` } }
                    ]
                }));
            } else if (words.length === 1) {
                where[Op.or] = [
                    { name: { [Op.like]: `%${normalized}%` } },
                    { brand: { [Op.like]: `%${normalized}%` } }
                ];
            }
        }

        if (brand) {
            where.brand = brand;
        }

        if (minPrice || maxPrice) {
            where.price = {};
            if (minPrice) where.price[Op.gte] = Number(minPrice);
            if (maxPrice) where.price[Op.lte] = Number(maxPrice);
        }

        if (ram) {
            const ramVal = Number(ram);
            where.ram = ramVal >= 12 ? { [Op.gte]: ramVal } : ramVal;
        }

        if (storage) {
            const storageVal = Number(storage);
            where.storage = storageVal >= 512 ? { [Op.gte]: storageVal } : storageVal;
        }

        if (hot !== undefined) {
            where.hot = hot === true || hot === 'true';
        }

        if (discount !== undefined) {
            const wantDiscount = discount === true || discount === 'true' || Number(discount) > 0;
            where.discount = wantDiscount ? { [Op.gt]: 0 } : 0;
        }

        const isBestSelling = bestSelling === true || bestSelling === 'true';
        if (bestSelling !== undefined) {
            where.bestSelling = isBestSelling;
        }

        // Đồng bộ danh sách Sản phẩm Bán chạy với Thuật toán Độ phổ biến (Popularity Algorithm)
        // Đưa các sản phẩm bán chạy có điểm tương tác và phổ biến cao nhất (iPhone 16 Pro Max, S24 Ultra...) lên đầu
        if (isBestSelling && !sort && !search && !brand && !screen && !battery) {
            try {
                const popularList = await personalizationRepo.getPopularProducts(Math.max(30, Number(limit) * 2));
                const filtered = popularList.filter(p => Boolean(p.bestSelling));
                const candidates = filtered.length >= Number(limit) ? filtered : popularList;
                const pageNum = Number(page) || 1;
                const limitNum = Number(limit) || 8;
                const offset = (pageNum - 1) * limitNum;
                const paged = candidates.slice(offset, offset + limitNum);

                if (paged.length > 0) {
                    return {
                        total: candidates.length,
                        products: paged,
                        page: pageNum,
                        totalPages: Math.ceil(candidates.length / limitNum)
                    };
                }
            } catch (err) {
                // Fallback nếu có lỗi khi tính toán ma trận tương tác
            }
        }

        let order = [['createdAt', 'DESC']];
        if (sort === 'price-asc') order = [['price', 'ASC']];
        else if (sort === 'price-desc') order = [['price', 'DESC']];
        else if (sort === 'name-asc') order = [['name', 'ASC']];
        else if (sort === 'name-desc') order = [['name', 'DESC']];
        else if (sort === 'rating-desc') order = [['rating', 'DESC'], ['viewCount', 'DESC']];
        else if (sort === 'discount') order = [['discount', 'DESC']];
        else if (isBestSelling && !sort) {
            order = [['hot', 'DESC'], ['rating', 'DESC'], ['id', 'ASC']];
        }

        const pageNum = Math.max(1, Number(page) || 1);
        const limitNum = Math.max(1, Number(limit) || 12);
        const offset = (pageNum - 1) * limitNum;

        const hasSpecFilter = Boolean(screen || battery);
        let count = 0;
        let rows = [];

        if (hasSpecFilter) {
            const allMatched = await Product.findAll({ where, order });
            const filteredBySpecs = allMatched.filter(prod => {
                let specsObj = prod.specs;
                if (typeof specsObj === 'string') {
                    try { specsObj = JSON.parse(specsObj); } catch (e) { specsObj = {}; }
                }
                specsObj = specsObj || {};
                const specsStr = JSON.stringify(specsObj);

                if (screen) {
                    const screenText = String(specsObj['Màn hình'] || specsObj.screen || specsStr || '');
                    const sizeMatch = screenText.match(/(\d+(?:\.\d+)?)\s*(?:"|''|inch)/i);
                    const inch = sizeMatch ? parseFloat(sizeMatch[1]) : null;
                    if (screen === 'small' && (inch === null || inch >= 6.5)) return false;
                    if (screen === 'large' && (inch === null || inch < 6.5)) return false;
                }

                if (battery) {
                    const batteryText = String(specsObj['Pin'] || specsObj.battery || specsStr || '');
                    const mahMatch = batteryText.match(/(\d{4,5})\s*mah/i);
                    const mah = mahMatch ? parseInt(mahMatch[1], 10) : null;
                    const [minB, maxB] = String(battery).split('-').map(Number);
                    if (mah === null) return false;
                    if (Number.isFinite(minB) && mah < minB) return false;
                    if (Number.isFinite(maxB) && mah > maxB) return false;
                }

                return true;
            });

            count = filteredBySpecs.length;
            rows = filteredBySpecs.slice(offset, offset + limitNum);
        } else {
            const result = await Product.findAndCountAll({
                where,
                order,
                limit: limitNum,
                offset
            });
            count = result.count;
            rows = result.rows;
        }

        // Bộ lọc Độ phổ biến: Chỉ ghi nhận lượt tìm kiếm khi từ khóa trả về nhóm sản phẩm cụ thể (<= 3 SP)
        if (search && String(search).trim() && rows.length > 0 && count <= 3) {
            personalizationRepo.recordSearchHits(rows.map(r => r.id)).catch(() => {});
        }

        return {
            total: count,
            products: rows,
            page: pageNum,
            totalPages: Math.ceil(count / limitNum)
        };
    }

    async create(productData) {
        const payload = applyProductPromoPricing(productData, null);
        if (payload.stock !== undefined) {
            const s = Number(payload.stock);
            if (s <= 0) {
                payload.isActive = false;
            } else if (payload.isActive === undefined) {
                payload.isActive = true;
            }
        }
        return await Product.create(payload);
    }

    async update(id, updateData) {
        const product = await this.findById(id);
        if (!product) return null;
        const payload = applyProductPromoPricing(updateData, product);
        if (payload.stock !== undefined) {
            const s = Number(payload.stock);
            if (s <= 0) {
                payload.isActive = false;
            } else if (payload.isActive === undefined && product.stock <= 0) {
                payload.isActive = true;
            }
        }
        return await product.update(payload);
    }

    async delete(id) {
        const product = await this.findById(id);
        if (!product) return false;
        await product.destroy();
        return true;
    }

    async count() {
        return await Product.count();
    }
}

module.exports = new ProductRepository();
