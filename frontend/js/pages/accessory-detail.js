/**
 * Accessory Detail Page Controller
 * Tải chi tiết phụ kiện từ Node.js REST API
 */

function getAccessoryIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

async function loadAccessoryDetail() {
    const accessoryId = getAccessoryIdFromURL();
    const container = document.getElementById('accessoryDetail');
    if (!container) return;

    if (!accessoryId) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="fas fa-exclamation-triangle fa-4x text-warning mb-3"></i>
                <h4>Không tìm thấy phụ kiện</h4>
                <a href="sanpham.html" class="btn btn-primary mt-2">Quay lại danh sách</a>
            </div>
        `;
        return;
    }

    try {
        const res = await ProductService.getAccessoryById(accessoryId);
        const accessory = (res && (res.data || res.accessory || res)) || null;

        if (!accessory || !accessory.name) {
            container.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="fas fa-exclamation-triangle fa-4x text-warning mb-3"></i>
                    <h4>Không tìm thấy phụ kiện</h4>
                    <p class="text-muted">Phụ kiện bạn tìm kiếm không tồn tại hoặc đã bị xóa.</p>
                    <a href="sanpham.html" class="btn btn-primary mt-2">Quay lại danh sách</a>
                </div>
            `;
            return;
        }

        const breadcrumb = document.getElementById('breadcrumbName');
        if (breadcrumb) breadcrumb.textContent = accessory.name;
        document.title = `${accessory.name} - Thế Giới Di Động`;

        const typeLabels = {
            'case': 'Ốp lưng',
            'cable': 'Cáp sạc',
            'charger': 'Củ sạc',
            'earphone': 'Tai nghe',
            'screen-protector': 'Miếng dán màn hình',
            'powerbank': 'Pin dự phòng',
            'other': 'Khác'
        };

        const accPrice = Number(accessory.price || 0);
        const accOldPrice = Number(accessory.oldPrice || 0);
        const hasPromo = accOldPrice > accPrice && accPrice > 0;
        const discountPct = hasPromo
            ? (Number(accessory.discount) > 0 ? Number(accessory.discount) : Math.round(((accOldPrice - accPrice) / accOldPrice) * 100))
            : 0;

        container.innerHTML = `
            <div class="col-md-5">
                <div class="card shadow-sm border-0 position-relative">
                    ${hasPromo && discountPct > 0 ? `<span class="badge bg-danger position-absolute top-0 start-0 m-3 fs-6">-${discountPct}%</span>` : ''}
                    <img src="${accessory.image}" class="card-img-top p-4 img-fluid" alt="${accessory.name}" style="max-height: 400px; object-fit: contain;">
                </div>
            </div>
            <div class="col-md-7">
                <div class="accessory-info ps-md-4">
                    <h2 class="fw-bold mb-3">${accessory.name}</h2>
                    <div class="mb-3">
                        ${renderStars(accessory.rating || 5)}
                        <span class="text-muted ms-2">(Đánh giá tích cực)</span>
                    </div>
                    <div class="mb-4">
                        <span class="fs-2 text-danger fw-bold">${formatPrice(accPrice)}</span>
                        ${hasPromo ? `<span class="fs-5 text-muted text-decoration-line-through ms-2">${formatPrice(accOldPrice)}</span><span class="badge bg-danger ms-2 align-middle">Giảm ${discountPct}%</span>` : ''}
                    </div>
                    <div class="mb-4">
                        <span class="badge bg-secondary p-2 me-2">${typeLabels[accessory.type] || 'Phụ kiện'}</span>
                        ${(accessory.stock !== undefined && Number(accessory.stock) <= 0) || accessory.isActive === false
                            ? '<span class="badge bg-danger p-2"><i class="fas fa-ban me-1"></i>Hết hàng</span>'
                            : `<span class="badge bg-success p-2">Còn hàng (${accessory.stock !== undefined ? accessory.stock : 30})</span>`}
                    </div>
                    <p class="lead text-muted mb-4">${accessory.description || 'Sản phẩm chính hãng với chất lượng gia công tinh xảo, độ bền cao.'}</p>
                    <div class="d-flex gap-3 mb-4">
                        <input type="number" id="accessoryQty" class="form-control text-center" value="1" min="1" style="max-width: 80px;" ${((accessory.stock !== undefined && Number(accessory.stock) <= 0) || accessory.isActive === false) ? 'disabled' : ''}>
                        ${((accessory.stock !== undefined && Number(accessory.stock) <= 0) || accessory.isActive === false)
                            ? `<button class="btn btn-secondary btn-lg flex-grow-1" disabled>
                                   <i class="fas fa-ban me-2"></i>Tạm hết hàng
                               </button>`
                            : `<button class="btn btn-primary btn-lg flex-grow-1" onclick="addCurrentAccessoryToCart('${accessory.id || accessory._id}')">
                                   <i class="fas fa-cart-plus me-2"></i>Thêm vào giỏ hàng
                               </button>`}
                    </div>
                </div>
            </div>
        `;
    } catch (err) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="fas fa-exclamation-circle fa-4x text-danger mb-3"></i>
                <h4>Lỗi kết nối máy chủ</h4>
                <p class="text-muted">Không thể tải thông tin phụ kiện. Vui lòng thử lại sau.</p>
            </div>
        `;
    }
}

async function addCurrentAccessoryToCart(id) {
    const qtyInput = document.getElementById('accessoryQty');
    const qty = qtyInput ? parseInt(qtyInput.value) || 1 : 1;
    await addAccessoryToCart(id, qty);
}

document.addEventListener('DOMContentLoaded', loadAccessoryDetail);
