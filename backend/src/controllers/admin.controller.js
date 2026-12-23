const adminService = require('../services/admin.service');
const notificationEventService = require('../services/notification-event.service');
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
                UserBrowsingHistory.findAll({ attributes: ['userId', 'productId', 'viewCount', 'dwellSeconds'] }),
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
                    if (o.status === 'completed' && Array.isArray(o.items)) {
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
                const dSec = Math.max(0, Number(v.dwellSeconds || 0));
                viewCountMap.set(uid, (viewCountMap.get(uid) || 0) + 1);
                const prod = productMap.get(Number(v.productId));
                if (prod) {
                    addBrandImplicit(uid, prod.brand, vCount);
                    addProductInteract(uid, prod, vCount);
                    const viewScore = (vCount >= 3 || dSec >= 50) ? 2.0 : Number((0.5 * vCount).toFixed(1));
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
            const orderService = require('../services/order.service');
            const { customerName, customerPhone, customerAddress, status, paymentStatus, total, note } = req.body || {};
            const validPaymentStatuses = ['unpaid', 'paid', 'refunded'];

            const previousOrder = await orderRepository.findById(req.params.id);
            if (!previousOrder) {
                return sendError(res, 'Không tìm thấy đơn hàng', 404);
            }

            const isSettledPayment = previousOrder.paymentStatus === 'paid' || previousOrder.paymentStatus === 'refunded';
            if (isSettledPayment) {
                if (paymentStatus !== undefined && paymentStatus !== previousOrder.paymentStatus) {
                    return sendError(
                        res,
                        'Không thể thay đổi trực tiếp trạng thái thanh toán của đơn đã đối soát. Nếu cần hoàn tiền, hãy dùng chức năng "Hủy & Xác nhận hoàn tiền".',
                        400
                    );
                }
                if (total !== undefined && Math.round(Number(total)) !== Math.round(Number(previousOrder.total || 0))) {
                    return sendError(res, 'Không thể thay đổi tổng tiền của đơn hàng đã thanh toán', 400);
                }
            }

            let nextStatus = status !== undefined ? status : previousOrder.status;
            if (paymentStatus === 'paid' && previousOrder.paymentStatus !== 'paid' && (!status || status === 'pending')) {
                nextStatus = 'processing';
            }

            orderService.validateAdminStatusTransition(previousOrder, nextStatus);

            const extraFields = {
                ...(customerName !== undefined ? { customerName } : {}),
                ...(customerPhone !== undefined ? { customerPhone } : {}),
                ...(customerAddress !== undefined ? { customerAddress } : {}),
                ...(!isSettledPayment && paymentStatus !== undefined && validPaymentStatuses.includes(paymentStatus) ? { paymentStatus } : {}),
                ...(!isSettledPayment && total !== undefined ? { total: Number(total) } : {}),
                ...(note !== undefined ? { note } : {})
            };

            const updated = await orderRepository.updateStatus(req.params.id, nextStatus, extraFields);
            if (!updated) {
                return sendError(res, 'Không tìm thấy đơn hàng', 404);
            }
            if (previousOrder.paymentStatus !== 'paid' && updated.paymentStatus === 'paid') {
                notificationEventService.emitAdminEvent('payment_confirmed', {
                    orderId: updated.id,
                    orderCode: updated.code,
                    customerName: updated.customerName,
                    total: Number(updated.total || 0),
                    paymentMethod: updated.paymentMethod,
                    paymentStatus: updated.paymentStatus,
                    status: updated.status,
                    actor: 'admin'
                });
            } else {
                notificationEventService.emitAdminEvent('order_updated', {
                    orderId: updated.id,
                    orderCode: updated.code,
                    status: updated.status,
                    paymentStatus: updated.paymentStatus
                });
            }
            return sendSuccess(res, updated, 'Cập nhật đơn hàng thành công');
        } catch (error) {
            return sendError(res, error.message, error.statusCode || 400);
        }
    }

    async refundCancelOrder(req, res, next) {
        try {
            const orderService = require('../services/order.service');
            const { reason, refundTransactionRef } = req.body || {};
            const updated = await orderService.refundAndCancelPaidOrder(req.params.id, {
                reason,
                refundTransactionRef,
                adminUser: req.user || null
            });
            return sendSuccess(res, updated, 'Đã hủy đơn hàng, hoàn tồn kho và ghi nhận mã giao dịch hoàn tiền thành công');
        } catch (error) {
            return sendError(res, error.message, error.statusCode || 400);
        }
    }

    async confirmOrderPayment(req, res, next) {
        try {
            const orderService = require('../services/order.service');
            const result = await orderService.confirmQrPayment(req.params.id, {
                actor: 'admin',
                userId: req.user?.id,
                transactionRef: req.body?.transactionRef || ''
            });
            return sendSuccess(
                res,
                result.order,
                result.alreadyPaid ? 'Đơn hàng này đã được thanh toán trước đó' : 'Đã xác nhận thanh toán QR & chuyển đơn sang Đang xử lý'
            );
        } catch (error) {
            return sendError(res, error.message, error.statusCode || 400);
        }
    }

    /**
     * Lấy toàn bộ dữ liệu quản lý & giám sát 3 bộ lọc gợi ý AI:
     * 1. Lọc độ phổ biến (Popularity)
     * 2. Lọc nội dung (Content-based)
     * 3. Lọc cộng tác Cosine (Collaborative)
     */
    async getRecommendationOverview(req, res, next) {
        try {
            const personalizationRepo = require('../repositories/personalization.repository');
            const [popularProducts, preferences, users, matrix, allOrders] = await Promise.all([
                personalizationRepo.getPopularProducts(15),
                UserPreference.findAll({ raw: true }),
                userRepository.findAll({ role: ROLES.USER }),
                personalizationRepo.buildUserItemInteractionMatrix(),
                Order.findAll({
                    where: { status: 'completed' },
                    attributes: ['id', 'userId', 'total', 'status'],
                    include: [{
                        model: OrderItem,
                        as: 'items',
                        attributes: ['productId', 'productName', 'quantity']
                    }]
                })
            ]);

            const userMap = new Map();
            users.forEach(u => userMap.set(Number(u.id), u));

            // Thống kê đơn hàng và chi tiêu cho từng user
            const userOrderStats = new Map();
            allOrders.forEach(o => {
                if (!o.userId) return;
                const uid = Number(o.userId);
                const existing = userOrderStats.get(uid) || { orderCount: 0, totalSpent: 0, purchasedPids: new Set() };
                existing.orderCount += 1;
                existing.totalSpent += Number(o.total || 0);
                (o.items || []).forEach(it => {
                    if (it.productId) existing.purchasedPids.add(Number(it.productId));
                });
                userOrderStats.set(uid, existing);
            });

            // 1. Phổ biến (Popularity): Top sản phẩm kèm điểm chuẩn từ Bộ lọc Độ phổ biến
            const popularityList = popularProducts.map((p, idx) => ({
                rank: idx + 1,
                id: p.id,
                name: p.name,
                brand: p.brand,
                price: Number(p.price || 0),
                image: p.image,
                viewCount: Number(p.popularityBreakdown?.views ?? p.viewCount ?? 0),
                rating: Number(p.popularityBreakdown?.actualRating ?? p.rating ?? 5),
                hot: !!p.hot,
                bestSelling: !!p.bestSelling,
                popularityScore: Number(p.popularityScore || 0),
                popularityBreakdown: p.popularityBreakdown || null
            }));

            // 2. Nội dung (Content-based): Danh sách hồ sơ khảo sát (tính điểm n/5)
            const contentProfiles = preferences.map(pref => {
                const u = userMap.get(Number(pref.userId)) || { name: 'Khách hàng #' + pref.userId, email: '' };
                const survey = typeof pref.surveyData === 'string' ? JSON.parse(pref.surveyData || '{}') : (pref.surveyData || {});
                const brands = typeof pref.favoriteBrands === 'string' ? JSON.parse(pref.favoriteBrands || '[]') : (pref.favoriteBrands || []);
                
                // Đánh giá tiến độ n/5 theo 5 tiêu chí: Hãng, Ngân sách, Nhu cầu, Cấu hình, Màn hình
                const progress = personalizationService.calculateSurveyProgress(pref);
                const completedCount = progress ? progress.completedCount : 0;

                return {
                    userId: pref.userId,
                    userName: u.name,
                    userEmail: u.email,
                    favoriteBrands: brands,
                    minBudget: Number(pref.minBudget || 0),
                    maxBudget: Number(pref.maxBudget || 0),
                    usageNeeds: survey.usageNeeds || [],
                    ramStorageLevel: survey.ramStorageLevel || '',
                    screenPreference: survey.screenPreference || '',
                    prioritizeDiscount: !!survey.prioritizeDiscount,
                    onboardingCompleted: !!pref.onboardingCompleted,
                    completedCount,
                    totalSteps: 5,
                    surveyScore: `${completedCount}/5`,
                    updatedAt: pref.updatedAt
                };
            });

            // 3. Cộng tác (Collaborative): Tính các cặp người dùng có tương đồng Cosine
            const uids = Array.from(matrix.keys());

            // Thu thập toàn bộ ID sản phẩm có trong ma trận tương tác để nạp thông tin hình ảnh, tên, giá
            const allPids = new Set();
            for (const vec of matrix.values()) {
                if (vec && typeof vec.keys === 'function') {
                    for (const pid of vec.keys()) {
                        allPids.add(Number(pid));
                    }
                }
            }

            const matrixProducts = allPids.size > 0
                ? await Product.findAll({
                    where: { id: Array.from(allPids) },
                    attributes: ['id', 'name', 'brand', 'price', 'image', 'category']
                })
                : [];
            const matrixProductMap = new Map();
            matrixProducts.forEach(p => matrixProductMap.set(Number(p.id), typeof p.toJSON === 'function' ? p.toJSON() : p));

            const getActionMeta = (weight) => {
                const w = Number(weight || 0);
                if (w >= 5) {
                    return { label: 'Đã mua hàng', badge: 'bg-success', icon: 'fa-cart-shopping', weight: w };
                }
                if (w >= 4) {
                    return { label: 'Đánh giá tốt', badge: 'bg-primary', icon: 'fa-star', weight: w };
                }
                if (w >= 2) {
                    return { label: 'Yêu thích / Xem kỹ', badge: 'bg-info text-dark', icon: 'fa-heart', weight: w };
                }
                return { label: 'Đã xem sản phẩm', badge: 'bg-secondary', icon: 'fa-eye', weight: w };
            };

            const similarPairs = [];
            for (let i = 0; i < uids.length; i++) {
                for (let j = i + 1; j < uids.length; j++) {
                    const u1Id = uids[i];
                    const u2Id = uids[j];
                    const vec1 = matrix.get(u1Id);
                    const vec2 = matrix.get(u2Id);
                    const sim = personalizationRepo.computeCosineSimilarity(vec1, vec2);
                    const u1 = userMap.get(Number(u1Id)) || { name: 'User #' + u1Id };
                    const u2 = userMap.get(Number(u2Id)) || { name: 'User #' + u2Id };

                    const sharedProducts = [];
                    const recommendationsForUser1 = [];
                    const recommendationsForUser2 = [];
                    const user1Products = [];
                    const user2Products = [];

                    let dotProduct = 0;
                    let norm1Sq = 0;
                    let norm2Sq = 0;

                    if (vec1) {
                        for (const [pId, w1] of vec1.entries()) {
                            norm1Sq += w1 * w1;
                            const prod = matrixProductMap.get(Number(pId));
                            if (prod) {
                                user1Products.push({
                                    id: prod.id,
                                    name: prod.name,
                                    brand: prod.brand,
                                    price: Number(prod.price || 0),
                                    image: prod.image,
                                    category: prod.category,
                                    weight: w1,
                                    action: getActionMeta(w1)
                                });
                            }
                            if (vec2 && vec2.has(pId)) {
                                const w2 = vec2.get(pId);
                                dotProduct += w1 * w2;
                                if (prod) {
                                    sharedProducts.push({
                                        id: prod.id,
                                        name: prod.name,
                                        brand: prod.brand,
                                        price: Number(prod.price || 0),
                                        image: prod.image,
                                        category: prod.category,
                                        weight1: w1,
                                        weight2: w2,
                                        action1: getActionMeta(w1),
                                        action2: getActionMeta(w2)
                                    });
                                }
                            } else if (prod) {
                                recommendationsForUser2.push({
                                    id: prod.id,
                                    name: prod.name,
                                    brand: prod.brand,
                                    price: Number(prod.price || 0),
                                    image: prod.image,
                                    category: prod.category,
                                    sourceAction: getActionMeta(w1)
                                });
                            }
                        }
                    }

                    if (vec2) {
                        for (const [pId, w2] of vec2.entries()) {
                            norm2Sq += w2 * w2;
                            const prod = matrixProductMap.get(Number(pId));
                            if (prod) {
                                user2Products.push({
                                    id: prod.id,
                                    name: prod.name,
                                    brand: prod.brand,
                                    price: Number(prod.price || 0),
                                    image: prod.image,
                                    category: prod.category,
                                    weight: w2,
                                    action: getActionMeta(w2)
                                });
                            }
                            if (prod && vec1 && !vec1.has(pId)) {
                                recommendationsForUser1.push({
                                    id: prod.id,
                                    name: prod.name,
                                    brand: prod.brand,
                                    price: Number(prod.price || 0),
                                    image: prod.image,
                                    category: prod.category,
                                    sourceAction: getActionMeta(w2)
                                });
                            }
                        }
                    }

                    const u1Stats = userOrderStats.get(Number(u1Id)) || { orderCount: 0, totalSpent: 0, purchasedPids: new Set() };
                    const u2Stats = userOrderStats.get(Number(u2Id)) || { orderCount: 0, totalSpent: 0, purchasedPids: new Set() };

                    const norm1 = Math.sqrt(norm1Sq);
                    const norm2 = Math.sqrt(norm2Sq);
                    const mathFormula = norm1 > 0 && norm2 > 0
                        ? `(${dotProduct}) / (${norm1.toFixed(3)} × ${norm2.toFixed(3)}) = ${sim.toFixed(3)}`
                        : '0 / 0 = 0.000';

                    similarPairs.push({
                        pairKey: `${u1Id}_${u2Id}`,
                        user1: {
                            id: u1Id,
                            name: u1.name,
                            email: u1.email || '',
                            orderCount: u1Stats.orderCount,
                            totalSpent: u1Stats.totalSpent,
                            purchasedCount: u1Stats.purchasedPids.size || user1Products.length,
                            products: user1Products
                        },
                        user2: {
                            id: u2Id,
                            name: u2.name,
                            email: u2.email || '',
                            orderCount: u2Stats.orderCount,
                            totalSpent: u2Stats.totalSpent,
                            purchasedCount: u2Stats.purchasedPids.size || user2Products.length,
                            products: user2Products
                        },
                        cosineSimilarity: Math.round(sim * 1000) / 1000,
                        similarityPct: Math.round(sim * 1000) / 10,
                        sharedItemsCount: sharedProducts.length,
                        sharedProducts,
                        recommendationsForUser1,
                        recommendationsForUser2,
                        mathDetails: {
                            dotProduct: Math.round(dotProduct * 100) / 100,
                            norm1: Math.round(norm1 * 1000) / 1000,
                            norm2: Math.round(norm2 * 1000) / 1000,
                            formula: mathFormula
                        },
                        strength: sim >= 0.8 ? 'Rất cao' : sim >= 0.5 ? 'Tương đồng' : sim > 0 ? 'Thấp' : 'Chưa có hành vi chung'
                    });
                }
            }

            similarPairs.sort((a, b) => b.cosineSimilarity - a.cosineSimilarity);

            const pairStats = {
                total: similarPairs.length,
                veryHigh: similarPairs.filter(p => Number(p.cosineSimilarity || 0) >= 0.8).length,
                moderate: similarPairs.filter(p => Number(p.cosineSimilarity || 0) >= 0.5 && Number(p.cosineSimilarity || 0) < 0.8).length,
                low: similarPairs.filter(p => Number(p.cosineSimilarity || 0) < 0.5).length
            };

            return sendSuccess(res, {
                summary: {
                    totalUsersInMatrix: uids.length,
                    totalSurveyProfiles: preferences.length,
                    popularProductsCount: popularProducts.length,
                    matrixInteractionPairs: similarPairs.length,
                    pairStats
                },
                popularityList,
                contentProfiles,
                similarPairs,
                usersList: users.map(u => ({ id: u.id, name: u.name, email: u.email }))
            });
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    /**
     * Chạy mô phỏng kiểm thử gợi ý đồng thời cả 3 bộ lọc + Hybrid cho 1 User cụ thể
     */
    async simulateRecommendations(req, res, next) {
        try {
            const userId = Number(req.query.userId) || 2;
            const limit = Number(req.query.limit) || 6;

            const [pop, content, collab, hybrid, pref, user] = await Promise.all([
                personalizationService.recommendByPopularity(limit),
                personalizationService.recommendByContent(userId, limit),
                personalizationService.recommendByCollaborative(userId, limit),
                personalizationService.getRecommendations(userId, 'hybrid', limit),
                personalizationService.getPreference(userId).catch(() => null),
                userRepository.findById(userId).catch(() => null)
            ]);

            return sendSuccess(res, {
                targetUser: {
                    id: userId,
                    name: user ? user.name : 'Khách vãng lai',
                    email: user ? user.email : '',
                    preference: pref
                },
                results: {
                    popularity: pop,
                    content: content,
                    collaborative: collab,
                    hybrid: hybrid
                }
            });
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getRevenue(req, res, next) {
        try {
            const period = req.query.period || 'month';
            const data = await adminService.getRevenueStats(period);
            return sendSuccess(res, data);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    /**
     * Thống kê 3 bảng xếp hạng sản phẩm cho Dashboard:
     * - bestSelling: tổng số lượng bán thực tế từ order_items (bỏ đơn đã hủy)
     * - mostClicked: số lần click mở trang chi tiết (lấy max giữa products.view_count và tổng user_browsing_history.view_count)
     * - mostViewed: tổng thời gian xem thực tế (user_browsing_history.dwell_seconds)
     */
    async getTopProducts(req, res, next) {
        try {
            const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
            const sequelize = Order.sequelize;
            const { QueryTypes } = require('sequelize');

            const [bestSelling, mostClicked, mostViewed] = await Promise.all([
                sequelize.query(`
                    SELECT oi.product_id AS productId,
                           COALESCE(p.name, MAX(oi.product_name)) AS name,
                           COALESCE(p.image, MAX(oi.product_image)) AS image,
                           SUM(oi.quantity) AS quantity,
                           COUNT(DISTINCT oi.order_id) AS orders,
                           SUM(COALESCE(oi.subtotal, oi.price * oi.quantity)) AS revenue
                    FROM order_items oi
                    JOIN orders o ON o.id = oi.order_id
                    LEFT JOIN products p ON p.id = oi.product_id
                    WHERE o.order_status <> :cancelled
                    GROUP BY oi.product_id, p.name, p.image, CASE WHEN oi.product_id IS NULL THEN oi.product_name END
                    ORDER BY quantity DESC, revenue DESC
                    LIMIT :limit`,
                    { replacements: { cancelled: 'cancelled', limit }, type: QueryTypes.SELECT }),
                sequelize.query(`
                    SELECT p.id AS productId, p.name, p.image,
                           GREATEST(COALESCE(p.view_count, 0), COALESCE(h.clicks, 0)) AS clicks,
                           COALESCE(h.users, 0) AS users
                    FROM products p
                    LEFT JOIN (
                        SELECT product_id, SUM(view_count) AS clicks, COUNT(DISTINCT user_id) AS users
                        FROM user_browsing_history GROUP BY product_id
                    ) h ON h.product_id = p.id
                    WHERE GREATEST(COALESCE(p.view_count, 0), COALESCE(h.clicks, 0)) > 0
                    ORDER BY clicks DESC, users DESC
                    LIMIT :limit`,
                    { replacements: { limit }, type: QueryTypes.SELECT }),
                sequelize.query(`
                    SELECT p.id AS productId, p.name, p.image,
                           SUM(h.dwell_seconds) AS dwellSeconds,
                           COUNT(DISTINCT h.user_id) AS users
                    FROM user_browsing_history h
                    JOIN products p ON p.id = h.product_id
                    GROUP BY p.id, p.name, p.image
                    HAVING SUM(h.dwell_seconds) > 0
                    ORDER BY dwellSeconds DESC, users DESC
                    LIMIT :limit`,
                    { replacements: { limit }, type: QueryTypes.SELECT })
            ]);

            const num = (v) => Number(v || 0);
            return sendSuccess(res, {
                bestSelling: bestSelling.map(r => ({ ...r, quantity: num(r.quantity), orders: num(r.orders), revenue: num(r.revenue) })),
                mostClicked: mostClicked.map(r => ({ ...r, clicks: num(r.clicks), users: num(r.users) })),
                mostViewed: mostViewed.map(r => ({ ...r, dwellSeconds: num(r.dwellSeconds), users: num(r.users) }))
            });
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async getNotifications(req, res, next) {
        try {
            const threshold = Number(req.query.threshold) || 5;
            const data = await adminService.getNotifications(threshold);
            return sendSuccess(res, data);
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    async markNotificationsRead(req, res, next) {
        try {
            const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
            const data = await adminService.markNotificationsRead(ids);
            return sendSuccess(res, data, 'Đã cập nhật trạng thái đã xem thông báo');
        } catch (error) {
            return sendError(res, error.message);
        }
    }

    streamNotifications(req, res) {
        notificationEventService.addAdminClient(res, req.user || {});
    }
}

module.exports = new AdminController();
