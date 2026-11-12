const { Product } = require('../models');
const { Op } = require('sequelize');
const personalizationRepo = require('./personalization.repository');

class ProductRepository {
    async findById(id) {
        return await Product.findByPk(id);
    }

    async findAll({ search, brand, minPrice, maxPrice, ram, storage, hot, discount, bestSelling, sort, page = 1, limit = 12, admin }) {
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
            where.ram = Number(ram);
        }

        if (storage) {
            where.storage = Number(storage);
        }

        if (hot !== undefined) {
            where.hot = hot === true || hot === 'true';
        }

        if (discount !== undefined) {
            where.discount = { [Op.gt]: 0 };
        }

        const isBestSelling = bestSelling === true || bestSelling === 'true';
        if (bestSelling !== undefined) {
            where.bestSelling = isBestSelling;
        }

        // Đồng bộ danh sách Sản phẩm Bán chạy với Thuật toán Độ phổ biến (Popularity Algorithm)
        // Đưa các sản phẩm bán chạy có điểm tương tác và phổ biến cao nhất (iPhone 16 Pro Max, S24 Ultra...) lên đầu
        if (isBestSelling && !sort && !search && !brand) {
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
        if (sort === 'price-desc') order = [['price', 'DESC']];
        if (sort === 'name-asc') order = [['name', 'ASC']];
        if (sort === 'discount') order = [['discount', 'DESC']];
        else if (isBestSelling && !sort) {
            order = [['hot', 'DESC'], ['rating', 'DESC'], ['id', 'ASC']];
        }

        const offset = (Number(page) - 1) * Number(limit);

        const { count, rows } = await Product.findAndCountAll({
            where,
            order,
            limit: Number(limit),
            offset: Number(offset)
        });

        // Bộ lọc Độ phổ biến: Ghi nhận lượt tìm kiếm sản phẩm (Search: 1.5 điểm)
        if (search && String(search).trim() && rows.length > 0) {
            personalizationRepo.recordSearchHits(rows.map(r => r.id)).catch(() => {});
        }

        return {
            total: count,
            products: rows,
            page: Number(page),
            totalPages: Math.ceil(count / Number(limit))
        };
    }

    async create(productData) {
        if (productData.stock !== undefined) {
            const s = Number(productData.stock);
            if (s <= 0) {
                productData.isActive = false;
            } else if (productData.isActive === undefined) {
                productData.isActive = true;
            }
        }
        return await Product.create(productData);
    }

    async update(id, updateData) {
        const product = await this.findById(id);
        if (!product) return null;
        if (updateData.stock !== undefined) {
            const s = Number(updateData.stock);
            if (s <= 0) {
                updateData.isActive = false;
            } else if (updateData.isActive === undefined && product.stock <= 0) {
                updateData.isActive = true;
            }
        }
        return await product.update(updateData);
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
