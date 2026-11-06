const adminService = require('../services/admin.service');
const userRepository = require('../repositories/user.repository');
const orderRepository = require('../repositories/order.repository');
const personalizationService = require('../services/personalization.service');
const { Order, OrderItem, Review, Product, UserWishlist, UserBrowsingHistory, UserPreference } = require('../models');
const { hashPassword } = require('../utils/password.util');
const { sendSuccess, sendError } = require('../utils/response.util');
const { ROLES } = require('../constants');

class AdminController {
    async getStats(req, res, next) {
        try {
            const stats = await adminService.getDashboardStats();
            return sendSuccess(res, stats);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getCustomers(req, res, next) {
        try {
            const [customers, orders, wishlists, views, prefs, reviews, products] = await Promise.all([
                userRepository.findAll({ role: ROLES.USER }),
                Order.findAll({
                    attributes: ['id', 'userId', 'total', 'status'],
                    include: [{ model: OrderItem, as: 'items', attributes: ['productId', 'productName', 'quantity'] }]
                }),
                UserWishlist.findAll({ attributes: ['userId', 'productId'] }),
                UserBrowsingHistory.findAll({ attributes: ['userId', 'productId', 'viewCount'] }),
                UserPreference.findAll({ attributes: ['userId', 'favoriteBrands', 'surveyData', 'onboardingCompleted'] }),
                Review.findAll({ attributes: ['userId', 'productId', 'rating', 'status'] }),
                Product.findAll({ attributes: ['id', 'name', 'brand'] })
            ]);

            const productMap = new Map();
            products.forEach(p => {
                productMap.set(Number(p.id), {
                    id: Number(p.id),
                    name: p.name,
                    brand: p.brand || 'Khác'
                });
            });

            const orderCountMap = new Map();
            const implicitBrandUserMap = new Map(); // uid -> Map<brand, count>
            const productInteractUserMap = new Map(); // uid -> Map<productId, { id, name, brand, count }>
            const aiScoreUserMap = new Map(); // uid -> Map<brand, score>

            const addBrandImplicit = (uid, brand, count = 1) => {
                if (!uid || !brand || count <= 0) return;
                if (!implicitBrandUserMap.has(uid)) implicitBrandUserMap.set(uid, new Map());
                const bMap = implicitBrandUserMap.get(uid);
                bMap.set(brand, (bMap.get(brand) || 0) + count);
            };

            const addProductInteract = (uid, prod, count = 1) => {
                if (!uid || !prod || !prod.id || count <= 0) return;
                if (!productInteractUserMap.has(uid)) productInteractUserMap.set(uid, new Map());
                const pMap = productInteractUserMap.get(uid);
                const prev = pMap.get(prod.id) || { id: prod.id, name: prod.name, brand: prod.brand, count: 0 };
                prev.count += count;
                pMap.set(prod.id, prev);
            };

            const addAiBrandScore = (uid, brand, delta) => {
                if (!uid || !brand || !delta) return;
                if (!aiScoreUserMap.has(uid)) aiScoreUserMap.set(uid, new Map());
                const sMap = aiScoreUserMap.get(uid);
                sMap.set(brand, Number(((sMap.get(brand) || 0) + delta).toFixed(1)));
            };

            orders.forEach(o => {
                if (o.userId) {
                    const uid = Number(o.userId);
                    orderCountMap.set(uid, (orderCountMap.get(uid) || 0) + 1);
                    if (o.status !== 'cancelled' && Array.isArray(o.items)) {
                        o.items.forEach(item => {
                            const prod = productMap.get(Number(item.productId));
                            const qty = Math.max(1, Number(item.quantity || 1));
                            if (prod) {
                                addBrandImplicit(uid, prod.brand, qty);
                                addProductInteract(uid, prod, qty);
                                addAiBrandScore(uid, prod.brand, 5.0 * Math.min(3, qty));
                            }
                        });
                    }
                }
            });

            const wishlistCountMap = new Map();
            wishlists.forEach(w => {
                const uid = Number(w.userId);
                wishlistCountMap.set(uid, (wishlistCountMap.get(uid) || 0) + 1);
                const prod = productMap.get(Number(w.productId));
                if (prod) {
                    addBrandImplicit(uid, prod.brand, 1);
                    addProductInteract(uid, prod, 1);
                    addAiBrandScore(uid, prod.brand, 2.0);
                }
            });

            const viewCountMap = new Map();
            views.forEach(v => {
                const uid = Number(v.userId);
                const vCount = Math.max(1, Number(v.viewCount || 1));
                viewCountMap.set(uid, (viewCountMap.get(uid) || 0) + 1);
                const prod = productMap.get(Number(v.productId));
                if (prod) {
                    addBrandImplicit(uid, prod.brand, vCount);
                    addProductInteract(uid, prod, vCount);
                    const viewScore = vCount >= 3 ? 2.0 : Number((0.5 * vCount).toFixed(1));
                    addAiBrandScore(uid, prod.brand, viewScore);
                }
            });

            reviews.forEach(r => {
                if (!r.userId || (r.status && r.status !== 'approved')) return;
                const uid = Number(r.userId);
                const prod = productMap.get(Number(r.productId));
                if (prod) {
                    addProductInteract(uid, prod, 1);
                    const rating = Number(r.rating || 5);
                    let scoreDelta = 0;
                    if (rating >= 4) scoreDelta = rating;
                    else if (rating === 3) scoreDelta = 1.5;
                    else scoreDelta = -2.0;
                    addAiBrandScore(uid, prod.brand, scoreDelta);
                }
            });

            const prefMap = new Map();
            prefs.forEach(p => {
                prefMap.set(Number(p.userId), p);
            });

            const enriched = customers.map(c => {
                const json = typeof c.toJSON === 'function' ? c.toJSON() : { ...c };
                const uid = Number(json.id);
                const pref = prefMap.get(uid);

                let favBrands = pref?.favoriteBrands || [];
                if (typeof favBrands === 'string') {
                    try { favBrands = JSON.parse(favBrands); } catch (e) { favBrands = []; }
                }
                let surveyData = pref?.surveyData || {};
                if (typeof surveyData === 'string') {
                    try { surveyData = JSON.parse(surveyData); } catch (e) { surveyData = {}; }
                }

                // Danh sách hãng từ click ngầm định (Implicit) sắp xếp giảm dần
                const bMap = implicitBrandUserMap.get(uid) || new Map();
                const implicitBrands = Array.from(bMap.entries())
                    .map(([brand, count]) => ({ brand, count }))
                    .sort((a, b) => b.count - a.count);

                // Sản phẩm được khách quan tâm nhất
                const pMap = productInteractUserMap.get(uid) || new Map();
                const sortedProducts = Array.from(pMap.values()).sort((a, b) => b.count - a.count);
                const topProduct = sortedProducts.length > 0 ? sortedProducts[0] : null;

                // Điểm AI học được từ đánh giá & hành vi
                const sMap = aiScoreUserMap.get(uid) || new Map();
                const aiLearnedBrands = Array.from(sMap.entries())
                    .map(([brand, score]) => ({ brand, score: Number(score.toFixed(1)) }))
                    .filter(item => item.score !== 0)
                    .sort((a, b) => b.score - a.score);

                // Phân loại Tài khoản mới (đăng nhập lần 1: <= 1) vs Tài khoản cũ (từ lần 2: >= 2)
                const loginCount = Number(json.loginCount || 0);
                const accountType = loginCount >= 2 ? 'old' : 'new';

                // Tiến độ 5 câu khảo sát (X/5 câu) & câu tiếp theo cần làm (resumeStep)
                const surveyProgress = personalizationService.calculateSurveyProgress(pref);

                return {
                    ...json,
                    loginCount,
                    accountType,
                    ordersCount: orderCountMap.get(uid) || 0,
                    wishlistCount: wishlistCountMap.get(uid) || 0,
                    viewedProductsCount: viewCountMap.get(uid) || 0,
                    favoriteBrands: Array.isArray(favBrands) ? favBrands : [],
                    surveyData: surveyData || {},
                    surveyProgress,
                    implicitBrands,
                    topProduct,
                    aiLearnedBrands,
                    hasSurvey: Boolean(surveyProgress.isFullCompleted)
                };
            });

            return sendSuccess(res, enriched);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getCustomerDetail(req, res, next) {
        try {
            const userId = Number(req.params.id);
            const user = await userRepository.findById(userId);
            if (!user) {
                return sendError(res, 'Không tìm thấy khách hàng', 404);
            }

            const [preference, wishlist, browsingHistory, orders, reviews] = await Promise.all([
                personalizationService.getPreference(userId),
                personalizationService.getWishlist(userId),
                personalizationService.getRecentlyViewed(userId, 20),
                orderRepository.findByUserId(userId),
                Review.findAll({
                    where: { userId },
                    include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'brand', 'image', 'price'] }],
                    order: [['createdAt', 'DESC']]
                })
            ]);

            const userJson = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
            delete userJson.password;
            const surveyProgress = personalizationService.calculateSurveyProgress(preference);

            return sendSuccess(res, {
                ...userJson,
                preference,
                surveyProgress,
                wishlist,
                browsingHistory,
                orders,
                reviews
            });
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async createCustomer(req, res, next) {
        try {
            const { name, email, phone, address, password } = req.body || {};
            if (!name || !phone) {
                return sendError(res, 'Vui lòng nhập họ tên và số điện thoại', 400);
            }
            const existingPhone = await userRepository.findByPhone(phone);
            if (existingPhone) {
                return sendError(res, 'Số điện thoại này đã được đăng ký', 400);
            }
            if (email) {
                const existingEmail = await userRepository.findByEmail(email);
                if (existingEmail) {
                    return sendError(res, 'Email này đã được đăng ký', 400);
                }
            }
            const hashedPassword = await hashPassword(password || '123456');
            const created = await userRepository.create({
                name,
                email: email || `${phone}@khachhang.vn`,
                phone,
                address: address || '',
                password: hashedPassword,
                role: ROLES.USER
            });
            const json = typeof created.toJSON === 'function' ? created.toJSON() : { ...created };
            delete json.password;
            return sendSuccess(res, json, 'Thêm khách hàng thành công', 201);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async updateCustomer(req, res, next) {
        try {
            const { name, email, phone, address } = req.body || {};
            const updated = await userRepository.update(req.params.id, {
                ...(name !== undefined ? { name } : {}),
                ...(email !== undefined ? { email } : {}),
                ...(phone !== undefined ? { phone } : {}),
                ...(address !== undefined ? { address } : {})
            });
            if (!updated) {
                return sendError(res, 'Không tìm thấy khách hàng', 404);
            }
            const json = typeof updated.toJSON === 'function' ? updated.toJSON() : { ...updated };
            delete json.password;
            return sendSuccess(res, json, 'Cập nhật thông tin khách hàng thành công');
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async deleteCustomer(req, res, next) {
        try {
            await userRepository.delete(req.params.id);
            return sendSuccess(res, null, 'Xóa khách hàng thành công');
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async updateOrder(req, res, next) {
        try {
            const order = await Order.findByPk(req.params.id);
            if (!order) {
                return sendError(res, 'Không tìm thấy đơn hàng', 404);
            }
            const { customerName, customerPhone, customerAddress, status, total, note } = req.body || {};
            await order.update({
                ...(customerName !== undefined ? { customerName } : {}),
                ...(customerPhone !== undefined ? { customerPhone } : {}),
                ...(customerAddress !== undefined ? { customerAddress } : {}),
                ...(status !== undefined ? { status } : {}),
                ...(total !== undefined ? { total: Number(total) } : {}),
                ...(note !== undefined ? { note } : {})
            });
            const updated = await orderRepository.findById(order.id);
            return sendSuccess(res, updated, 'Cập nhật đơn hàng thành công');
        } catch (error) {
            return sendError(res, error.message);
        }
    }
}

module.exports = new AdminController();
