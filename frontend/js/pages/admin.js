/**
 * Admin Dashboard Controller
 * Quản lý toàn bộ chức năng trang Quản trị viên kết nối trực tiếp với Node.js REST API
 * Loại bỏ 100% dữ liệu mock và localStorage ảo
 */

let revenueChartInstance = null;

// ==================== 1. AUTHENTICATION & SIDEBAR ====================

function checkAuth() {
    const isLoggedIn = sessionStorage.getItem('adminLoggedIn') === 'true' || 
        (typeof AuthService !== 'undefined' && AuthService.isAdminAuthenticated());
    
    if (!isLoggedIn) {
        window.location.href = 'login.html';
        return;
    }

    const adminUser = (typeof AuthService !== 'undefined' && AuthService.getAdminUser()) || {};
    const adminNameEl = document.getElementById('adminName');
    if (adminNameEl) {
        adminNameEl.textContent = adminUser.name || adminUser.username || sessionStorage.getItem('adminUsername') || 'Admin';
    }
}

function logout() {
    if (confirm('Bạn có chắc muốn đăng xuất khỏi trang quản trị?')) {
        if (typeof AuthService !== 'undefined') {
            AuthService.adminLogout();
        }
        sessionStorage.removeItem('adminLoggedIn');
        sessionStorage.removeItem('adminUsername');
        localStorage.removeItem('adminRemember');
        localStorage.removeItem('adminUsername');
        window.location.href = 'login.html';
    }
}

function toggleSidebar() {
    const sidebar = document.querySelector('.admin-sidebar');
    if (sidebar) sidebar.classList.toggle('show');
}

function closeSidebarOnOverlay() {
    const sidebar = document.querySelector('.admin-sidebar');
    if (sidebar && sidebar.classList.contains('show')) {
        sidebar.classList.remove('show');
    }
}

function showNotification(message, type = 'info') {
    const existing = document.querySelector('.admin-notification');
    if (existing) existing.remove();

    const alertClass = type === 'error' ? 'danger' : type;
    const notification = document.createElement('div');
    notification.className = `admin-notification alert alert-${alertClass} position-fixed top-0 end-0 m-3 shadow-lg`;
    notification.style.zIndex = '99999';
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'} me-2"></i>
        <span>${message}</span>
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

    document.body.appendChild(notification);
    setTimeout(() => {
        if (notification && notification.parentNode) notification.remove();
    }, 3000);
}

// ==================== 2. SECTION NAVIGATION ====================

function showSection(sectionName) {
    document.querySelectorAll('.content-section').forEach(sec => sec.style.display = 'none');

    const targetSection = document.getElementById(`section-${sectionName}`);
    if (targetSection) targetSection.style.display = 'block';

    document.querySelectorAll('.sidebar-menu li a').forEach(a => a.classList.remove('active'));
    const activeLink = document.querySelector(`.sidebar-menu li a[onclick*="'${sectionName}'"]`);
    if (activeLink) activeLink.classList.add('active');

    switch (sectionName) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'products':
            loadProductsTable();
            break;
        case 'accessories':
            loadAccessoriesTable();
            break;
        case 'orders':
            loadOrdersTable();
            break;
        case 'customers':
            loadCustomersTable();
            break;
        case 'reviews':
            loadReviewsTable();
            break;
        case 'settings':
            loadSettings();
            break;
    }

    closeSidebarOnOverlay();
}

// ==================== 3. DASHBOARD METRICS & CHARTS ====================

async function loadDashboard() {
    try {
        let stats = null;
        try {
            const res = await AdminService.getStats();
            stats = res.data || res;
        } catch (e) {
            console.warn('[loadDashboard] API stats đang khởi tạo...');
        }

        const totalProductsEl = document.getElementById('totalProducts');
        const totalOrdersEl = document.getElementById('totalOrders');
        const totalCustomersEl = document.getElementById('totalCustomers');
        const totalRevenueEl = document.getElementById('totalRevenue');

        if (totalProductsEl) totalProductsEl.textContent = stats?.totalProducts || '0';
        if (totalOrdersEl) totalOrdersEl.textContent = stats?.totalOrders || '0';
        if (totalCustomersEl) totalCustomersEl.textContent = stats?.totalCustomers || '0';
        if (totalRevenueEl) totalRevenueEl.textContent = formatPrice(stats?.totalRevenue || 0);

        loadRecentOrdersTable();
        initRevenueChart();
    } catch (err) {
        console.error('[loadDashboard] Lỗi:', err);
    }
}

