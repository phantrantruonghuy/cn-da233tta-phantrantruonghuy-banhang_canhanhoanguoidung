/**
 * Reviews Page Controller
 * Hiển thị và tiếp nhận đánh giá khách hàng trực tiếp qua ReviewService -> Node.js REST API
 */

let selectedRating = 0;
let emailLookupTimer = null;

/**
 * Tải danh sách sản phẩm ĐÃ MUA HOÀN THÀNH (status = 'completed') vào dropdown để người dùng chọn đánh giá
 */
async function loadProductSelectOptions(customEmail = '') {
    const select = document.getElementById('reviewProduct');
    if (!select) return;

    const currentUser = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;
    const emailInput = document.getElementById('reviewEmail')?.value?.trim() || '';
    const email = (customEmail || emailInput || currentUser?.email || '').trim();
    const isAuth = typeof AuthService !== 'undefined' && AuthService.isAuthenticated();
    const helperEl = select.parentElement ? select.parentElement.querySelector('small') : null;

    if (!isAuth && !email) {
        select.innerHTML = '<option value="">-- Nhập email để xem sản phẩm đã mua hoàn thành --</option>';
        if (helperEl) {
            helperEl.className = 'text-muted';
            helperEl.textContent = 'Nhập email đã đặt hàng hoàn thành để hiển thị sản phẩm';
        }
        return;
    }

    try {
        select.innerHTML = '<option value="">-- Đang kiểm tra đơn hàng đã hoàn thành... --</option>';
        const res = await ReviewService.getPurchasedProducts(email ? { email } : {});
        const products = (res && (res.data || res.products || (Array.isArray(res) ? res : []))) || [];

        if (!Array.isArray(products) || products.length === 0) {
            select.innerHTML = '<option value="">-- Chưa có sản phẩm nào đã mua hoàn thành --</option>';
            if (helperEl) {
                helperEl.className = 'text-danger small d-block mt-1';
                helperEl.textContent = 'Chỉ hiển thị sản phẩm khi đơn hàng của bạn đã ở trạng thái Hoàn thành.';
            }
            return;
        }

        select.innerHTML = '<option value="">-- Chọn sản phẩm đã mua --</option>' +
            products.map(p => {
                const orderTag = p.orderCode ? ` (Đơn #${p.orderCode} - Đã hoàn thành)` : ' (Đã mua hoàn thành)';
                return `<option value="${p.id || p._id}">${p.name}${orderTag}</option>`;
            }).join('');

        if (helperEl) {
            helperEl.className = 'text-success small d-block mt-1 fw-semibold';
            helperEl.textContent = `✓ Bạn có ${products.length} sản phẩm đã mua hoàn thành có thể đánh giá.`;
        }
    } catch (e) {
        console.warn('Lỗi tải danh sách sản phẩm đã mua:', e.message);
        select.innerHTML = '<option value="">-- Chưa có sản phẩm nào đã mua hoàn thành --</option>';
    }
}

/**
 * Tải và hiển thị danh sách đánh giá từ Backend
 */
async function loadReviews(ratingFilter = 'all') {
    const listEl = document.getElementById('reviewsList');
    if (!listEl) return;

    try {
        listEl.innerHTML = '<div class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
        
        const params = {};
        if (ratingFilter !== 'all') {
            params.rating = ratingFilter;
        }

        const res = await ReviewService.getAll(params);
        let reviews = (res && (res.data || res.reviews || (Array.isArray(res) ? res : []))) || [];

        if (ratingFilter !== 'all') {
            reviews = reviews.filter(r => Number(r.rating) === Number(ratingFilter));
        }

        if (reviews.length === 0) {
            listEl.innerHTML = '<div class="text-center text-muted py-5"><i class="far fa-comment-dots fa-3x mb-3"></i><p>Chưa có đánh giá nào phù hợp.</p></div>';
            return;
        }

        listEl.innerHTML = reviews.map(r => `
            <div class="card mb-3 shadow-sm border-0">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <div>
                            <h6 class="fw-bold mb-0">${r.name || 'Khách hàng'}</h6>
                            <small class="text-primary">${r.product?.name || r.productName || 'Sản phẩm chính hãng'}</small>
                        </div>
                        <small class="text-muted">${r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : 'Gần đây'}</small>
                    </div>
                    <div class="mb-2">${renderStars(r.rating || 5)}</div>
                    <p class="card-text mb-0">${r.comment || r.content || ''}</p>
                </div>
            </div>
        `).join('');
    } catch (err) {
        listEl.innerHTML = '<div class="text-center text-muted py-4">Không thể kết nối máy chủ để tải đánh giá.</div>';
    }
}

/**
 * Xử lý click chọn số sao trên form
 */
