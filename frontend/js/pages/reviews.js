/**
 * Reviews Page Controller
 * Hiển thị và tiếp nhận đánh giá khách hàng trực tiếp qua ReviewService -> Node.js REST API
 */

let selectedRating = 0;

/**
 * Tải danh mục sản phẩm vào dropdown để người dùng chọn đánh giá
 */
async function loadProductSelectOptions() {
    const select = document.getElementById('reviewProduct');
    if (!select) return;

    try {
        const res = await ProductService.getAll({ limit: 50 });
        const products = (res && (res.data || res.products || res)) || [];

        select.innerHTML = '<option value="">-- Chọn sản phẩm --</option>' + 
            products.map(p => `<option value="${p.id || p._id}">${p.name}</option>`).join('');
    } catch (e) {
        console.warn('Lỗi tải danh sách sản phẩm:', e.message);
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
                            <small class="text-primary">${r.productName || 'Sản phẩm chính hãng'}</small>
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

    const stars = document.querySelectorAll('.star-rating-select i');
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

    const name = document.getElementById('reviewName')?.value?.trim();
    const email = document.getElementById('reviewEmail')?.value?.trim();
    const productId = document.getElementById('reviewProduct')?.value;
    const content = document.getElementById('reviewContent')?.value?.trim();
    const rating = selectedRating || parseInt(document.getElementById('ratingValue')?.value) || 5;

    if (!name || !email || !productId || !content) {
        alert('Vui lòng điền đầy đủ các thông tin bắt buộc!');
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
        setRating(0);
        loadReviews();
    } catch (err) {
        alert(err.message || 'Gửi đánh giá thất bại. Vui lòng thử lại!');
    }

    return false;
}

document.addEventListener('DOMContentLoaded', function() {
    loadProductSelectOptions();
    loadReviews();

    const filterSelect = document.getElementById('filterReviews');
    if (filterSelect) {
        filterSelect.addEventListener('change', function() {
            loadReviews(this.value);
        });
    }

    // Tự động điền thông tin nếu đã đăng nhập
    const user = AuthService.getCurrentUser();
    if (user) {
        const nameEl = document.getElementById('reviewName');
        const emailEl = document.getElementById('reviewEmail');
        if (nameEl && !nameEl.value) nameEl.value = user.name || '';
        if (emailEl && !emailEl.value) emailEl.value = user.email || '';
    }

    // Gắn sự kiện chọn sao
    document.querySelectorAll('.star-rating-select i').forEach((star, idx) => {
        star.style.cursor = 'pointer';
        star.addEventListener('click', () => setRating(idx + 1));
    });
});