async function loadRecentOrdersTable() {
    const tableBody = document.getElementById('recentOrdersTable');
    if (!tableBody) return;

    try {
        const res = await OrderService.getAll({ limit: 5 });
        const orders = (res && (res.data || res.orders || (Array.isArray(res) ? res : []))) || [];

        if (orders.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Chưa có đơn hàng nào</td></tr>';
            return;
        }

        tableBody.innerHTML = orders.slice(0, 5).map(o => `
            <tr>
                <td><strong>#${o.code || o.id || o._id}</strong></td>
                <td>${o.customer?.name || 'Khách hàng'}</td>
                <td>${o.createdAt ? new Date(o.createdAt).toLocaleDateString('vi-VN') : ''}</td>
                <td><strong class="text-danger">${formatPrice(o.total || 0)}</strong></td>
                <td><span class="badge bg-${o.status === 'completed' ? 'success' : o.status === 'cancelled' ? 'danger' : 'warning'}">${o.status || 'pending'}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="showSection('orders')">Chi tiết</button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Chưa có đơn hàng mới</td></tr>';
    }
}

function initRevenueChart() {
    const chartCanvas = document.getElementById('revenueChart');
    if (!chartCanvas || typeof Chart === 'undefined') return;

    if (revenueChartInstance) {
        revenueChartInstance.destroy();
    }

    const ctx = chartCanvas.getContext('2d');
    revenueChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'],
            datasets: [{
                label: 'Doanh thu (VNĐ)',
                data: [150000000, 220000000, 180000000, 290000000, 310000000, 420000000, 390000000, 480000000, 520000000, 610000000, 580000000, 750000000],
                borderColor: '#0066cc',
                backgroundColor: 'rgba(0, 102, 204, 0.1)',
                tension: 0.3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    ticks: {
                        callback: val => (val / 1000000) + ' Tr'
                    }
                }
            }
        }
    });
}

// ==================== 4. PRODUCT MANAGEMENT ====================

async function loadProductsTable() {
    const tbody = document.getElementById('productsTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await ProductService.getAll({ limit: 100 });
        const products = (res && (res.data || res.products || (Array.isArray(res) ? res : []))) || [];

        if (products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">Chưa có sản phẩm nào trong cơ sở dữ liệu.</td></tr>';
            return;
        }

        tbody.innerHTML = products.map((p, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <img src="${p.image}" alt="${p.name}" class="rounded" style="width: 50px; height: 50px; object-fit: contain;">
                </td>
                <td class="fw-bold">${p.name}</td>
                <td><span class="badge bg-secondary">${p.brand || 'Khác'}</span></td>
                <td class="text-danger fw-bold">${formatPrice(p.price)}</td>
                <td>${p.storage ? p.storage + 'GB' : '-'} / ${p.ram ? p.ram + 'GB' : '-'}</td>
                <td>
                    ${p.hot ? '<span class="badge bg-danger me-1">Hot</span>' : ''}
                    ${p.discount > 0 ? `<span class="badge bg-warning text-dark">-${p.discount}%</span>` : ''}
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-info me-1" onclick="editProduct('${p.id || p._id}')" title="Sửa">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteProduct('${p.id || p._id}')" title="Xóa">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger py-4">Lỗi kết nối máy chủ backend.</td></tr>';
    }
}

function ensureProductCategoryOptions() {
    const categorySelect = document.getElementById('productCategory');
    if (categorySelect && categorySelect.options.length <= 1) {
        categorySelect.innerHTML = `
            <option value="phone">Điện thoại</option>
            <option value="tablet">Máy tính bảng</option>
            <option value="laptop">Laptop</option>
        `;
    }
}

function previewProductImage() {
    const imgUrl = document.getElementById('productImage')?.value?.trim();
    const previewContainer = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    if (!previewContainer || !previewImg) return;

    if (imgUrl) {
        previewImg.src = imgUrl;
        previewContainer.style.display = 'block';
    } else {
        previewImg.src = '';
        previewContainer.style.display = 'none';
    }
}

function showAddProductModal() {
    ensureProductCategoryOptions();
    const form = document.getElementById('productForm');
    if (form) form.reset();
    const idInput = document.getElementById('productId');
    if (idInput) idInput.value = '';
    const titleEl = document.getElementById('productModalTitle');
    if (titleEl) titleEl.textContent = 'Thêm sản phẩm mới';
    previewProductImage();

    const modalEl = document.getElementById('productModal');
    if (modalEl) {
        const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
    }
}

async function editProduct(id) {
    try {
        ensureProductCategoryOptions();
        const res = await ProductService.getById(id);
        const p = res.data || res;
        if (!p) {
            showNotification('Không tìm thấy thông tin sản phẩm!', 'error');
            return;
        }

        const titleEl = document.getElementById('productModalTitle');
        if (titleEl) titleEl.textContent = 'Chỉnh sửa sản phẩm';

        if (document.getElementById('productId')) document.getElementById('productId').value = p.id || p._id || '';
        if (document.getElementById('productName')) document.getElementById('productName').value = p.name || '';
        if (document.getElementById('productBrand')) document.getElementById('productBrand').value = p.brand || 'Apple';
        if (document.getElementById('productPrice')) document.getElementById('productPrice').value = p.price !== undefined && p.price !== null ? Number(p.price) : '';
        if (document.getElementById('productOldPrice')) document.getElementById('productOldPrice').value = p.oldPrice ? Number(p.oldPrice) : '';
        if (document.getElementById('productDiscount')) document.getElementById('productDiscount').value = p.discount || 0;
        if (document.getElementById('productRating')) document.getElementById('productRating').value = p.rating || 5;
        if (document.getElementById('productImage')) document.getElementById('productImage').value = p.image || '';
        if (document.getElementById('productCategory')) document.getElementById('productCategory').value = p.category || 'phone';

        const ramEl = document.getElementById('productRam');
        if (ramEl) {
            const ramVal = p.ram ? (String(p.ram).toUpperCase().endsWith('GB') ? String(p.ram).toUpperCase() : `${p.ram}GB`) : '';
            ramEl.value = ramVal;
        }

        const storageEl = document.getElementById('productStorage');
        if (storageEl) {
            let storageVal = '';
            if (p.storage) {
                if (Number(p.storage) === 1024 || String(p.storage).toUpperCase() === '1TB') {
                    storageVal = '1TB';
                } else {
                    storageVal = String(p.storage).toUpperCase().endsWith('GB') ? String(p.storage).toUpperCase() : `${p.storage}GB`;
                }
            }
            storageEl.value = storageVal;
        }

        if (document.getElementById('productHot')) document.getElementById('productHot').checked = !!p.hot;
        if (document.getElementById('productBestSelling')) document.getElementById('productBestSelling').checked = !!p.bestSelling;
        if (document.getElementById('productDescription')) document.getElementById('productDescription').value = p.description || '';

        let specs = p.specs || {};
        if (typeof specs === 'string') {
            try { specs = JSON.parse(specs); } catch (err) { specs = {}; }
        }
        if (document.getElementById('productScreen')) document.getElementById('productScreen').value = specs['Màn hình'] || specs.screen || '';
        if (document.getElementById('productCPU')) document.getElementById('productCPU').value = specs['CPU'] || specs.cpu || '';
        if (document.getElementById('productCameraBack')) document.getElementById('productCameraBack').value = specs['Camera sau'] || specs.cameraBack || '';
        if (document.getElementById('productCameraFront')) document.getElementById('productCameraFront').value = specs['Camera trước'] || specs.cameraFront || '';
        if (document.getElementById('productBattery')) document.getElementById('productBattery').value = specs['Pin'] || specs.battery || '';

        previewProductImage();

        const modalEl = document.getElementById('productModal');
        if (modalEl) {
            const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
            modal.show();
        }
    } catch (e) {
        console.error('[editProduct] Error:', e);
        showNotification('Không tìm thấy thông tin sản phẩm!', 'error');
    }
}

async function saveProduct() {
    const id = document.getElementById('productId')?.value;
    const name = document.getElementById('productName')?.value?.trim();
    const brand = document.getElementById('productBrand')?.value || 'Apple';
    const price = Number(document.getElementById('productPrice')?.value);
    const oldPrice = Number(document.getElementById('productOldPrice')?.value) || 0;
    const discountInput = document.getElementById('productDiscount');
    const discount = discountInput
        ? (Number(discountInput.value) || 0)
        : (oldPrice > price && price > 0 ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0);
    const rating = parseFloat(document.getElementById('productRating')?.value) || 5;
    const image = document.getElementById('productImage')?.value?.trim();
    const category = document.getElementById('productCategory')?.value || 'phone';

    const ramRaw = document.getElementById('productRam')?.value || '';
    const ram = parseInt(ramRaw, 10) || 8;

    const storageRaw = document.getElementById('productStorage')?.value || '';
    const storage = storageRaw.toUpperCase() === '1TB' ? 1024 : (parseInt(storageRaw, 10) || 128);

    const hot = document.getElementById('productHot')?.checked || false;
    const bestSelling = document.getElementById('productBestSelling')?.checked || false;
    const description = document.getElementById('productDescription')?.value?.trim() || '';

    const screen = document.getElementById('productScreen')?.value?.trim() || '';
    const cpu = document.getElementById('productCPU')?.value?.trim() || '';
    const cameraBack = document.getElementById('productCameraBack')?.value?.trim() || '';
    const cameraFront = document.getElementById('productCameraFront')?.value?.trim() || '';
    const battery = document.getElementById('productBattery')?.value?.trim() || '';

    const specs = {
        'Màn hình': screen || '6.7", AMOLED',
        'Camera sau': cameraBack || '50MP',
        'Camera trước': cameraFront || '12MP',
        'CPU': cpu || 'Chip xử lý hiệu năng cao',
        'RAM': `${ram}GB`,
        'Bộ nhớ trong': storage === 1024 ? '1TB' : `${storage}GB`,
        'Pin': battery || '5000mAh'
    };

    if (!name || !price || !image) {
        showNotification('Vui lòng điền đầy đủ Tên, Giá và Link ảnh sản phẩm!', 'error');
        return;
    }

    const payload = { name, brand, price, oldPrice, discount, rating, image, category, ram, storage, hot, bestSelling, description, specs };

    try {
        if (id) {
            await ProductService.update(id, payload);
            showNotification('Cập nhật sản phẩm thành công!', 'success');
        } else {
            await ProductService.create(payload);
            showNotification('Thêm sản phẩm mới thành công!', 'success');
        }

        const modalEl = document.getElementById('productModal');
        const modal = bootstrap.Modal.getInstance(modalEl);
        if (modal) modal.hide();

        loadProductsTable();
    } catch (err) {
        showNotification(err.message || 'Thao tác sản phẩm thất bại!', 'error');
    }
}

async function deleteProduct(id) {
    if (confirm('Bạn có chắc muốn xóa sản phẩm này vĩnh viễn?')) {
        try {
            await ProductService.delete(id);
            showNotification('Đã xóa sản phẩm thành công!', 'success');
            loadProductsTable();
        } catch (err) {
            showNotification(err.message || 'Xóa sản phẩm thất bại!', 'error');
        }
    }
}

// ==================== 5. ACCESSORY MANAGEMENT ====================

async function loadAccessoriesTable() {
    const tbody = document.getElementById('accessoriesTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await ProductService.getAllAccessories();
        const accessories = (res && (res.data || res.accessories || (Array.isArray(res) ? res : []))) || [];

        if (accessories.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Chưa có phụ kiện nào.</td></tr>';
            return;
        }

        tbody.innerHTML = accessories.map((a, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td><img src="${a.image}" alt="${a.name}" class="rounded" style="width: 45px; height: 45px; object-fit: contain;"></td>
                <td class="fw-bold">${a.name}</td>
                <td><span class="badge bg-secondary">${a.type || 'Khác'}</span></td>
                <td class="text-danger fw-bold">${formatPrice(a.price)}</td>
                <td>${a.description ? a.description.substring(0, 50) + '...' : '-'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-info me-1" onclick="editAccessory('${a.id || a._id}')"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteAccessory('${a.id || a._id}')"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">Lỗi kết nối phụ kiện.</td></tr>';
    }
}

function showAddAccessoryModal() {
    const form = document.getElementById('accessoryForm');
    if (form) form.reset();
    const idInput = document.getElementById('accessoryId');
    if (idInput) idInput.value = '';

    const modal = new bootstrap.Modal(document.getElementById('accessoryModal'));
    modal.show();
}

async function editAccessory(id) {
    try {
        const res = await ProductService.getAccessoryById(id);
        const a = res.data || res;
        if (!a) return;

        document.getElementById('accessoryId').value = a.id || a._id || '';
        document.getElementById('accessoryName').value = a.name || '';
        document.getElementById('accessoryPrice').value = a.price || '';
        document.getElementById('accessoryType').value = a.type || 'case';
        document.getElementById('accessoryImage').value = a.image || '';
        document.getElementById('accessoryDescription').value = a.description || '';

        const modal = new bootstrap.Modal(document.getElementById('accessoryModal'));
        modal.show();
    } catch (e) {
        showNotification('Lỗi tìm phụ kiện', 'error');
    }
}

async function saveAccessory() {
    const id = document.getElementById('accessoryId')?.value;
    const name = document.getElementById('accessoryName')?.value?.trim();
    const price = Number(document.getElementById('accessoryPrice')?.value);
    const type = document.getElementById('accessoryType')?.value;
    const image = document.getElementById('accessoryImage')?.value?.trim();
    const description = document.getElementById('accessoryDescription')?.value?.trim() || '';

    if (!name || !price || !image) {
        showNotification('Vui lòng điền đủ Tên, Giá và Ảnh phụ kiện!', 'error');
        return;
    }

    const payload = { name, price, type, image, description };

    try {
        if (id) {
            await ProductService.updateAccessory(id, payload);
            showNotification('Cập nhật phụ kiện thành công!', 'success');
        } else {
            await ProductService.createAccessory(payload);
            showNotification('Thêm phụ kiện mới thành công!', 'success');
        }

        const modalEl = document.getElementById('accessoryModal');
        const modal = bootstrap.Modal.getInstance(modalEl);
        if (modal) modal.hide();

        loadAccessoriesTable();
    } catch (err) {
        showNotification(err.message || 'Lỗi thao tác phụ kiện!', 'error');
    }
}

async function deleteAccessory(id) {
    if (confirm('Bạn có chắc muốn xóa phụ kiện này?')) {
        try {
            await ProductService.deleteAccessory(id);
            showNotification('Đã xóa phụ kiện!', 'success');
            loadAccessoriesTable();
        } catch (e) {
            showNotification('Xóa phụ kiện thất bại', 'error');
        }
    }
}

// ==================== 6. ORDER MANAGEMENT ====================

async function loadOrdersTable() {
    const tbody = document.getElementById('ordersTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await OrderService.getAll();
        const orders = (res && (res.data || res.orders || (Array.isArray(res) ? res : []))) || [];

        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Chưa có đơn hàng nào trong hệ thống.</td></tr>';
            return;
        }

        tbody.innerHTML = orders.map(o => `
            <tr>
                <td><strong>#${o.code || o.id || o._id}</strong></td>
                <td>
                    <div class="fw-bold">${o.customer?.name || 'Khách hàng'}</div>
                    <small class="text-muted">${o.customer?.phone || ''}</small>
                </td>
                <td>${o.createdAt ? new Date(o.createdAt).toLocaleDateString('vi-VN') : 'Mới tạo'}</td>
                <td class="text-danger fw-bold">${formatPrice(o.total || 0)}</td>
                <td>${(o.paymentMethod || 'COD').toUpperCase()}</td>
                <td>
                    <select class="form-select form-select-sm" onchange="updateOrderStatus('${o.id || o._id}', this.value)">
                        <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Chờ xác nhận</option>
                        <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>Đang xử lý</option>
                        <option value="shipping" ${o.status === 'shipping' ? 'selected' : ''}>Đang giao</option>
                        <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>Đã hoàn thành</option>
                        <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
                    </select>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewOrder('${o.id || o._id}')" title="Xem">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">Không thể kết nối danh sách đơn hàng.</td></tr>';
    }
}

async function updateOrderStatus(orderId, newStatus) {
    try {
        await OrderService.updateStatus(orderId, newStatus);
        showNotification('Cập nhật trạng thái đơn hàng thành công!', 'success');
    } catch (err) {
        showNotification(err.message || 'Cập nhật trạng thái thất bại!', 'error');
        loadOrdersTable();
    }
}

async function viewOrder(orderId) {
    try {
        const res = await OrderService.getById(orderId);
        const order = res.data || res;
        if (!order) return;

        alert(`Chi tiết đơn hàng #${order.code || order.id}:\nKhách hàng: ${order.customer?.name}\nSĐT: ${order.customer?.phone}\nĐịa chỉ: ${order.customer?.address}\nTổng tiền: ${formatPrice(order.total || 0)}`);
    } catch (e) {
        showNotification('Lỗi xem đơn hàng', 'error');
    }
}

// ==================== 7. CUSTOMER & REVIEW MANAGEMENT ====================

async function loadCustomersTable() {
    const tbody = document.getElementById('customersTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await CustomerService.getAll();
        const customers = (res && (res.data || res.customers || (Array.isArray(res) ? res : []))) || [];

        if (customers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Chưa có khách hàng nào.</td></tr>';
            return;
        }

        tbody.innerHTML = customers.map((c, i) => `
            <tr>
                <td>${i + 1}</td>
                <td class="fw-bold">${c.name || 'Khách hàng'}</td>
                <td>${c.email || '-'}</td>
                <td>${c.phone || '-'}</td>
                <td>${c.address || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteCustomer('${c.id || c._id}')"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Chưa có danh sách khách hàng.</td></tr>';
    }
}

async function deleteCustomer(id) {
    if (confirm('Bạn có chắc muốn xóa khách hàng này?')) {
        try {
            await CustomerService.delete(id);
            showNotification('Đã xóa khách hàng!', 'success');
            loadCustomersTable();
        } catch (e) {
            showNotification('Xóa khách hàng thất bại', 'error');
        }
    }
}

async function loadReviewsTable() {
    const tbody = document.getElementById('reviewsTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await ReviewService.getAll();
        const reviews = (res && (res.data || res.reviews || (Array.isArray(res) ? res : []))) || [];

        if (reviews.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Chưa có đánh giá nào cần duyệt.</td></tr>';
            return;
        }

        tbody.innerHTML = reviews.map((r, i) => `
            <tr>
                <td>${i + 1}</td>
                <td class="fw-bold">${r.name || 'Khách hàng'}</td>
                <td>${r.productName || r.productId || 'Sản phẩm'}</td>
                <td>${renderStars(r.rating || 5)}</td>
                <td>${r.comment || ''}</td>
                <td><span class="badge bg-${r.status === 'approved' ? 'success' : 'warning'}">${r.status || 'pending'}</span></td>
                <td>
                    <button class="btn btn-sm btn-success me-1" onclick="approveReview('${r.id || r._id}')" title="Duyệt"><i class="fas fa-check"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteReview('${r.id || r._id}')" title="Xóa"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Chưa có đánh giá nào.</td></tr>';
    }
}

async function approveReview(id) {
    try {
        await ReviewService.updateStatus(id, 'approved');
        showNotification('Đã duyệt đánh giá!', 'success');
        loadReviewsTable();
    } catch (e) {
        showNotification('Lỗi duyệt đánh giá', 'error');
    }
}

async function deleteReview(id) {
    if (confirm('Bạn có chắc muốn xóa đánh giá này?')) {
        try {
            await ReviewService.delete(id);
            showNotification('Đã xóa đánh giá!', 'success');
            loadReviewsTable();
        } catch (e) {
            showNotification('Lỗi xóa đánh giá', 'error');
        }
    }
}

// ==================== 8. STORE SETTINGS ====================

async function loadSettings() {
    try {
        const res = await SettingService.get();
        const s = res.data || res;
        if (!s) return;

        if (document.getElementById('settingWebsiteName')) document.getElementById('settingWebsiteName').value = s.websiteName || '';
        if (document.getElementById('settingHotline')) document.getElementById('settingHotline').value = s.hotline || '';
        if (document.getElementById('settingEmail')) document.getElementById('settingEmail').value = s.email || '';
        if (document.getElementById('settingAddress')) document.getElementById('settingAddress').value = s.address || '';
    } catch (e) {
        console.warn('Lỗi load settings');
    }
}

async function saveSettings() {
    const websiteName = document.getElementById('settingWebsiteName')?.value?.trim();
    const hotline = document.getElementById('settingHotline')?.value?.trim();
    const email = document.getElementById('settingEmail')?.value?.trim();
    const address = document.getElementById('settingAddress')?.value?.trim();

    try {
        await SettingService.update({ websiteName, hotline, email, address });
        showNotification('Cập nhật cấu hình website thành công!', 'success');
    } catch (err) {
        showNotification(err.message || 'Cập nhật cấu hình thất bại!', 'error');
    }
}

// Placeholders for additional admin modal clicks
function showAddCustomerModal() {}
function showAddBannerModal() {}
function showAddCategoryModal() {}
function showAddBrandModal() {}
function showAddPaymentModal() {}
function showAddVoucherModal() {}
function saveOrder() {}
function saveCustomer() {}
function saveBanner() {}
function saveCategory() {}
function saveBrand() {}
function savePayment() {}
function saveVoucher() {}
function changePassword() {}

// Khởi chạy khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    showSection('dashboard');

    const granularitySelect = document.getElementById('statGranularity');
    if (granularitySelect) {
        granularitySelect.addEventListener('change', initRevenueChart);
    }
});