function setRating(rating) {
    selectedRating = rating;
    const ratingInput = document.getElementById('ratingValue');
    if (ratingInput) ratingInput.value = rating;

    const stars = document.querySelectorAll('.star-rating-select i, .rating-input i, .rating-star');
    stars.forEach((star, idx) => {
        if (idx < rating) {
            star.classList.remove('far');
            star.classList.add('fas', 'text-warning');
        } else {
            star.classList.remove('fas', 'text-warning');
            star.classList.add('far');
        }
    });
}

/**
 * Gửi đánh giá mới
 */
async function submitReview(e) {
    if (e) e.preventDefault();

    const isAuth = typeof AuthService !== 'undefined' && AuthService.isAuthenticated();
    if (!isAuth) {
        alert('Vui lòng đăng nhập để gửi đánh giá sản phẩm!');
        sessionStorage.setItem('returnUrl', window.location.href);
        window.location.href = 'login.html';
        return false;
    }

    const name = document.getElementById('reviewName')?.value?.trim();
    const email = document.getElementById('reviewEmail')?.value?.trim();
    const productId = document.getElementById('reviewProduct')?.value;
    const content = document.getElementById('reviewContent')?.value?.trim();
    const rating = selectedRating || parseInt(document.getElementById('ratingValue')?.value) || 0;

    if (!productId) {
        alert('Bạn chỉ có thể đánh giá khi đã chọn sản phẩm từ đơn hàng Đã hoàn thành!');
        return false;
    }

    if (!name || !email || !content) {
        alert('Vui lòng điền đầy đủ các thông tin bắt buộc!');
        return false;
    }

    if (!rating || rating < 1) {
        alert('Vui lòng chọn số sao đánh giá (từ 1 đến 5 sao)!');
        return false;
    }

    try {
        await ReviewService.create({
            productId,
            name,
            email,
            rating,
            comment: content
        });

        alert('Cảm ơn bạn đã gửi đánh giá! Đánh giá sẽ được hiển thị sau khi qua kiểm duyệt.');
        document.getElementById('reviewForm').reset();

        const user = AuthService.getCurrentUser();
        if (user) {
            const nameEl = document.getElementById('reviewName');
            const emailEl = document.getElementById('reviewEmail');
            if (nameEl) nameEl.value = user.name || '';
            if (emailEl) emailEl.value = user.email || '';
        }

        setRating(0);
        loadProductSelectOptions();
        loadReviews();
    } catch (err) {
        alert(err.message || 'Gửi đánh giá thất bại. Vui lòng thử lại!');
    }

    return false;
}

document.addEventListener('DOMContentLoaded', function() {
    const isAuth = typeof AuthService !== 'undefined' && AuthService.isAuthenticated();
    const user = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;
    const lockedBox = document.getElementById('reviewAuthLockedBox');
    const formWrapper = document.getElementById('reviewFormWrapper');
    const nameEl = document.getElementById('reviewName');
    const emailEl = document.getElementById('reviewEmail');

    if (!isAuth || !user) {
        // 1. Khi CHƯA đăng nhập: Khóa hoàn toàn phần gửi đánh giá (chỉ xem đánh giá bên phải)
        if (lockedBox) lockedBox.classList.remove('d-none');
        if (formWrapper) formWrapper.classList.add('d-none');
    } else {
        // 2. Khi ĐÃ đăng nhập: Mở khóa form đánh giá và điền thông tin tài khoản
        if (lockedBox) lockedBox.classList.add('d-none');
        if (formWrapper) formWrapper.classList.remove('d-none');

        if (nameEl) {
            nameEl.value = user.name || '';
            nameEl.readOnly = true;
        }
        if (emailEl) {
            emailEl.value = user.email || '';
            emailEl.readOnly = true;
        }

        // Tải danh sách sản phẩm đã mua hoàn thành của tài khoản
        loadProductSelectOptions(user.email || '');
    }

    // 3. Luôn luôn tải danh sách đánh giá bên phải để ai cũng đọc được
    loadReviews();

    // 4. Lắng nghe thay đổi bộ lọc đánh giá (Tất cả, 5 sao, 4 sao...)
    const filterSelect = document.getElementById('filterReviews');
    if (filterSelect) {
        filterSelect.addEventListener('change', function() {
            loadReviews(this.value);
        });
    }

    // 5. Gắn sự kiện chọn sao (hỗ trợ cả .rating-input .rating-star và .star-rating-select i)
    document.querySelectorAll('.star-rating-select i, .rating-input i, .rating-star').forEach((star, idx) => {
        star.style.cursor = 'pointer';
        star.addEventListener('click', () => {
            const r = Number(star.getAttribute('data-rating')) || (idx + 1);
            setRating(r);
        });
    });
});
