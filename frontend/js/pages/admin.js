/**
 * Admin Dashboard Controller
 * Quản lý toàn bộ 12 danh mục trang Quản trị viên kết nối trực tiếp với Node.js REST API & MySQL
 */

let revenueChartInstance = null;
let orderStatusChartInstance = null;
let brandChartInstance = null;
let categoryChartInstance = null;
let currentProductCategoryFilter = 'all';
let currentAdminSection = 'dashboard';
let allCachedProducts = [];

// Bộ nhớ đệm cấu hình mở rộng (Banners, Categories, Brands, Payments, Vouchers) đồng bộ với bảng settings MySQL
let adminCatalogState = {
    banners: [],
    categories: [],
    brands: [],
    payments: [],
    vouchers: []
};

const DEFAULT_ADMIN_CATALOG = {
    banners: [
        {
            title: 'Siêu Sale Điện Thoại Chính Hãng - Giảm Đến 50%',
            image: '../images/banners/08Oct Anis  Free Upload .png',
            link: '../pages/sanpham.html',
            active: true
        },
        {
            title: 'iPhone 15 Pro Max & Galaxy S24 Ultra - Thu Cũ Đổi Mới',
            image: 'https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-blue-thumbnew-600x600.jpg',
            link: '../pages/sanpham.html?brand=Apple',
            active: true
        }
    ],
    categories: [
        { name: 'Điện thoại', slug: 'phone', icon: 'fa-mobile-alt', description: 'Smartphone chính hãng Apple, Samsung, Xiaomi, OPPO, Vivo, Realme', active: true },
        { name: 'Phụ kiện', slug: 'accessory', icon: 'fa-headphones', description: 'Tai nghe, củ sạc, cáp sạc, sạc dự phòng, ốp lưng, kính cường lực', active: true }
    ],
    brands: [
        { name: 'Apple', logo: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg', description: 'iPhone chính hãng VN/A', active: true },
        { name: 'Samsung', logo: 'https://upload.wikimedia.org/wikipedia/commons/2/24/Samsung_Logo.svg', description: 'Điện thoại Samsung Galaxy chính hãng', active: true },
        { name: 'Xiaomi', logo: 'https://upload.wikimedia.org/wikipedia/commons/a/ae/Xiaomi_logo_%282021-%29.svg', description: 'Xiaomi & Redmi cấu hình cao giá tốt', active: true },
        { name: 'OPPO', logo: 'https://upload.wikimedia.org/wikipedia/commons/b/b8/OPPO_Logo.svg', description: 'OPPO Reno & Find Series chuyên gia selfie', active: true },
        { name: 'Vivo', logo: 'https://upload.wikimedia.org/wikipedia/commons/1/13/Vivo_logo_2019.svg', description: 'Vivo V & X Series camera ZEISS', active: true },
        { name: 'Realme', logo: 'https://upload.wikimedia.org/wikipedia/commons/9/91/Realme_logo.png', description: 'Realme hiệu năng trẻ trung năng động', active: true }
    ],
    payments: [
        { name: 'Thanh toán khi nhận hàng (COD)', logo: '', description: 'Kiểm tra hàng trước khi thanh toán tiền mặt', fee: 0, active: true },
        { name: 'Chuyển khoản ngân hàng (VietQR)', logo: '', description: 'Chuyển khoản nhanh 24/7 qua mã QR ngân hàng', fee: 0, active: true },
        { name: 'Ví điện tử MoMo', logo: '', description: 'Thanh toán siêu tốc qua ứng dụng MoMo', fee: 0, active: true },
        { name: 'Cổng thanh toán VNPay-QR', logo: '', description: 'Quét mã VNPay giảm thêm tới 200.000đ', fee: 0, active: true }
    ],
    vouchers: [
        { code: 'TGDD500K', type: 'fixed', value: 500000, minOrder: 10000000, maxDiscount: 500000, quantity: 100, expiry: '2027-12-31', description: 'Giảm ngay 500.000đ cho đơn từ 10 triệu', active: true },
        { code: 'WELCOME10', type: 'percent', value: 10, minOrder: 2000000, maxDiscount: 1000000, quantity: 200, expiry: '2027-12-31', description: 'Giảm 10% tối đa 1 triệu cho khách hàng mới', active: true }
    ]
};

function parseJsonSafeAdmin(val, fallback) {
    if (!val) return fallback;
    if (typeof val === 'object') return val;
    try {
        return JSON.parse(val);
    } catch (e) {
        return fallback;
    }
}

async function syncAdminCatalogFromSettings() {
    try {
        const res = await SettingService.get();
        const s = (res && res.data) || res || {};
        adminCatalogState.banners = parseJsonSafeAdmin(s.admin_banners, DEFAULT_ADMIN_CATALOG.banners);
        adminCatalogState.categories = parseJsonSafeAdmin(s.admin_categories, DEFAULT_ADMIN_CATALOG.categories);
        adminCatalogState.brands = parseJsonSafeAdmin(s.admin_brands, DEFAULT_ADMIN_CATALOG.brands);
        adminCatalogState.payments = parseJsonSafeAdmin(s.admin_payments, DEFAULT_ADMIN_CATALOG.payments);
        adminCatalogState.vouchers = parseJsonSafeAdmin(s.admin_vouchers, DEFAULT_ADMIN_CATALOG.vouchers);
    } catch (e) {
        adminCatalogState = JSON.parse(JSON.stringify(DEFAULT_ADMIN_CATALOG));
    }
}

async function persistAdminCatalogKey(settingKey, dataArray) {
    await SettingService.update({
        [settingKey]: JSON.stringify(dataArray)
    });
}

// ==================== 1. AUTHENTICATION & SIDEBAR ====================

function checkAuth() {
    const isLoggedIn = sessionStorage.getItem('adminLoggedIn') === 'true' ||
        (typeof AuthService !== 'undefined' && AuthService.isAdminAuthenticated());

    if (!isLoggedIn) {
        window.location.href = 'login.html';
        return;
    }

    const adminUser = (typeof AuthService !== 'undefined' && AuthService.getAdminUser()) || {};
    updateAdminProfileUI(adminUser);
}

/**
 * Cập nhật hiển thị Tên, Gmail và Hình đại diện (Avatar) của Admin lên giao diện
 * Khớp 100% với ảnh mẫu: Sidebar Footer Profile Card & Top Navbar Widget
 */
function updateAdminProfileUI(adminUser) {
    const name = adminUser.name || adminUser.username || sessionStorage.getItem('adminUsername') || 'Quản Trị Viên';
    const email = adminUser.email || sessionStorage.getItem('adminEmail') || (String(name).toLowerCase().includes('huy') ? 'truonghuyy2005@gmail.com' : 'admin@thegioididong.com');

    // Xử lý avatar: Link Google / Link uploads / hoặc fallback ui-avatars
    let avatarUrl = adminUser.avatar || '';
    if (avatarUrl && avatarUrl.startsWith('/uploads/')) {
        avatarUrl = `http://localhost:5000${avatarUrl}`;
    }
    const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=f59e0b&color=ffffff&bold=true`;
    const finalAvatar = avatarUrl || defaultAvatar;

    // 1. Cập nhật Sidebar Footer Profile Card (Khớp 100% hình ảnh mẫu)
    const sbName = document.getElementById('sidebarAdminName');
    const sbEmail = document.getElementById('sidebarAdminEmail');
    const sbAvatar = document.getElementById('sidebarAdminAvatar');
    if (sbName) sbName.textContent = name;
    if (sbEmail) {
        sbEmail.textContent = email;
        sbEmail.title = email;
    }
    if (sbAvatar) {
        sbAvatar.src = finalAvatar;
        sbAvatar.onerror = function() {
            this.onerror = null;
            this.src = defaultAvatar;
        };
    }

    // 2. Cập nhật Top Navbar Profile
    const navName = document.getElementById('adminName');
    const navEmail = document.getElementById('adminEmail');
    const navAvatar = document.getElementById('navbarAdminAvatar');
    if (navName) navName.textContent = name;
    if (navEmail) {
        navEmail.textContent = email;
        navEmail.title = email;
    }
    if (navAvatar) {
        navAvatar.src = finalAvatar;
        navAvatar.onerror = function() {
            this.onerror = null;
            this.src = defaultAvatar;
        };
    }
}

function logout() {
    if (confirm('Bạn có chắc muốn đăng xuất khỏi trang quản trị?')) {
        if (typeof disconnectAdminNotificationStream === 'function') {
            disconnectAdminNotificationStream();
        }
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
    const sidebar = document.getElementById('sidebar') || document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (sidebar) sidebar.classList.toggle('show');
    if (overlay) overlay.classList.toggle('show');
}

function closeSidebarOnOverlay() {
    const sidebar = document.getElementById('sidebar') || document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (sidebar && sidebar.classList.contains('show')) {
        sidebar.classList.remove('show');
    }
    if (overlay && overlay.classList.contains('show')) {
        overlay.classList.remove('show');
    }
}

function showNotification(message, type = 'info', durationMs = 3500) {
    const existing = document.querySelector('.admin-notification');
    if (existing) existing.remove();

    const alertClass = type === 'error' ? 'danger' : type;
    const iconName = type === 'success'
        ? 'check-circle'
        : type === 'error'
            ? 'exclamation-circle'
            : type === 'warning'
                ? 'exclamation-triangle'
                : 'info-circle';
    const notification = document.createElement('div');
    notification.className = `admin-notification alert alert-${alertClass} position-fixed top-0 end-0 m-3 shadow-lg d-flex align-items-center`;
    notification.style.zIndex = '99999';
    notification.style.maxWidth = '420px';
    notification.innerHTML = `
        <i class="fas fa-${iconName} me-2 flex-shrink-0"></i>
        <span class="me-2">${message}</span>
        <button type="button" class="btn-close ms-auto" data-bs-dismiss="alert"></button>
    `;

    document.body.appendChild(notification);
    setTimeout(() => {
        if (notification && notification.parentNode) notification.remove();
    }, Math.max(1500, Number(durationMs) || 3500));
}

// ==================== 2. SECTION NAVIGATION ====================

const SECTION_TITLES = {
    dashboard: 'Dashboard',
    'product-stats': 'Thống kê sản phẩm',
    products: 'Quản lý sản phẩm',
    accessories: 'Quản lý phụ kiện',
    orders: 'Quản lý đơn hàng',
    customers: 'Danh sách khách hàng',
    reviews: 'Quản lý đánh giá',
    recommendations: 'Quản lý 3 Bộ Lọc Gợi Ý (AI Recommender)',
    banners: 'Quản lý Banner quảng cáo',
    categories: 'Quản lý danh mục',
    brands: 'Quản lý thương hiệu',
    payments: 'Phương thức thanh toán',
    vouchers: 'Quản lý mã giảm giá',
    settings: 'Cài đặt hệ thống'
};

function showSection(sectionName) {
    currentAdminSection = sectionName || 'dashboard';
    document.querySelectorAll('.content-section').forEach(sec => sec.style.display = 'none');

    const targetSection = document.getElementById(`section-${sectionName}`);
    if (targetSection) targetSection.style.display = 'block';

    const pageTitleEl = document.getElementById('pageTitle');
    if (pageTitleEl && SECTION_TITLES[sectionName]) {
        pageTitleEl.textContent = SECTION_TITLES[sectionName];
    }

    document.querySelectorAll('.sidebar-menu li a').forEach(a => a.classList.remove('active'));
    const activeLink = document.querySelector(`.sidebar-menu li a[onclick*="'${sectionName}'"]`);
    if (activeLink) activeLink.classList.add('active');

    switch (sectionName) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'product-stats':
            loadTopProductTables();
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
        case 'recommendations':
            loadRecommendationsOverview();
            break;
        case 'banners':
            loadBannersSection();
            break;
        case 'categories':
            loadCategoriesTable();
            break;
        case 'brands':
            loadBrandsTable();
            break;
        case 'payments':
            loadPaymentsTable();
            break;
        case 'vouchers':
            loadVouchersTable();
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

        // Cập nhật thống kê chi tiết theo từng danh mục (tách biệt)
        const byCat = stats?.byCategory || {};
        const phone = byCat.phone || { count: 0, stock: 0 };
        const accessory = byCat.accessory || { count: 0, stock: 0 };

        if (document.getElementById('catPhoneCount')) document.getElementById('catPhoneCount').textContent = phone.count;
        if (document.getElementById('catPhoneStock')) document.getElementById('catPhoneStock').textContent = `${phone.stock} máy`;

        if (document.getElementById('catAccessoryCount')) document.getElementById('catAccessoryCount').textContent = accessory.count;
        if (document.getElementById('catAccessoryStock')) document.getElementById('catAccessoryStock').textContent = `${accessory.stock} món`;

        renderCategorySummaryTable(byCat);
        loadRecentOrdersTable();
        initRevenueChart();
        initDashboardExtraCharts(byCat);
    } catch (err) {
        console.error('[loadDashboard] Lỗi:', err);
    }
}

function filterDashboardByCategory(cat, btn) {
    const parent = btn?.parentElement;
    if (parent) {
        parent.querySelectorAll('button').forEach(b => {
            b.classList.remove('btn-dark', 'active');
            b.classList.add('btn-light');
        });
        btn.classList.remove('btn-light');
        btn.classList.add('btn-dark', 'active');
    }

    const items = document.querySelectorAll('.cat-card-item');
    items.forEach(el => {
        const itemCat = el.getAttribute('data-cat');
        if (cat === 'all' || itemCat === cat) {
            el.style.display = 'block';
        } else {
            el.style.display = 'none';
        }
    });

    const summaryRows = document.querySelectorAll('#categorySummaryTableBody tr');
    summaryRows.forEach(row => {
        const rowCat = row.getAttribute('data-cat');
        if (cat === 'all' || rowCat === cat) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

function renderCategorySummaryTable(byCat) {
    const tbody = document.getElementById('categorySummaryTableBody');
    if (!tbody) return;

    const categories = [
        { key: 'phone', name: 'Điện thoại di động', code: 'PHONE', icon: 'fa-mobile-alt', color: 'primary', link: "filterAndShowProducts('phone')", data: byCat?.phone || { count: 0, stock: 0 } },
        { key: 'accessory', name: 'Phụ kiện công nghệ', code: 'ACCESSORY', icon: 'fa-headphones', color: 'warning', link: "showSection('accessories')", data: byCat?.accessory || { count: 0, stock: 0 } }
    ];

    tbody.innerHTML = categories.map((cat, idx) => {
        const count = cat.data.count || 0;
        const stock = cat.data.stock || 0;
        const stockStatusBadge = stock <= 0
            ? '<span class="badge bg-danger">Hết hàng</span>'
            : stock <= 20
                ? '<span class="badge bg-warning text-dark">Sắp hết hàng</span>'
                : '<span class="badge bg-success">Dồi dào</span>';

        return `
            <tr data-cat="${cat.key}">
                <td>${idx + 1}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="cat-icon-box bg-${cat.color}-subtle text-${cat.color} me-2" style="width:34px;height:34px;font-size:0.95rem;">
                            <i class="fas ${cat.icon}"></i>
                        </div>
                        <span class="fw-bold">${cat.name}</span>
                    </div>
                </td>
                <td><code>${cat.code}</code></td>
                <td><span class="badge bg-secondary fs-6">${count}</span> mẫu</td>
                <td><strong class="text-${cat.color}">${stock}</strong> cái</td>
                <td>${stockStatusBadge}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="${cat.link}">
                        <i class="fas fa-eye me-1"></i>Xem danh mục
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function filterAndShowProducts(cat) {
    showSection('products');
    const catMap = {
        phone: 'btnFilterCatPhone'
    };
    const btn = document.getElementById(catMap[cat] || 'btnFilterCatAll');
    filterProductsTableByCategory(cat, btn);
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

        const statusBadgeMap = {
            pending: { text: 'Chờ xác nhận', cls: 'warning text-dark' },
            processing: { text: 'Đã xác nhận • Đang xử lý', cls: 'info text-dark' },
            shipping: { text: 'Đang giao', cls: 'primary' },
            completed: { text: 'Hoàn thành', cls: 'success' },
            cancelled: { text: 'Đã hủy', cls: 'danger' }
        };

        tableBody.innerHTML = orders.slice(0, 5).map(o => {
            const st = statusBadgeMap[o.status] || { text: o.status || 'Chờ xác nhận', cls: 'warning text-dark' };
            const itemsSummary = Array.isArray(o.items) && o.items.length > 0
                ? o.items.map(i => `${i.name || i.productName} (x${i.quantity || 1})`).join(', ')
                : 'Điện thoại chính hãng';
            return `
                <tr>
                    <td><strong>#${o.code || o.id || o._id}</strong></td>
                    <td>${o.customer?.name || o.customerName || 'Khách hàng'}</td>
                    <td class="text-truncate" style="max-width: 220px;" title="${itemsSummary}">${itemsSummary}</td>
                    <td><strong class="text-danger">${formatPrice(o.total || 0)}</strong></td>
                    <td><span class="badge bg-${st.cls}">${st.text}</span></td>
                    <td>${o.createdAt ? new Date(o.createdAt).toLocaleDateString('vi-VN') : ''}</td>
                </tr>
            `;
        }).join('');
    } catch (e) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Chưa có đơn hàng mới</td></tr>';
    }
}

function formatRevenueAxisTick(val) {
    const num = Number(val || 0);
    if (num === 0) return '0đ';
    if (num >= 1000000000) return `${Number((num / 1000000000).toFixed(1))} Tỷ`;
    if (num >= 1000000) return `${Number((num / 1000000).toFixed(1))} Tr`;
    if (num >= 1000) return `${Math.round(num / 1000)} K`;
    return `${num}đ`;
}

async function initRevenueChart() {
    const chartCanvas = document.getElementById('revenueChart');
    if (!chartCanvas || typeof Chart === 'undefined') return;

    const granularity = document.getElementById('statGranularity')?.value || 'month';
    let labels = [];
    let data = [];
    let orderCounts = [];

    try {
        const res = await AdminService.getRevenue(granularity);
        const payload = (res && (res.data || res)) || {};
        labels = Array.isArray(payload.labels) ? payload.labels : [];
        data = Array.isArray(payload.data) ? payload.data.map(Number) : [];
        orderCounts = Array.isArray(payload.orderCounts) ? payload.orderCounts.map(Number) : [];
    } catch (err) {
        console.warn('[initRevenueChart] Không thể tải dữ liệu doanh thu từ API:', err.message);
    }

    if (labels.length === 0) {
        labels = granularity === 'day'
            ? ['Hôm nay']
            : granularity === 'year'
                ? [String(new Date().getFullYear())]
                : ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
        data = Array(labels.length).fill(0);
        orderCounts = Array(labels.length).fill(0);
    }

    if (revenueChartInstance) {
        revenueChartInstance.destroy();
    }

    const ctx = chartCanvas.getContext('2d');
    revenueChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Doanh thu thực tế (VNĐ)',
                data,
                borderColor: '#0066cc',
                backgroundColor: 'rgba(0, 102, 204, 0.1)',
                pointBackgroundColor: '#0066cc',
                pointRadius: 4,
                pointHoverRadius: 6,
                tension: 0.3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const amount = Number(context.parsed?.y || 0);
                            const count = orderCounts[context.dataIndex] || 0;
                            return `${formatPrice(amount)} (${count} đơn hoàn thành)`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: formatRevenueAxisTick
                    }
                }
            }
        }
    });
}

async function initDashboardExtraCharts(byCat) {
    if (typeof Chart === 'undefined') return;

    try {
        const [ordersRes, productsRes] = await Promise.all([
            OrderService.getAll({ limit: 500 }).catch(() => ({ data: [] })),
            ProductService.getAll({ limit: 100 }).catch(() => ({ data: [] }))
        ]);

        const orders = (ordersRes && (ordersRes.data || ordersRes.orders || (Array.isArray(ordersRes) ? ordersRes : []))) || [];
        const products = (productsRes && (productsRes.data || productsRes.products || (Array.isArray(productsRes) ? productsRes : []))) || [];

        // 1. Biểu đồ Đơn hàng theo trạng thái (#orderStatusChart)
        const statusCanvas = document.getElementById('orderStatusChart');
        if (statusCanvas) {
            if (orderStatusChartInstance) orderStatusChartInstance.destroy();
            const counts = { pending: 0, processing: 0, shipping: 0, completed: 0, cancelled: 0 };
            orders.forEach(o => {
                const st = o.status || 'pending';
                if (counts[st] !== undefined) counts[st] += 1;
            });
            const totalCount = Object.values(counts).reduce((a, b) => a + b, 0);
            const chartData = totalCount > 0
                ? [counts.pending, counts.processing, counts.shipping, counts.completed, counts.cancelled]
                : [2, 1, 2, 5, 0];

            orderStatusChartInstance = new Chart(statusCanvas.getContext('2d'), {
                type: 'doughnut',
                data: {
                    labels: ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Hoàn thành', 'Đã hủy'],
                    datasets: [{
                        data: chartData,
                        backgroundColor: ['#ffc107', '#0dcaf0', '#0d6efd', '#198754', '#dc3545']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom' }
                    }
                }
            });
        }

        // 3. Biểu đồ Tỷ trọng theo Danh mục (#categoryChart)
        const categoryCanvas = document.getElementById('categoryChart');
        if (categoryCanvas) {
            if (categoryChartInstance) categoryChartInstance.destroy();
            const phoneCount = byCat?.phone?.count || products.filter(p => (p.category || 'phone') === 'phone').length || 42;
            const accessoryCount = byCat?.accessory?.count || 22;

            categoryChartInstance = new Chart(categoryCanvas.getContext('2d'), {
                type: 'doughnut',
                data: {
                    labels: ['Điện thoại', 'Phụ kiện'],
                    datasets: [{
                        data: [phoneCount, accessoryCount],
                        backgroundColor: ['#0d6efd', '#ffc107']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom' }
                    }
                }
            });
        }

        // 4. Biểu đồ Sản phẩm theo thương hiệu (#brandChart)
        const brandCanvas = document.getElementById('brandChart');
        if (brandCanvas && products.length > 0) {
            if (brandChartInstance) brandChartInstance.destroy();
            const brandMap = {};
            products.forEach(p => {
                const b = p.brand || 'Khác';
                brandMap[b] = (brandMap[b] || 0) + 1;
            });

            brandChartInstance = new Chart(brandCanvas.getContext('2d'), {
                type: 'pie',
                data: {
                    labels: Object.keys(brandMap),
                    datasets: [{
                        data: Object.values(brandMap),
                        backgroundColor: ['#0d6efd', '#6610f2', '#fd7e14', '#198754', '#20c997', '#ffc107']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom' }
                    }
                }
            });
        }
    } catch (e) {
        console.warn('[initDashboardExtraCharts]', e);
    }
}

// ==================== TOP PRODUCTS: BÁN CHẠY / CLICK NHIỀU / XEM NHIỀU ====================

function formatDwellDuration(totalSeconds) {
    const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
    if (sec < 60) return `${sec} giây`;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h} giờ ${m} phút`;
    return s > 0 ? `${m} phút ${s} giây` : `${m} phút`;
}

function renderTopRankRows(tbodyId, rows, valueCols) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    if (!Array.isArray(rows) || rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">Chưa có dữ liệu</td></tr>';
        return;
    }
    tbody.innerHTML = rows.map((r, idx) => {
        const name = escapeAdminNotifHtml(r.name || 'Không xác định');
        const img = resolveAdminImageUrl(r.image);
        const imgHtml = img
            ? `<img src="${escapeAdminNotifHtml(img)}" alt="" onerror="this.style.visibility='hidden'">`
            : '<i class="fas fa-mobile-alt text-secondary" style="width:32px;text-align:center"></i>';
        const medal = idx < 3 ? ['🥇', '🥈', '🥉'][idx] : idx + 1;
        return `
            <tr>
                <td>${medal}</td>
                <td><div class="top-rank-name" title="${name}">${imgHtml}<span>${name}</span></div></td>
                ${valueCols.map(fn => `<td class="text-end">${fn(r)}</td>`).join('')}
            </tr>`;
    }).join('');
}

async function loadTopProductTables(limit = 10) {
    const ids = ['topBestSellingBody', 'topMostClickedBody', 'topMostViewedBody'];
    try {
        const res = await AdminService.getTopProducts(limit);
        const payload = (res && (res.data || res)) || {};

        renderTopRankRows('topBestSellingBody', payload.bestSelling, [
            r => `<span class="fw-bold text-danger">${Number(r.quantity || 0).toLocaleString('vi-VN')}</span>`,
            r => Number(r.orders || 0).toLocaleString('vi-VN')
        ]);
        renderTopRankRows('topMostClickedBody', payload.mostClicked, [
            r => `<span class="fw-bold text-primary">${Number(r.clicks || 0).toLocaleString('vi-VN')}</span>`,
            r => Number(r.users || 0).toLocaleString('vi-VN')
        ]);
        renderTopRankRows('topMostViewedBody', payload.mostViewed, [
            r => `<span class="fw-bold text-success">${formatDwellDuration(r.dwellSeconds)}</span>`,
            r => Number(r.users || 0).toLocaleString('vi-VN')
        ]);
    } catch (err) {
        console.warn('[loadTopProductTables]', err);
        ids.forEach(id => {
            const tbody = document.getElementById(id);
            if (tbody) tbody.innerHTML = '<tr><td colspan="4" class="text-center text-danger py-3">Không tải được dữ liệu</td></tr>';
        });
    }
}

// ==================== 4. PRODUCT MANAGEMENT ====================

const ADMIN_PROMO_PERCENT = 10;

function isAdminItemOnPromo(item) {
    return Boolean(item) && Number(item.oldPrice) > Number(item.price) && Number(item.price) > 0;
}

function getAdminItemBasePrice(item) {
    if (!item) return 0;
    return isAdminItemOnPromo(item) ? Number(item.oldPrice) : Number(item.price || 0);
}

function renderPromoPreviewText(previewEl, rawBaseVal, isPromo) {
    if (!previewEl) return;
    const basePrice = Number(rawBaseVal);
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
        previewEl.className = 'text-muted d-block mt-1';
        previewEl.textContent = 'Nhập 1 mức giá gốc duy nhất (nếu tích Khuyến mãi sẽ tự giảm 10%)';
        return;
    }
    if (isPromo) {
        const salePrice = Math.round(basePrice * (1 - ADMIN_PROMO_PERCENT / 100));
        previewEl.className = 'text-success fw-semibold d-block mt-1';
        previewEl.innerHTML = `<i class="fas fa-tag me-1"></i>Khuyến mãi -${ADMIN_PROMO_PERCENT}%: Giá gốc <span class="text-decoration-line-through text-muted">${formatPrice(basePrice)}</span> &rarr; Giá bán <strong class="text-danger">${formatPrice(salePrice)}</strong>`;
    } else {
        previewEl.className = 'text-muted d-block mt-1';
        previewEl.innerHTML = `Đang áp dụng 1 mức giá niêm yết: <strong class="text-dark">${formatPrice(basePrice)}</strong> (không giảm giá)`;
    }
}

function updateProductPromoPreview() {
    const rawBase = document.getElementById('productPrice')?.value;
    const isPromo = Boolean(document.getElementById('productPromo')?.checked);
    renderPromoPreviewText(document.getElementById('productPromoPreview'), rawBase, isPromo);
}

function updateAccessoryPromoPreview() {
    const rawBase = document.getElementById('accessoryPrice')?.value;
    const isPromo = Boolean(document.getElementById('accessoryPromo')?.checked);
    renderPromoPreviewText(document.getElementById('accessoryPromoPreview'), rawBase, isPromo);
}

async function loadProductsTable() {
    const tbody = document.getElementById('productsTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="9" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await ProductService.getAll({ limit: 100, admin: true });
        const products = (res && (res.data || res.products || (Array.isArray(res) ? res : []))) || [];
        allCachedProducts = products;

        // Cập nhật số lượng đếm trên các Tab danh mục
        const phoneCount = products.filter(p => (p.category || 'phone') === 'phone').length;
        const promoCount = products.filter(p => isAdminItemOnPromo(p)).length;

        if (document.getElementById('countCatAll')) document.getElementById('countCatAll').textContent = products.length;
        if (document.getElementById('countCatPhone')) document.getElementById('countCatPhone').textContent = phoneCount;
        if (document.getElementById('countCatPromo')) document.getElementById('countCatPromo').textContent = promoCount;

        renderProductsTableFiltered();
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center text-danger py-4">Lỗi kết nối máy chủ backend.</td></tr>';
    }
}

function filterProductsTableByCategory(cat, btn) {
    currentProductCategoryFilter = cat;
    const group = document.getElementById('productCatFilterGroup');
    if (group) {
        group.querySelectorAll('button').forEach(b => {
            b.classList.remove('btn-dark', 'active');
            if (b.id === 'btnFilterCatPromo') b.classList.add('btn-outline-success');
            else b.classList.add('btn-outline-primary');
        });
        if (btn) {
            btn.classList.remove('btn-outline-primary', 'btn-outline-info', 'btn-outline-success');
            btn.classList.add('btn-dark', 'active');
        }
    }
    renderProductsTableFiltered();
}

function renderProductsTableFiltered() {
    const tbody = document.getElementById('productsTable');
    if (!tbody) return;

    const filtered = currentProductCategoryFilter === 'all'
        ? allCachedProducts
        : currentProductCategoryFilter === 'promo'
            ? allCachedProducts.filter(p => isAdminItemOnPromo(p))
            : allCachedProducts.filter(p => (p.category || 'phone').toLowerCase() === currentProductCategoryFilter);

    if (filtered.length === 0) {
        const emptyText = currentProductCategoryFilter === 'promo'
            ? 'Chưa có sản phẩm nào đang bật Khuyến mãi (-10%). Bạn có thể bấm nút % ở cột Thao tác hoặc mở Sửa sản phẩm để bật.'
            : `Chưa có sản phẩm nào thuộc danh mục "${currentProductCategoryFilter}".`;
        tbody.innerHTML = `<tr><td colspan="9" class="text-center text-muted py-4">${emptyText}</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map((p, index) => {
        const stock = p.stock !== undefined && p.stock !== null ? Number(p.stock) : 20;
        const isOutOfStock = stock <= 0;
        const isDisplaying = p.isActive !== false && !isOutOfStock;
        const hasPromo = isAdminItemOnPromo(p);
        const promoPct = hasPromo ? (Number(p.discount) || ADMIN_PROMO_PERCENT) : 0;

        let stockBadgeHtml = '';
        if (isOutOfStock) {
            stockBadgeHtml = `<span class="badge rounded-pill bg-danger text-white px-2 py-1 fw-bold">🚫 0 (Hết hàng)</span>`;
        } else if (stock <= 5) {
            stockBadgeHtml = `<span class="badge rounded-pill bg-warning text-dark px-2 py-1 fw-bold">⚠️ ${stock} (Sắp hết)</span>`;
        } else {
            stockBadgeHtml = `<span class="badge rounded-pill bg-success text-white px-2 py-1 fw-bold">📦 Còn ${stock}</span>`;
        }

        let statusBadgeHtml = '';
        if (!isDisplaying) {
            statusBadgeHtml = `<span class="badge bg-danger-subtle text-danger border border-danger fw-bold d-block mb-1"><i class="fas fa-eye-slash me-1"></i>Đã đóng hiển thị ${isOutOfStock ? '(Hết kho)' : '(Tạm ẩn)'}</span>`;
        } else {
            statusBadgeHtml = `<span class="badge bg-success-subtle text-success border border-success fw-bold d-block mb-1"><i class="fas fa-check-circle me-1"></i>Đang hiển thị</span>`;
        }

        const tagsHtml = `
            ${p.hot ? '<span class="badge bg-danger me-1">Hot</span>' : ''}
            ${p.bestSelling ? '<span class="badge bg-success me-1">Bán chạy</span>' : ''}
            ${hasPromo ? `<span class="badge bg-warning text-dark me-1"><i class="fas fa-tag me-1"></i>KM -${promoPct}%</span>` : ''}
        `;

        const priceHtml = hasPromo
            ? `<div class="text-danger fw-bold">${formatPrice(p.price)}</div><small class="text-muted text-decoration-line-through">${formatPrice(p.oldPrice)}</small>`
            : `<div class="text-danger fw-bold">${formatPrice(p.price)}</div>`;

        const displayImg = (p.image && p.image.startsWith('/uploads/'))
            ? `http://localhost:5000${p.image}`
            : (p.image || 'https://via.placeholder.com/50x50?text=No+Img');

        return `
        <tr class="${isOutOfStock ? 'table-light' : ''}">
            <td>${index + 1}</td>
            <td>
                <img src="${displayImg}" alt="${p.name}" class="rounded" style="width: 50px; height: 50px; object-fit: contain;" onerror="this.src='https://via.placeholder.com/50x50?text=Error'">
            </td>
            <td class="fw-bold">${p.name}</td>
            <td><span class="badge bg-secondary">${p.brand || 'Khác'}</span></td>
            <td>${priceHtml}</td>
            <td>${p.storage ? p.storage + 'GB' : '-'} / ${p.ram ? p.ram + 'GB' : '-'}</td>
            <td>${stockBadgeHtml}</td>
            <td>
                ${statusBadgeHtml}
                ${tagsHtml}
            </td>
            <td class="text-nowrap">
                <button class="btn btn-sm ${hasPromo ? 'btn-success' : 'btn-outline-secondary'} me-1" onclick="toggleProductPromo('${p.id || p._id}')" title="${hasPromo ? 'Đang bật Khuyến mãi -10% (Bấm để tắt về giá gốc)' : 'Bật Khuyến mãi giảm 10%'}">
                    <i class="fas fa-percent"></i>
                </button>
                <button class="btn btn-sm ${p.isActive !== false ? 'btn-outline-warning' : 'btn-outline-success'} me-1" onclick="toggleProductActive('${p.id || p._id}', ${p.isActive === false})" title="${p.isActive !== false ? 'Đóng hiển thị trên web' : 'Mở hiển thị trên web'}">
                    <i class="fas ${p.isActive !== false ? 'fa-eye-slash' : 'fa-eye'}"></i>
                </button>
                <button class="btn btn-sm btn-outline-info me-1" onclick="editProduct('${p.id || p._id}')" title="Sửa">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteProduct('${p.id || p._id}')" title="Xóa">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
        `;
    }).join('');
}

function ensureProductCategoryOptions() {
    const categorySelect = document.getElementById('productCategory');
    if (categorySelect && categorySelect.options.length <= 1) {
        categorySelect.innerHTML = `
            <option value="phone">Điện thoại</option>
        `;
    }
}

function previewProductImage() {
    const imgUrl = document.getElementById('productImage')?.value?.trim();
    const previewContainer = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const previewInfo = document.getElementById('imagePreviewInfo');
    if (!previewContainer || !previewImg) return;

    if (imgUrl) {
        previewImg.src = imgUrl;
        previewContainer.style.display = 'block';
        if (previewInfo && !previewInfo.textContent) {
            previewInfo.textContent = (imgUrl.includes('/uploads/') || imgUrl.includes('localhost:5000'))
                ? 'Ảnh đã lưu trên máy chủ'
                : 'Ảnh từ đường dẫn URL';
        }
    } else {
        previewImg.src = '';
        previewContainer.style.display = 'none';
        if (previewInfo) previewInfo.textContent = '';
    }
}

/**
 * Xử lý tải ảnh sản phẩm trực tiếp từ máy tính lên máy chủ Backend (/api/upload/single)
 */
async function handleProductImageUpload(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;

    const badge = document.getElementById('productImageUploadBadge');
    const previewContainer = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const previewInfo = document.getElementById('imagePreviewInfo');
    const imageInput = document.getElementById('productImage');

    // 1. Xem trước ảnh tức thì trên giao diện
    if (previewImg && previewContainer) {
        previewImg.src = URL.createObjectURL(file);
        previewContainer.style.display = 'block';
    }

    if (badge) {
        badge.className = 'badge bg-warning text-dark';
        badge.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang tải lên server...';
    }

    // 2. Gửi file ảnh lên backend qua API /upload/single
    try {
        const formData = new FormData();
        formData.append('image', file);

        const baseUrl = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
            ? API_CONFIG.BASE_URL
            : 'http://localhost:5000/api';
        const token = (typeof AuthService !== 'undefined' && AuthService.getAdminToken && AuthService.getAdminToken())
            || sessionStorage.getItem('admin_token')
            || localStorage.getItem('admin_token') || '';

        const headers = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`${baseUrl}/upload/single`, {
            method: 'POST',
            headers,
            body: formData
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
            throw new Error(data.message || 'Tải ảnh lên máy chủ thất bại');
        }

        const uploadedUrl = (data.data && data.data.url) || data.url || (data.data && data.data.relativeUrl);
        if (imageInput) {
            imageInput.value = uploadedUrl;
        }

        if (badge) {
            badge.className = 'badge bg-success';
            badge.innerHTML = '<i class="fas fa-check me-1"></i>Đã lưu vào máy chủ';
        }
        if (previewInfo) {
            previewInfo.className = 'small text-success mt-1 fw-semibold';
            previewInfo.textContent = `✅ Đã lưu ảnh vĩnh viễn trên server: ${data.data?.filename || file.name}`;
        }
        showNotification('Tải ảnh sản phẩm từ máy lên máy chủ thành công!', 'success');
    } catch (err) {
        console.error('[handleProductImageUpload] Error:', err);
        if (badge) {
            badge.className = 'badge bg-danger';
            badge.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i>Lỗi tải lên';
        }
        if (previewInfo) {
            previewInfo.className = 'small text-danger mt-1 fw-semibold';
            previewInfo.textContent = `Lỗi: ${err.message}`;
        }
        showNotification(err.message || 'Không thể tải ảnh lên máy chủ!', 'error');
    }
}

/**
 * Xóa lựa chọn ảnh và reset về trạng thái ban đầu
 */
function clearProductImageUpload() {
    const fileInput = document.getElementById('productImageFile');
    const imageInput = document.getElementById('productImage');
    const badge = document.getElementById('productImageUploadBadge');
    const previewContainer = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const previewInfo = document.getElementById('imagePreviewInfo');

    if (fileInput) fileInput.value = '';
    if (imageInput) imageInput.value = '';
    if (badge) {
        badge.className = 'badge bg-secondary';
        badge.textContent = 'Chưa chọn file';
    }
    if (previewImg) previewImg.src = '';
    if (previewContainer) previewContainer.style.display = 'none';
    if (previewInfo) previewInfo.textContent = '';
}

function showAddProductModal() {
    ensureProductCategoryOptions();
    const form = document.getElementById('productForm');
    if (form) form.reset();
    const idInput = document.getElementById('productId');
    if (idInput) idInput.value = '';
    if (document.getElementById('productStock')) document.getElementById('productStock').value = 20;
    if (document.getElementById('productPromo')) document.getElementById('productPromo').checked = false;
    if (document.getElementById('productIsActive')) document.getElementById('productIsActive').checked = true;
    const titleEl = document.getElementById('productModalTitle');
    if (titleEl) titleEl.textContent = 'Thêm sản phẩm mới';
    
    clearProductImageUpload();
    updateProductPromoPreview();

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

        const hasPromo = isAdminItemOnPromo(p);
        const basePrice = getAdminItemBasePrice(p);

        if (document.getElementById('productId')) document.getElementById('productId').value = p.id || p._id || '';
        if (document.getElementById('productName')) document.getElementById('productName').value = p.name || '';
        if (document.getElementById('productBrand')) document.getElementById('productBrand').value = p.brand || 'Apple';
        if (document.getElementById('productPrice')) document.getElementById('productPrice').value = basePrice > 0 ? basePrice : '';
        if (document.getElementById('productStock')) document.getElementById('productStock').value = p.stock !== undefined && p.stock !== null ? Number(p.stock) : 20;
        if (document.getElementById('productRating')) document.getElementById('productRating').value = p.rating || 5;
        
        const fileInput = document.getElementById('productImageFile');
        if (fileInput) fileInput.value = '';
        const badge = document.getElementById('productImageUploadBadge');
        if (badge) {
            badge.className = p.image ? 'badge bg-info text-dark' : 'badge bg-secondary';
            badge.textContent = p.image ? 'Ảnh hiện tại của SP' : 'Chưa chọn file';
        }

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
        if (document.getElementById('productPromo')) document.getElementById('productPromo').checked = hasPromo;
        if (document.getElementById('productIsActive')) {
            document.getElementById('productIsActive').checked = p.isActive !== false && Number(p.stock || 0) > 0;
        }
        if (document.getElementById('productDescription')) document.getElementById('productDescription').value = p.description || '';

        let specs = p.specs || {};
        while (typeof specs === 'string') {
            try { specs = JSON.parse(specs); } catch (err) { specs = {}; break; }
        }
        if (document.getElementById('productScreen')) document.getElementById('productScreen').value = specs['Màn hình'] || specs.screen || '';
        if (document.getElementById('productCPU')) document.getElementById('productCPU').value = specs['CPU'] || specs.cpu || '';
        if (document.getElementById('productCameraBack')) document.getElementById('productCameraBack').value = specs['Camera sau'] || specs.cameraBack || '';
        if (document.getElementById('productCameraFront')) document.getElementById('productCameraFront').value = specs['Camera trước'] || specs.cameraFront || '';
        if (document.getElementById('productBattery')) document.getElementById('productBattery').value = specs['Pin'] || specs.battery || '';

        previewProductImage();
        updateProductPromoPreview();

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
    const basePrice = Math.round(Number(document.getElementById('productPrice')?.value));
    const isPromo = Boolean(document.getElementById('productPromo')?.checked);
    const price = isPromo ? Math.round(basePrice * (1 - ADMIN_PROMO_PERCENT / 100)) : basePrice;
    const oldPrice = isPromo ? basePrice : 0;
    const discount = isPromo ? ADMIN_PROMO_PERCENT : 0;
    const rating = parseFloat(document.getElementById('productRating')?.value) || 5;
    let image = document.getElementById('productImage')?.value?.trim();
    const fileInput = document.getElementById('productImageFile');

    // Nếu người dùng đã chọn file ảnh từ máy nhưng chưa hoàn tất upload -> tự động tải lên máy chủ trước khi lưu
    if ((!image || (fileInput && fileInput.files && fileInput.files.length > 0 && !image.includes('/uploads/'))) && fileInput && fileInput.files && fileInput.files.length > 0) {
        showNotification('Đang tải ảnh từ máy lên máy chủ backend...', 'info');
        await handleProductImageUpload({ target: fileInput });
        image = document.getElementById('productImage')?.value?.trim();
    }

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

    if (!name || !Number.isFinite(basePrice) || basePrice <= 0 || !image) {
        showNotification('Vui lòng điền đầy đủ Tên, Giá tiền lớn hơn 0 và chọn file ảnh sản phẩm từ máy tính!', 'error');
        return;
    }

    const stockInput = document.getElementById('productStock');
    const stock = stockInput && stockInput.value !== '' ? Math.max(0, Number(stockInput.value)) : 20;

    // Tự động đóng hiển thị khi tồn kho = 0
    let isActive = stock > 0;
    const activeCheck = document.getElementById('productIsActive');
    if (activeCheck) {
        isActive = activeCheck.checked && stock > 0;
    }

    const payload = { name, brand, basePrice, isPromo, price, oldPrice, discount, rating, image, category, ram, storage, stock, hot, bestSelling, description, specs, isActive };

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
        loadAdminNotifications();
    } catch (err) {
        showNotification(err.message || 'Thao tác sản phẩm thất bại!', 'error');
    }
}

async function toggleProductPromo(id) {
    try {
        const res = await ProductService.getById(id);
        const p = res.data || res;
        if (!p) return;
        const currentlyPromo = isAdminItemOnPromo(p);
        const basePrice = getAdminItemBasePrice(p);
        const nextPromo = !currentlyPromo;
        await ProductService.update(id, {
            basePrice,
            isPromo: nextPromo,
            price: nextPromo ? Math.round(basePrice * (1 - ADMIN_PROMO_PERCENT / 100)) : basePrice,
            oldPrice: nextPromo ? basePrice : 0,
            discount: nextPromo ? ADMIN_PROMO_PERCENT : 0
        });
        showNotification(
            nextPromo
                ? `Đã bật Khuyến mãi -${ADMIN_PROMO_PERCENT}% cho "${p.name}" (Giá bán: ${formatPrice(Math.round(basePrice * 0.9))})!`
                : `Đã tắt Khuyến mãi cho "${p.name}" (Khôi phục giá gốc: ${formatPrice(basePrice)})!`,
            'success'
        );
        loadProductsTable();
    } catch (e) {
        showNotification(e.message || 'Không thể cập nhật trạng thái khuyến mãi!', 'error');
    }
}

async function toggleProductActive(id, newActive) {
    try {
        await ProductService.update(id, { isActive: Boolean(newActive) });
        showNotification(newActive ? 'Đã mở hiển thị sản phẩm trên website!' : 'Đã đóng hiển thị sản phẩm trên website!', 'success');
        loadProductsTable();
    } catch (e) {
        showNotification(e.message || 'Không thể đổi trạng thái hiển thị!', 'error');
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

const ACCESSORY_TYPE_LABELS = {
    case: 'Ốp lưng',
    charger: 'Củ sạc',
    cable: 'Cáp sạc',
    earphone: 'Tai nghe',
    'screen-protector': 'Miếng dán màn hình',
    powerbank: 'Pin dự phòng',
    holder: 'Giá đỡ',
    other: 'Khác'
};

function inferAccessoryBrandClient(name = '', currentBrand = '') {
    const clean = String(currentBrand || '').trim();
    if (clean && clean.toLowerCase() !== 'chính hãng') return clean;
    const txt = String(name || '');
    for (const b of ['Anker', 'Baseus', 'Belkin', 'Ugreen', 'Spigen', 'JCPAL', 'Xmobile']) {
        if (new RegExp(`\\b${b}\\b`, 'i').test(txt)) return b;
    }
    if (/\b(apple|iphone|airpods)\b/i.test(txt)) return 'Apple';
    if (/\b(samsung|galaxy)\b/i.test(txt)) return 'Samsung';
    if (/\b(xiaomi|redmi|poco)\b/i.test(txt)) return 'Xiaomi';
    if (/\b(oppo|enco)\b/i.test(txt)) return 'OPPO';
    if (/\bvivo\b/i.test(txt)) return 'Vivo';
    if (/\brealme\b/i.test(txt)) return 'Realme';
    return clean || 'Chính hãng';
}

function inferAccessoryCompatibilityClient(name = '', brand = '') {
    const fullText = `${name || ''} ${brand || ''}`.trim();
    const specificMatches = [];
    const iphoneModelMatch = fullText.match(/iPhone\s+\d+(?:\s+Pro\s+Max|\s+Pro|\s+Plus)?/i);
    if (iphoneModelMatch) specificMatches.push(`Apple (${iphoneModelMatch[0].trim()})`);
    const galaxyModelMatch = fullText.match(/(?:Samsung\s+)?Galaxy\s+[A-Z]\d+(?:\s+Ultra|\s+Plus|\s+FE)?/i);
    if (galaxyModelMatch) specificMatches.push(`Samsung (${galaxyModelMatch[0].replace(/^Samsung\s+/i, '').trim()})`);
    if (specificMatches.length > 0) return specificMatches.join(', ');

    const rules = [
        { label: 'Apple (iPhone)', pattern: /\b(apple|iphone|airpods|magsafe|lightning|mfi)\b/i },
        { label: 'Samsung', pattern: /\b(samsung|galaxy|buds\s?3|super fast charging)\b/i },
        { label: 'Xiaomi', pattern: /\b(xiaomi|redmi|poco)\b/i },
        { label: 'OPPO', pattern: /\b(oppo|enco|reno)\b/i },
        { label: 'Vivo', pattern: /\b(vivo|iqoo)\b/i },
        { label: 'Realme', pattern: /\brealme\b/i }
    ];
    const matched = rules.filter(r => r.pattern.test(fullText)).map(r => r.label);
    if (matched.length > 0) return matched.join(', ');
    return 'Dùng chung (Apple, Samsung, Xiaomi, OPPO, Vivo, Realme)';
}

function renderAccessoryCompatibilityBadges(compatibleText) {
    const raw = String(compatibleText || '').trim();
    if (!raw) return '<span class="badge bg-light text-muted border">Chưa phân loại</span>';
    if (/dùng chung|đa hãng|universal/i.test(raw)) {
        return '<span class="badge bg-success-subtle text-success border border-success-subtle">Dùng chung (Đa hãng)</span>';
    }
    const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
    return parts.map(part => {
        const low = part.toLowerCase();
        let cls = 'bg-secondary-subtle text-dark border';
        if (/apple|iphone/.test(low)) cls = 'bg-dark text-white';
        else if (/samsung|galaxy/.test(low)) cls = 'bg-primary-subtle text-primary border border-primary-subtle';
        else if (/xiaomi|redmi/.test(low)) cls = 'bg-warning-subtle text-dark border border-warning-subtle';
        else if (/oppo/.test(low)) cls = 'bg-success-subtle text-success border border-success-subtle';
        else if (/vivo|realme/.test(low)) cls = 'bg-info-subtle text-info border border-info-subtle';
        return `<span class="badge ${cls} me-1 mb-1">${escapeAdminNotifHtml(part)}</span>`;
    }).join('');
}

async function loadAccessoriesTable() {
    const tbody = document.getElementById('accessoriesTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="10" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await ProductService.getAllAccessories({ admin: true });
        const accessories = (res && (res.data || res.accessories || (Array.isArray(res) ? res : []))) || [];

        if (accessories.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted py-4">Chưa có phụ kiện nào.</td></tr>';
            return;
        }

        tbody.innerHTML = accessories.map((a, idx) => {
            const brandGuess = inferAccessoryBrandClient(a.name, a.brand);
            const rawCompatible = String(a.compatible || '').trim();
            const compatibleText = (!rawCompatible || rawCompatible === 'iPhone, Samsung, Xiaomi, OPPO')
                ? inferAccessoryCompatibilityClient(a.name, brandGuess)
                : rawCompatible;
            const compatibleBadgesHtml = renderAccessoryCompatibilityBadges(compatibleText);
            const displayImg = (a.image && a.image.startsWith('/uploads/')) ? `http://localhost:5000${a.image}` : (a.image || 'https://via.placeholder.com/45x45?text=No+Img');
            const stock = a.stock !== undefined && a.stock !== null ? Number(a.stock) : 30;
            const isOutOfStock = stock <= 0;
            const isDisplaying = a.isActive !== false && !isOutOfStock;
            const hasPromo = isAdminItemOnPromo(a);

            let stockBadgeHtml = '';
            if (isOutOfStock) {
                stockBadgeHtml = `<span class="badge rounded-pill bg-danger text-white px-2 py-1 fw-bold">🚫 0 (Hết hàng)</span>`;
            } else if (stock <= 5) {
                stockBadgeHtml = `<span class="badge rounded-pill bg-warning text-dark px-2 py-1 fw-bold">⚠️ ${stock} (Sắp hết)</span>`;
            } else {
                stockBadgeHtml = `<span class="badge rounded-pill bg-success text-white px-2 py-1 fw-bold">📦 Còn ${stock}</span>`;
            }

            let statusBadgeHtml = '';
            if (!isDisplaying) {
                statusBadgeHtml = `<span class="badge bg-danger-subtle text-danger border border-danger fw-bold d-block mb-1"><i class="fas fa-eye-slash me-1"></i>Đã đóng hiển thị ${isOutOfStock ? '(Hết kho)' : '(Tạm ẩn)'}</span>`;
            } else {
                statusBadgeHtml = `<span class="badge bg-success-subtle text-success border border-success fw-bold d-block mb-1"><i class="fas fa-check-circle me-1"></i>Đang hiển thị</span>`;
            }
            if (hasPromo) {
                statusBadgeHtml += `<span class="badge bg-warning text-dark"><i class="fas fa-tag me-1"></i>KM -${ADMIN_PROMO_PERCENT}%</span>`;
            }

            const priceHtml = hasPromo
                ? `<div class="text-danger fw-bold">${formatPrice(a.price)}</div><small class="text-muted text-decoration-line-through">${formatPrice(a.oldPrice)}</small>`
                : `<div class="text-danger fw-bold">${formatPrice(a.price)}</div>`;

            return `
                <tr class="${isOutOfStock ? 'table-light' : ''}">
                    <td>${idx + 1}</td>
                    <td><img src="${displayImg}" alt="${escapeAdminNotifHtml(a.name)}" class="rounded" style="width: 45px; height: 45px; object-fit: contain;" onerror="this.src='https://via.placeholder.com/45x45?text=Error'"></td>
                    <td class="fw-bold">${escapeAdminNotifHtml(a.name)}</td>
                    <td><span class="badge bg-secondary">${ACCESSORY_TYPE_LABELS[a.type] || a.type || 'Khác'}</span></td>
                    <td><span class="fw-semibold text-dark">${escapeAdminNotifHtml(brandGuess)}</span></td>
                    <td>${priceHtml}</td>
                    <td>${stockBadgeHtml}</td>
                    <td>${statusBadgeHtml}</td>
                    <td>${compatibleBadgesHtml}</td>
                    <td class="text-nowrap">
                        <button class="btn btn-sm ${hasPromo ? 'btn-success' : 'btn-outline-secondary'} me-1" onclick="toggleAccessoryPromo('${a.id || a._id}')" title="${hasPromo ? 'Đang bật Khuyến mãi -10% (Bấm để tắt về giá gốc)' : 'Bật Khuyến mãi giảm 10%'}">
                            <i class="fas fa-percent"></i>
                        </button>
                        <button class="btn btn-sm ${a.isActive !== false ? 'btn-outline-warning' : 'btn-outline-success'} me-1" onclick="toggleAccessoryActive('${a.id || a._id}', ${a.isActive === false})" title="${a.isActive !== false ? 'Đóng hiển thị trên web' : 'Mở hiển thị trên web'}">
                            <i class="fas ${a.isActive !== false ? 'fa-eye-slash' : 'fa-eye'}"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-info me-1" onclick="editAccessory('${a.id || a._id}')" title="Sửa"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteAccessory('${a.id || a._id}')" title="Xóa"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center text-danger py-4">Lỗi kết nối phụ kiện.</td></tr>';
    }
}

function previewAccessoryImage() {
    const imgUrl = document.getElementById('accessoryImage')?.value?.trim();
    const previewContainer = document.getElementById('accessoryImagePreview');
    const previewImg = document.getElementById('accessoryPreviewImg');
    const previewInfo = document.getElementById('accessoryImagePreviewInfo');
    if (!previewContainer || !previewImg) return;

    if (imgUrl) {
        previewImg.src = imgUrl;
        previewContainer.style.display = 'block';
        if (previewInfo && !previewInfo.textContent) {
            previewInfo.textContent = (imgUrl.includes('/uploads/') || imgUrl.includes('localhost:5000'))
                ? 'Ảnh đã lưu trên máy chủ'
                : 'Ảnh từ đường dẫn URL';
        }
    } else {
        previewImg.src = '';
        previewContainer.style.display = 'none';
        if (previewInfo) previewInfo.textContent = '';
    }
}

async function handleAccessoryImageUpload(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;

    const badge = document.getElementById('accessoryImageUploadBadge');
    const previewContainer = document.getElementById('accessoryImagePreview');
    const previewImg = document.getElementById('accessoryPreviewImg');
    const previewInfo = document.getElementById('accessoryImagePreviewInfo');
    const imageInput = document.getElementById('accessoryImage');

    if (previewImg && previewContainer) {
        previewImg.src = URL.createObjectURL(file);
        previewContainer.style.display = 'block';
    }

    if (badge) {
        badge.className = 'badge bg-warning text-dark';
        badge.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang tải lên server...';
    }

    try {
        const formData = new FormData();
        formData.append('image', file);

        const baseUrl = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
            ? API_CONFIG.BASE_URL
            : 'http://localhost:5000/api';
        const token = (typeof AuthService !== 'undefined' && AuthService.getAdminToken && AuthService.getAdminToken())
            || sessionStorage.getItem('admin_token')
            || localStorage.getItem('admin_token') || '';

        const headers = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`${baseUrl}/upload/single`, {
            method: 'POST',
            headers,
            body: formData
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
            throw new Error(data.message || 'Tải ảnh phụ kiện thất bại');
        }

        const uploadedUrl = (data.data && data.data.url) || data.url || (data.data && data.data.relativeUrl);
        if (imageInput) imageInput.value = uploadedUrl;

        if (badge) {
            badge.className = 'badge bg-success';
            badge.innerHTML = '<i class="fas fa-check me-1"></i>Đã lưu vào máy chủ';
        }
        if (previewInfo) {
            previewInfo.className = 'small text-success mt-1 fw-semibold';
            previewInfo.textContent = `✅ Đã lưu ảnh vĩnh viễn trên server: ${data.data?.filename || file.name}`;
        }
        showNotification('Tải ảnh phụ kiện từ máy lên máy chủ thành công!', 'success');
    } catch (err) {
        console.error('[handleAccessoryImageUpload] Error:', err);
        if (badge) {
            badge.className = 'badge bg-danger';
            badge.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i>Lỗi tải lên';
        }
        if (previewInfo) {
            previewInfo.className = 'small text-danger mt-1 fw-semibold';
            previewInfo.textContent = `Lỗi: ${err.message}`;
        }
        showNotification(err.message || 'Không thể tải ảnh phụ kiện!', 'error');
    }
}

function clearAccessoryImageUpload() {
    const fileInput = document.getElementById('accessoryImageFile');
    const imageInput = document.getElementById('accessoryImage');
    const badge = document.getElementById('accessoryImageUploadBadge');
    const previewContainer = document.getElementById('accessoryImagePreview');
    const previewImg = document.getElementById('accessoryPreviewImg');
    const previewInfo = document.getElementById('accessoryImagePreviewInfo');

    if (fileInput) fileInput.value = '';
    if (imageInput) imageInput.value = '';
    if (badge) {
        badge.className = 'badge bg-secondary';
        badge.textContent = 'Chưa chọn file';
    }
    if (previewImg) previewImg.src = '';
    if (previewContainer) previewContainer.style.display = 'none';
    if (previewInfo) previewInfo.textContent = '';
}

function showAddAccessoryModal() {
    const form = document.getElementById('accessoryForm');
    if (form) form.reset();
    const idInput = document.getElementById('accessoryId');
    if (idInput) idInput.value = '';
    if (document.getElementById('accessoryStock')) document.getElementById('accessoryStock').value = 30;
    if (document.getElementById('accessoryPromo')) document.getElementById('accessoryPromo').checked = false;
    if (document.getElementById('accessoryIsActive')) document.getElementById('accessoryIsActive').checked = true;
    const titleEl = document.getElementById('accessoryModalTitle');
    if (titleEl) titleEl.textContent = 'Thêm phụ kiện';

    clearAccessoryImageUpload();
    updateAccessoryPromoPreview();
    if (document.getElementById('accessoryCompatible')) document.getElementById('accessoryCompatible').value = '';
    syncAccessoryCompatCheckboxesFromInput();

    const modalEl = document.getElementById('accessoryModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function syncAccessoryCompatCheckboxesFromInput() {
    const val = String(document.getElementById('accessoryCompatible')?.value || '').toLowerCase();
    const isUniversal = /dùng chung|đa hãng|universal/.test(val);
    const universalCb = document.querySelector('.acc-compat-universal-cb');
    if (universalCb) universalCb.checked = isUniversal;

    document.querySelectorAll('.acc-compat-cb').forEach(cb => {
        const v = cb.value.toLowerCase();
        if (isUniversal) {
            cb.checked = false;
        } else if (v.includes('apple')) {
            cb.checked = /apple|iphone/.test(val);
        } else {
            cb.checked = val.includes(v);
        }
    });
}

function onAccessoryCompatUniversalChange(universalCb) {
    const input = document.getElementById('accessoryCompatible');
    if (!input) return;
    if (universalCb.checked) {
        document.querySelectorAll('.acc-compat-cb').forEach(cb => { cb.checked = false; });
        input.value = universalCb.value;
    } else {
        input.value = '';
    }
}

function onAccessoryCompatCheckboxChange() {
    const universalCb = document.querySelector('.acc-compat-universal-cb');
    if (universalCb) universalCb.checked = false;
    const selected = Array.from(document.querySelectorAll('.acc-compat-cb:checked')).map(cb => cb.value);
    const input = document.getElementById('accessoryCompatible');
    if (input) {
        input.value = selected.join(', ');
    }
}

function autoDetectAccessoryCompatibility() {
    const name = document.getElementById('accessoryName')?.value?.trim() || '';
    const brandInput = document.getElementById('accessoryBrand');
    const compatInput = document.getElementById('accessoryCompatible');
    const detectedBrand = inferAccessoryBrandClient(name, brandInput?.value || '');
    if (brandInput && (!brandInput.value.trim() || brandInput.value.trim().toLowerCase() === 'chính hãng')) {
        brandInput.value = detectedBrand;
    }
    if (compatInput) {
        compatInput.value = inferAccessoryCompatibilityClient(name, detectedBrand);
        syncAccessoryCompatCheckboxesFromInput();
    }
}

async function editAccessory(id) {
    try {
        const res = await ProductService.getAccessoryById(id);
        const a = res.data || res;
        if (!a) return;

        const titleEl = document.getElementById('accessoryModalTitle');
        if (titleEl) titleEl.textContent = 'Chỉnh sửa phụ kiện';

        const resolvedBrand = inferAccessoryBrandClient(a.name, a.brand);
        const rawCompat = String(a.compatible || '').trim();
        const resolvedCompat = (!rawCompat || rawCompat === 'iPhone, Samsung, Xiaomi, OPPO')
            ? inferAccessoryCompatibilityClient(a.name, resolvedBrand)
            : rawCompat;

        const hasPromo = isAdminItemOnPromo(a);
        const basePrice = getAdminItemBasePrice(a);

        if (document.getElementById('accessoryId')) document.getElementById('accessoryId').value = a.id || a._id || '';
        if (document.getElementById('accessoryName')) document.getElementById('accessoryName').value = a.name || '';
        if (document.getElementById('accessoryBrand')) document.getElementById('accessoryBrand').value = resolvedBrand;
        if (document.getElementById('accessoryPrice')) document.getElementById('accessoryPrice').value = basePrice > 0 ? basePrice : '';
        if (document.getElementById('accessoryPromo')) document.getElementById('accessoryPromo').checked = hasPromo;
        if (document.getElementById('accessoryStock')) document.getElementById('accessoryStock').value = a.stock !== undefined ? a.stock : 30;
        if (document.getElementById('accessoryIsActive')) {
            document.getElementById('accessoryIsActive').checked = a.isActive !== false && Number(a.stock || 0) > 0;
        }
        if (document.getElementById('accessoryType')) document.getElementById('accessoryType').value = a.type || 'case';
        if (document.getElementById('accessoryRating')) document.getElementById('accessoryRating').value = a.rating || 5;
        if (document.getElementById('accessoryCompatible')) document.getElementById('accessoryCompatible').value = resolvedCompat;
        syncAccessoryCompatCheckboxesFromInput();
        
        const fileInput = document.getElementById('accessoryImageFile');
        if (fileInput) fileInput.value = '';
        const badge = document.getElementById('accessoryImageUploadBadge');
        if (badge) {
            badge.className = a.image ? 'badge bg-info text-dark' : 'badge bg-secondary';
            badge.textContent = a.image ? 'Ảnh hiện tại' : 'Chưa chọn file';
        }

        if (document.getElementById('accessoryImage')) document.getElementById('accessoryImage').value = a.image || '';
        if (document.getElementById('accessoryDescription')) document.getElementById('accessoryDescription').value = a.description || '';

        previewAccessoryImage();
        updateAccessoryPromoPreview();

        const modalEl = document.getElementById('accessoryModal');
        if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
    } catch (e) {
        showNotification('Lỗi tìm phụ kiện', 'error');
    }
}

async function saveAccessory() {
    const id = document.getElementById('accessoryId')?.value;
    const name = document.getElementById('accessoryName')?.value?.trim();
    const rawBrand = document.getElementById('accessoryBrand')?.value?.trim() || '';
    const brand = inferAccessoryBrandClient(name, rawBrand);
    const basePrice = Math.round(Number(document.getElementById('accessoryPrice')?.value));
    const isPromo = Boolean(document.getElementById('accessoryPromo')?.checked);
    const price = isPromo ? Math.round(basePrice * (1 - ADMIN_PROMO_PERCENT / 100)) : basePrice;
    const oldPrice = isPromo ? basePrice : 0;
    const stock = Number(document.getElementById('accessoryStock')?.value ?? 30);
    const rating = Number(document.getElementById('accessoryRating')?.value) || 5;
    const type = document.getElementById('accessoryType')?.value || 'other';
    const compatible = document.getElementById('accessoryCompatible')?.value?.trim() || inferAccessoryCompatibilityClient(name, brand);
    let image = document.getElementById('accessoryImage')?.value?.trim();
    const fileInput = document.getElementById('accessoryImageFile');
    const description = document.getElementById('accessoryDescription')?.value?.trim() || '';

    // Tự động đóng hiển thị khi tồn kho = 0
    let isActive = stock > 0;
    const activeCheck = document.getElementById('accessoryIsActive');
    if (activeCheck) {
        isActive = activeCheck.checked && stock > 0;
    }

    if ((!image || (fileInput && fileInput.files && fileInput.files.length > 0 && !image.includes('/uploads/'))) && fileInput && fileInput.files && fileInput.files.length > 0) {
        showNotification('Đang tải ảnh phụ kiện từ máy lên máy chủ backend...', 'info');
        await handleAccessoryImageUpload({ target: fileInput });
        image = document.getElementById('accessoryImage')?.value?.trim();
    }

    if (!name || !Number.isFinite(basePrice) || basePrice <= 0 || !image) {
        showNotification('Vui lòng điền đủ Tên, Giá tiền lớn hơn 0 và chọn file Ảnh phụ kiện!', 'error');
        return;
    }

    const payload = { name, brand, basePrice, isPromo, price, oldPrice, stock, rating, type, compatible, image, description, isActive };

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
        loadAdminNotifications();
    } catch (err) {
        showNotification(err.message || 'Lỗi thao tác phụ kiện!', 'error');
    }
}

async function toggleAccessoryPromo(id) {
    try {
        const res = await ProductService.getAccessoryById(id);
        const a = res.data || res;
        if (!a) return;
        const currentlyPromo = isAdminItemOnPromo(a);
        const basePrice = getAdminItemBasePrice(a);
        const nextPromo = !currentlyPromo;
        await ProductService.updateAccessory(id, {
            basePrice,
            isPromo: nextPromo,
            price: nextPromo ? Math.round(basePrice * (1 - ADMIN_PROMO_PERCENT / 100)) : basePrice,
            oldPrice: nextPromo ? basePrice : 0
        });
        showNotification(
            nextPromo
                ? `Đã bật Khuyến mãi -${ADMIN_PROMO_PERCENT}% cho "${a.name}" (Giá bán: ${formatPrice(Math.round(basePrice * 0.9))})!`
                : `Đã tắt Khuyến mãi cho "${a.name}" (Khôi phục giá gốc: ${formatPrice(basePrice)})!`,
            'success'
        );
        loadAccessoriesTable();
    } catch (e) {
        showNotification(e.message || 'Không thể cập nhật trạng thái khuyến mãi phụ kiện!', 'error');
    }
}

async function toggleAccessoryActive(id, newActive) {
    try {
        await ProductService.updateAccessory(id, { isActive: Boolean(newActive) });
        showNotification(newActive ? 'Đã mở hiển thị phụ kiện trên website!' : 'Đã đóng hiển thị phụ kiện trên website!', 'success');
        loadAccessoriesTable();
    } catch (e) {
        showNotification(e.message || 'Không thể đổi trạng thái hiển thị!', 'error');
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

function getAllowedAdminOrderStatuses(currentStatus, paymentStatus) {
    const st = String(currentStatus || 'pending');
    const isPaid = paymentStatus === 'paid';
    if (st === 'pending') {
        return isPaid ? ['pending', 'processing'] : ['pending', 'processing', 'cancelled'];
    }
    if (st === 'processing') {
        return isPaid ? ['processing', 'shipping'] : ['processing', 'shipping', 'cancelled'];
    }
    if (st === 'shipping') {
        return ['shipping', 'completed'];
    }
    // completed & cancelled -> trạng thái kết thúc, khóa cứng
    return [st];
}

let currentOrderChannelFilter = 'all';
let cachedAdminOrders = [];

function isOnlineOrder(order) {
    const method = String(order?.paymentMethod || 'cod').toLowerCase();
    return ['banking', 'momo', 'vnpay', 'zalopay', 'card'].includes(method);
}

function updateOrderChannelFilterButtons(allCount, onlineCount, directCount) {
    const allBtn = document.getElementById('filterOrderAllBtn');
    const onlineBtn = document.getElementById('filterOrderOnlineBtn');
    const directBtn = document.getElementById('filterOrderDirectBtn');

    if (allBtn) {
        allBtn.className = currentOrderChannelFilter === 'all' ? 'btn btn-warning fw-semibold' : 'btn btn-outline-secondary fw-semibold';
        allBtn.innerHTML = `Tất cả (${allCount})`;
    }
    if (onlineBtn) {
        onlineBtn.className = currentOrderChannelFilter === 'online' ? 'btn btn-primary fw-semibold' : 'btn btn-outline-primary fw-semibold';
        onlineBtn.innerHTML = `<i class="fas fa-globe me-1"></i>Đơn hàng trực tuyến (${onlineCount})`;
    }
    if (directBtn) {
        directBtn.className = currentOrderChannelFilter === 'direct' ? 'btn btn-success fw-semibold' : 'btn btn-outline-success fw-semibold';
        directBtn.innerHTML = `<i class="fas fa-hand-holding-usd me-1"></i>Đơn hàng trực tiếp (${directCount})`;
    }
}

function filterOrderChannelType(type = 'all') {
    currentOrderChannelFilter = ['online', 'direct'].includes(type) ? type : 'all';
    const onlineCount = cachedAdminOrders.filter(isOnlineOrder).length;
    const directCount = cachedAdminOrders.length - onlineCount;
    updateOrderChannelFilterButtons(cachedAdminOrders.length, onlineCount, directCount);
    renderAdminOrdersRows();
}

function renderAdminOrdersRows() {
    const tbody = document.getElementById('ordersTable');
    if (!tbody) return;

    const filteredOrders = cachedAdminOrders.filter(o => {
        if (currentOrderChannelFilter === 'online') return isOnlineOrder(o);
        if (currentOrderChannelFilter === 'direct') return !isOnlineOrder(o);
        return true;
    });

    if (filteredOrders.length === 0) {
        const emptyLabel = currentOrderChannelFilter === 'online'
            ? 'Chưa có đơn hàng trực tuyến nào.'
            : (currentOrderChannelFilter === 'direct'
                ? 'Chưa có đơn hàng trực tiếp nào.'
                : 'Chưa có đơn hàng nào trong hệ thống.');
        tbody.innerHTML = `<tr><td colspan="9" class="text-center text-muted py-4">${emptyLabel}</td></tr>`;
        return;
    }

    const payStatusBadgeMap = {
        paid: '<span class="badge bg-success">Đã thanh toán</span>',
        refunded: '<span class="badge bg-secondary">Đã hoàn tiền</span>',
        unpaid: '<span class="badge bg-warning text-dark">Chưa thanh toán</span>'
    };

    const statusOptions = [
        { value: 'pending', label: 'Chờ xác nhận' },
        { value: 'processing', label: 'Đã xác nhận • Đang xử lý' },
        { value: 'shipping', label: 'Đang giao' },
        { value: 'completed', label: 'Hoàn thành' },
        { value: 'cancelled', label: 'Đã hủy' }
    ];

    tbody.innerHTML = filteredOrders.map(o => {
        const method = String(o.paymentMethod || 'cod').toLowerCase();
        const isOnline = isOnlineOrder(o);
        const isQr = method === 'banking' || method === 'momo';
        const orderTypeBadge = isOnline
            ? '<span class="badge bg-primary-subtle text-primary border border-primary-subtle"><i class="fas fa-globe me-1"></i>Trực tuyến</span>'
            : '<span class="badge bg-success-subtle text-success border border-success-subtle"><i class="fas fa-hand-holding-usd me-1"></i>Trực tiếp</span>';
        const payBadge = payStatusBadgeMap[o.paymentStatus || 'unpaid'] || payStatusBadgeMap.unpaid;
        const canConfirmQr = isQr && o.paymentStatus !== 'paid' && o.status !== 'cancelled';
        const allowedStatuses = getAllowedAdminOrderStatuses(o.status, o.paymentStatus);
        const isTerminal = o.status === 'completed' || o.status === 'cancelled';
        const selectTitle = o.paymentStatus === 'paid' && o.status === 'processing'
            ? 'Đơn đã thanh toán — không thể hủy trực tiếp tại đây. Mở Chi tiết (icon mắt) nếu cần Hủy & Hoàn tiền.'
            : isTerminal
                ? 'Đơn hàng đã kết thúc, không thể thay đổi trạng thái'
                : 'Chỉ cho phép chuyển trạng thái 1 chiều';

        return `
        <tr>
            <td><strong>#${o.code || o.id || o._id}</strong></td>
            <td class="fw-bold">${o.customer?.name || o.customerName || 'Khách hàng'}</td>
            <td>${o.customer?.phone || o.customerPhone || '-'}</td>
            <td class="text-danger fw-bold">${formatPrice(o.total || 0)}</td>
            <td>${orderTypeBadge}</td>
            <td>
                <div class="small fw-semibold text-uppercase">${method}</div>
                <div>${payBadge}</div>
            </td>
            <td>
                <select class="form-select form-select-sm" style="min-width: 175px;"
                        data-prev-status="${o.status}"
                        title="${selectTitle}"
                        ${isTerminal ? 'disabled' : ''}
                        onchange="updateOrderStatus('${o.id || o._id}', this.value, this)">
                    ${statusOptions.map(opt => `
                        <option value="${opt.value}"
                                ${o.status === opt.value ? 'selected' : ''}
                                ${!allowedStatuses.includes(opt.value) ? 'disabled' : ''}>
                            ${opt.label}
                        </option>
                    `).join('')}
                </select>
            </td>
            <td>${o.createdAt ? new Date(o.createdAt).toLocaleDateString('vi-VN') : 'Mới tạo'}</td>
            <td>
                <div class="d-flex gap-1">
                    ${canConfirmQr ? `
                        <button class="btn btn-sm btn-success" onclick="confirmAdminQrOrder('${o.id || o._id}')" title="Xác nhận đã nhận tiền QR & Chuyển Đã xác nhận">
                            <i class="fas fa-check-double"></i>
                        </button>
                    ` : ''}
                    <button class="btn btn-sm btn-outline-primary" onclick="viewOrder('${o.id || o._id}')" title="Xem & chỉnh sửa đơn hàng">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
    }).join('');
}

async function loadOrdersTable() {
    const tbody = document.getElementById('ordersTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="9" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await OrderService.getAll();
        const orders = (res && (res.data || res.orders || (Array.isArray(res) ? res : []))) || [];
        cachedAdminOrders = Array.isArray(orders) ? orders : [];

        const onlineCount = cachedAdminOrders.filter(isOnlineOrder).length;
        const directCount = cachedAdminOrders.length - onlineCount;
        updateOrderChannelFilterButtons(cachedAdminOrders.length, onlineCount, directCount);
        renderAdminOrdersRows();
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center text-danger py-4">Không thể kết nối danh sách đơn hàng.</td></tr>';
    }
}

async function confirmAdminQrOrder(orderId) {
    if (!window.confirm('Xác nhận đã nhận đủ tiền chuyển khoản QR và chuyển đơn hàng sang Đã xác nhận • Đang xử lý?')) return;
    try {
        await OrderService.adminConfirmPayment(orderId);
        showNotification('Đã xác nhận thanh toán QR & chuyển đơn sang Đã xác nhận • Đang xử lý!', 'success');
        loadOrdersTable();
        loadDashboard();
        loadAdminNotifications();
    } catch (err) {
        showNotification(err.message || 'Không thể xác nhận thanh toán!', 'error');
    }
}

async function confirmAdminQrOrderFromModal() {
    const id = document.getElementById('orderIndex')?.value;
    if (!id) return;
    await confirmAdminQrOrder(id);
    const modalEl = document.getElementById('orderModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
}

async function updateOrderStatus(orderId, newStatus, selectEl = null) {
    const prevStatus = selectEl?.dataset?.prevStatus || '';
    if (newStatus === 'cancelled') {
        const ok = window.confirm('Bạn có chắc chắn muốn hủy đơn hàng chưa thanh toán này? Tồn kho sẽ được hoàn lại.');
        if (!ok) {
            if (selectEl && prevStatus) selectEl.value = prevStatus;
            return;
        }
    }

    try {
        await OrderService.updateStatus(orderId, newStatus);
        showNotification('Cập nhật trạng thái đơn hàng thành công!', 'success');
        loadOrdersTable();
        loadProductsTable();
        loadDashboard();
        loadAdminNotifications();
    } catch (err) {
        if (selectEl && prevStatus) selectEl.value = prevStatus;
        showNotification(err.message || 'Cập nhật trạng thái thất bại!', 'error');
        loadOrdersTable();
    }
}

let currentAdminViewingOrder = null;

function toggleAdminRefundCancelPanel(forceHide = false) {
    const panel = document.getElementById('adminRefundCancelPanel');
    if (!panel) return;
    if (forceHide) {
        panel.classList.add('d-none');
        return;
    }
    const willShow = panel.classList.contains('d-none');
    panel.classList.toggle('d-none', !willShow);
    if (willShow) {
        const amountLabel = document.getElementById('refundCancelAmountLabel');
        if (amountLabel && currentAdminViewingOrder) {
            amountLabel.textContent = formatPrice(currentAdminViewingOrder.total || 0);
        }
        document.getElementById('refundCancelReason')?.focus();
    }
}

async function submitAdminRefundCancel() {
    const order = currentAdminViewingOrder;
    const id = order?.id || document.getElementById('orderIndex')?.value;
    if (!id) return;

    const reason = document.getElementById('refundCancelReason')?.value?.trim() || '';
    const refundTransactionRef = document.getElementById('refundTransactionRef')?.value?.trim() || '';

    if (reason.length < 5) {
        showNotification('Vui lòng nhập lý do hủy đơn (tối thiểu 5 ký tự)!', 'warning');
        document.getElementById('refundCancelReason')?.focus();
        return;
    }
    if (refundTransactionRef.length < 4) {
        showNotification('Vui lòng nhập mã giao dịch chuyển hoàn ngân hàng (tối thiểu 4 ký tự)!', 'warning');
        document.getElementById('refundTransactionRef')?.focus();
        return;
    }

    const codeLabel = order?.code || id;
    const amountLabel = formatPrice(order?.total || 0);
    const confirmed = window.confirm(
        `XÁC NHẬN HỦY & HOÀN TIỀN ĐƠN #${codeLabel}\n` +
        `• Số tiền đã hoàn: ${amountLabel}\n` +
        `• Mã GD chuyển hoàn: ${refundTransactionRef}\n` +
        `• Lý do: ${reason}\n\n` +
        `Thao tác này sẽ khóa đơn ở trạng thái Đã hủy (Đã hoàn tiền), hoàn lại tồn kho và gửi thông báo cho khách hàng. Bạn chắc chắn đã chuyển hoàn tiền thật?`
    );
    if (!confirmed) return;

    const btn = document.getElementById('btnSubmitAdminRefundCancel');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang xử lý...';
    }

    try {
        await OrderService.adminRefundCancel(id, { reason, refundTransactionRef });
        showNotification(`Đã hủy đơn #${codeLabel} & xác nhận hoàn tiền (${refundTransactionRef})!`, 'success', 6000);
        toggleAdminRefundCancelPanel(true);
        const modalEl = document.getElementById('orderModal');
        const modal = bootstrap.Modal.getInstance(modalEl);
        if (modal) modal.hide();
        loadOrdersTable();
        loadProductsTable();
        loadDashboard();
        loadAdminNotifications();
    } catch (err) {
        showNotification(err.message || 'Không thể hủy & hoàn tiền đơn hàng!', 'error', 6000);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-check-circle me-1"></i> Xác nhận Hủy &amp; Đã hoàn tiền';
        }
    }
}

async function viewOrder(orderId) {
    try {
        const res = await OrderService.getById(orderId);
        const order = res.data || res;
        if (!order) return;

        currentAdminViewingOrder = order;
        toggleAdminRefundCancelPanel(true);
        if (document.getElementById('refundCancelReason')) document.getElementById('refundCancelReason').value = '';
        if (document.getElementById('refundTransactionRef')) document.getElementById('refundTransactionRef').value = '';

        const titleEl = document.getElementById('orderModalTitle');
        if (titleEl) titleEl.textContent = `Chi tiết đơn hàng #${order.code || order.id}`;

        if (document.getElementById('orderIndex')) document.getElementById('orderIndex').value = order.id || order._id || '';
        if (document.getElementById('orderCustomerName')) document.getElementById('orderCustomerName').value = order.customer?.name || order.customerName || '';
        if (document.getElementById('orderPhone')) document.getElementById('orderPhone').value = order.customer?.phone || order.customerPhone || '';
        if (document.getElementById('orderAddress')) document.getElementById('orderAddress').value = order.customer?.address || order.customerAddress || '';

        const statusSelect = document.getElementById('orderStatus');
        const allowedStatuses = getAllowedAdminOrderStatuses(order.status, order.paymentStatus);
        const isTerminal = order.status === 'completed' || order.status === 'cancelled';
        if (statusSelect) {
            statusSelect.value = order.status || 'pending';
            statusSelect.disabled = isTerminal;
            Array.from(statusSelect.options).forEach(opt => {
                opt.disabled = !allowedStatuses.includes(opt.value);
            });
        }

        const isSettledPayment = order.paymentStatus === 'paid' || order.paymentStatus === 'refunded';
        const paySelect = document.getElementById('orderPaymentStatus');
        if (paySelect) {
            paySelect.value = order.paymentStatus || 'unpaid';
            paySelect.disabled = isSettledPayment || isTerminal;
        }
        const payLockHint = document.getElementById('orderPaymentLockHint');
        if (payLockHint) {
            payLockHint.classList.toggle('d-none', !isSettledPayment);
        }

        if (document.getElementById('orderPaymentMethodBadge')) document.getElementById('orderPaymentMethodBadge').textContent = String(order.paymentMethod || 'cod').toUpperCase();
        const confirmBtn = document.getElementById('btnAdminConfirmQrModal');
        if (confirmBtn) {
            const method = String(order.paymentMethod || '').toLowerCase();
            const showConfirm = (method === 'banking' || method === 'momo') && order.paymentStatus !== 'paid' && order.status !== 'cancelled';
            confirmBtn.classList.toggle('d-none', !showConfirm);
        }
        const refundCancelBtn = document.getElementById('btnAdminRefundCancelModal');
        if (refundCancelBtn) {
            const canRefundCancel = order.paymentStatus === 'paid' && (order.status === 'processing' || order.status === 'pending');
            refundCancelBtn.classList.toggle('d-none', !canRefundCancel);
        }

        const totalInput = document.getElementById('orderTotal');
        if (totalInput) {
            totalInput.value = Number(order.total || 0);
            totalInput.disabled = isSettledPayment || isTerminal;
        }
        if (document.getElementById('orderNote')) document.getElementById('orderNote').value = order.note || '';

        const itemsBox = document.getElementById('orderItemsDetailBox');
        if (itemsBox) {
            const items = order.items || [];
            if (items.length > 0) {
                itemsBox.innerHTML = `
                    <h6 class="fw-bold border-top pt-3 mb-2">Danh sách sản phẩm trong đơn (${items.length}):</h6>
                    <div class="table-responsive">
                        <table class="table table-sm table-bordered align-middle mb-0">
                            <thead class="table-light">
                                <tr>
                                    <th>Sản phẩm</th>
                                    <th class="text-center">SL</th>
                                    <th class="text-end">Đơn giá</th>
                                    <th class="text-end">Thành tiền</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${items.map(item => `
                                    <tr>
                                        <td>${item.name || item.productName}</td>
                                        <td class="text-center">${item.quantity || 1}</td>
                                        <td class="text-end">${formatPrice(item.price || 0)}</td>
                                        <td class="text-end fw-bold text-danger">${formatPrice((item.price || 0) * (item.quantity || 1))}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
            } else {
                itemsBox.innerHTML = '';
            }
        }

        const modalEl = document.getElementById('orderModal');
        if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
    } catch (e) {
        showNotification('Lỗi xem chi tiết đơn hàng', 'error');
    }
}

async function saveOrder() {
    const id = document.getElementById('orderIndex')?.value;
    if (!id) return;

    const customerName = document.getElementById('orderCustomerName')?.value?.trim();
    const customerPhone = document.getElementById('orderPhone')?.value?.trim();
    const customerAddress = document.getElementById('orderAddress')?.value?.trim();
    const status = document.getElementById('orderStatus')?.value || 'pending';
    const paymentStatus = document.getElementById('orderPaymentStatus')?.value || 'unpaid';
    const total = Number(document.getElementById('orderTotal')?.value || 0);
    const note = document.getElementById('orderNote')?.value?.trim() || '';

    try {
        await OrderService.update(id, { customerName, customerPhone, customerAddress, status, paymentStatus, total, note });
        showNotification('Cập nhật đơn hàng thành công!', 'success');
        const modalEl = document.getElementById('orderModal');
        const modal = bootstrap.Modal.getInstance(modalEl);
        if (modal) modal.hide();
        loadOrdersTable();
        loadProductsTable();
    } catch (e) {
        showNotification(e.message || 'Không thể cập nhật đơn hàng!', 'error');
    }
}

// ==================== 7. CUSTOMER & PERSONALIZATION ACTIVITY MANAGEMENT ====================

let currentCustomerFilterType = 'all';

function toggleCustomerExtraList(elementId, btnEl, extraCount) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const isHidden = el.style.display === 'none';
    el.style.display = isHidden ? 'block' : 'none';
    if (btnEl) {
        btnEl.innerHTML = isHidden ? 'Thu gọn &#9652;' : `Xem thêm (${extraCount}) &#9662;`;
    }
}

function filterCustomerAccountType(type) {
    currentCustomerFilterType = type || 'all';
    const allBtn = document.getElementById('filterCustomerAllBtn');
    const newBtn = document.getElementById('filterCustomerNewBtn');
    const oldBtn = document.getElementById('filterCustomerOldBtn');

    if (allBtn) allBtn.className = type === 'all' ? 'btn btn-warning fw-semibold' : 'btn btn-outline-secondary fw-semibold';
    if (newBtn) newBtn.className = type === 'new' ? 'btn btn-success fw-semibold' : 'btn btn-outline-success fw-semibold';
    if (oldBtn) oldBtn.className = type === 'old' ? 'btn btn-primary fw-semibold' : 'btn btn-outline-primary fw-semibold';

    const rows = document.querySelectorAll('#customersTable tr.customer-behavior-row');
    rows.forEach(row => {
        const rowType = row.getAttribute('data-account-type');
        if (type === 'all' || rowType === type) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

async function loadCustomersTable() {
    const tbody = document.getElementById('customersTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await CustomerService.getAll();
        const customers = (res && (res.data || res.customers || (Array.isArray(res) ? res : []))) || [];

        if (customers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Chưa có khách hàng nào.</td></tr>';
            return;
        }

        const usageShortMap = {
            gaming: '🎮 Chiến Game',
            camera: '📸 Chụp ảnh / Vlog',
            battery: '🔋 Pin trâu',
            daily: '💼 Công việc & Học tập'
        };

        let newAccountCount = 0;
        let oldAccountCount = 0;

        tbody.innerHTML = customers.map((c) => {
            const cid = c.id || c._id;
            const loginCount = Number(c.loginCount || 0);
            const isOldAccount = c.accountType === 'old' || loginCount >= 2;
            const accountType = isOldAccount ? 'old' : 'new';

            if (isOldAccount) oldAccountCount++;
            else newAccountCount++;

            // 1. Nhãn Tài khoản mới (Lần 1) vs Tài khoản cũ (Lần 2+)
            const accountBadgeHtml = isOldAccount
                ? `<div class="mt-1"><span class="badge rounded-pill" style="background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;font-weight:600;">👤 Tài khoản cũ (Lần ${loginCount})</span></div>`
                : `<div class="mt-1"><span class="badge rounded-pill" style="background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-weight:600;">🆕 Tài khoản mới (${loginCount === 1 ? 'Lần 1' : 'Lần đầu'})</span></div>`;

            // 2. Cột Sở thích khai báo (Explicit) & Tiến độ 5 câu khảo sát (X/5)
            const favBrands = Array.isArray(c.favoriteBrands) ? c.favoriteBrands : [];
            const usageNeeds = Array.isArray(c.surveyData?.usageNeeds) ? c.surveyData.usageNeeds : [];
            const prog = c.surveyProgress || {};
            const completedSteps = Number(prog.completedCount || 0);
            const resumeStep = Number(prog.resumeStep || 1);

            let surveyBadgeHtml = '';
            if (completedSteps >= 5) {
                surveyBadgeHtml = `<div class="mb-1"><span class="badge rounded-pill" style="background:#dcfce7;color:#15803d;border:1px solid #86efac;font-weight:700;">✓ Khảo sát: 5/5 (Đủ)</span></div>`;
            } else if (completedSteps > 0) {
                surveyBadgeHtml = `<div class="mb-1"><span class="badge rounded-pill" style="background:#fef3c7;color:#b45309;border:1px solid #fde68a;font-weight:700;">⏳ Khảo sát: ${completedSteps}/5 (Chưa đủ • Tiếp Câu ${resumeStep})</span></div>`;
            } else {
                surveyBadgeHtml = `<div class="mb-1"><span class="badge rounded-pill" style="background:#f1f5f9;color:#64748b;border:1px solid #e2e8f0;font-weight:600;">⚪ Khảo sát: 0/5 (Chưa làm • Mở Câu 1)</span></div>`;
            }

            let declaredHtml = `${surveyBadgeHtml}<span class="text-muted fst-italic">Chưa khai báo</span>`;
            if (favBrands.length > 0 || usageNeeds.length > 0) {
                const brandLine = favBrands.length > 0
                    ? `<div><span class="text-success fw-bold">&bull; 📱</span> <span class="fw-semibold text-dark">${favBrands.join(', ')}</span></div>`
                    : '';
                const needLine = usageNeeds.length > 0
                    ? `<div class="text-muted small mt-1">${usageNeeds.map(u => usageShortMap[u] || u).join(', ')}</div>`
                    : '';
                declaredHtml = `${surveyBadgeHtml}${brandLine}${needLine}`;
            }

            // 3. Cột Sở thích từ click (Implicit)
            const implicitBrands = Array.isArray(c.implicitBrands) ? c.implicitBrands : [];
            let implicitHtml = '<span class="text-muted fst-italic">Chưa tương tác SP nào</span>';
            if (implicitBrands.length > 0) {
                const topBrand = implicitBrands[0];
                const extraBrands = implicitBrands.slice(1);
                const extraHtml = extraBrands.length > 0
                    ? `
                        <div class="mt-1">
                            <a href="javascript:void(0)" onclick="toggleCustomerExtraList('implicit-extra-${cid}', this, ${extraBrands.length})" class="small text-primary text-decoration-none fw-semibold">
                                Xem thêm (${extraBrands.length}) &#9662;
                            </a>
                            <div id="implicit-extra-${cid}" style="display:none;border-left:2px solid #fcd34d;padding-left:8px;" class="mt-1 small text-secondary">
                                ${extraBrands.map(b => `<div class="mt-1">&bull; 📱 ${b.brand} <span class="fw-semibold" style="color:#d97706;">(${b.count} tương tác)</span></div>`).join('')}
                            </div>
                        </div>
                    `
                    : '';
                implicitHtml = `
                    <div>
                        <span style="color:#d97706;">&#9656;</span>
                        <span class="fw-semibold text-dark">📱 ${topBrand.brand}</span>
                        <span class="fw-bold" style="color:#d97706;">(${topBrand.count} tương tác)</span>
                    </div>
                    ${extraHtml}
                `;
            }

            // 4. Cột Sản phẩm quan tâm nhất
            let topProductHtml = '<span class="text-muted fst-italic">Chưa xem sản phẩm nào</span>';
            if (c.topProduct && c.topProduct.name) {
                topProductHtml = `
                    <div class="fw-bold text-dark">📱 ${c.topProduct.name}</div>
                    <div class="small fw-semibold mt-1" style="color:#d97706;">&#9656; ${c.topProduct.count} tương tác</div>
                    <a href="javascript:void(0)" onclick="viewCustomerActivity('${cid}')" class="small fw-semibold text-primary text-decoration-none d-inline-block mt-1">
                        <i class="fas fa-list-ul me-1"></i>Xem lịch sử
                    </a>
                `;
            }

            // 5. Cột AI học từ đánh giá & hành vi
            const aiBrands = Array.isArray(c.aiLearnedBrands) ? c.aiLearnedBrands : [];
            let aiLearnedHtml = '<span class="text-muted fst-italic">Chưa đủ dữ liệu</span>';
            if (aiBrands.length > 0) {
                const topAi = aiBrands[0];
                const extraAi = aiBrands.slice(1);
                const sign = topAi.score > 0 ? `+${topAi.score}` : `${topAi.score}`;
                const color = topAi.score >= 0 ? '#15803d' : '#dc2626';
                const icon = topAi.score >= 0 ? '👍' : '👎';
                const extraAiHtml = extraAi.length > 0
                    ? `
                        <div class="mt-1">
                            <a href="javascript:void(0)" onclick="toggleCustomerExtraList('ai-extra-${cid}', this, ${extraAi.length})" class="small text-primary text-decoration-none fw-semibold">
                                Xem thêm (${extraAi.length}) &#9662;
                            </a>
                            <div id="ai-extra-${cid}" style="display:none;border-left:2px solid #86efac;padding-left:8px;" class="mt-1 small">
                                ${extraAi.map(item => `<div class="mt-1 fw-semibold" style="color:${item.score >= 0 ? '#15803d' : '#dc2626'};">${item.score >= 0 ? '👍' : '👎'} ${item.brand} (${item.score > 0 ? '+' + item.score : item.score})</div>`).join('')}
                            </div>
                        </div>
                    `
                    : '';
                aiLearnedHtml = `
                    <div class="fw-bold" style="color:${color};">
                        ${icon} ${topAi.brand} <span>(${sign})</span>
                    </div>
                    ${extraAiHtml}
                `;
            }

            return `
                <tr class="customer-behavior-row" data-account-type="${accountType}">
                    <td>
                        <div class="fw-bold text-dark" style="font-size:0.95rem;">${c.name || 'Khách hàng'}</div>
                        <div class="text-muted small">ID: ${cid}</div>
                        ${accountBadgeHtml}
                    </td>
                    <td>
                        <div class="fw-semibold text-dark">${c.phone || '-'}</div>
                        <div class="text-muted small">${c.email || ''}</div>
                        ${c.address ? `<div class="text-muted small text-truncate" style="max-width:160px;" title="${c.address}">${c.address}</div>` : ''}
                    </td>
                    <td>${declaredHtml}</td>
                    <td>${implicitHtml}</td>
                    <td>${topProductHtml}</td>
                    <td>${aiLearnedHtml}</td>
                    <td class="text-end text-nowrap">
                        <button class="btn btn-sm btn-outline-primary me-1" onclick="viewCustomerActivity('${cid}')" title="Xem chi tiết khảo sát & lịch sử hành vi">
                            <i class="fas fa-chart-pie"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-info me-1" onclick="editCustomer('${cid}')" title="Sửa thông tin">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteCustomer('${cid}')" title="Xóa">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        // Cập nhật số lượng trên 3 nút lọc
        const allBtn = document.getElementById('filterCustomerAllBtn');
        const newBtn = document.getElementById('filterCustomerNewBtn');
        const oldBtn = document.getElementById('filterCustomerOldBtn');
        if (allBtn) allBtn.textContent = `Tất cả (${customers.length})`;
        if (newBtn) newBtn.textContent = `🆕 Tài khoản mới (${newAccountCount})`;
        if (oldBtn) oldBtn.textContent = `👤 Tài khoản cũ (${oldAccountCount})`;

        if (currentCustomerFilterType !== 'all') {
            filterCustomerAccountType(currentCustomerFilterType);
        }
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Chưa có danh sách khách hàng.</td></tr>';
    }
}

function showAddCustomerModal() {
    const form = document.getElementById('customerForm');
    if (form) form.reset();
    if (document.getElementById('customerId')) document.getElementById('customerId').value = '';
    const titleEl = document.getElementById('customerModalTitle');
    if (titleEl) titleEl.textContent = 'Thêm khách hàng mới';

    const modalEl = document.getElementById('customerModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

async function editCustomer(id) {
    try {
        const res = await CustomerService.getById(id);
        const c = res.data || res;
        if (!c) return;

        const titleEl = document.getElementById('customerModalTitle');
        if (titleEl) titleEl.textContent = 'Chỉnh sửa thông tin khách hàng';

        if (document.getElementById('customerId')) document.getElementById('customerId').value = c.id || c._id || '';
        if (document.getElementById('customerName')) document.getElementById('customerName').value = c.name || '';
        if (document.getElementById('customerEmail')) document.getElementById('customerEmail').value = c.email || '';
        if (document.getElementById('customerPhone')) document.getElementById('customerPhone').value = c.phone || '';
        if (document.getElementById('customerAddress')) document.getElementById('customerAddress').value = c.address || '';

        const modalEl = document.getElementById('customerModal');
        if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
    } catch (e) {
        showNotification('Không thể tải thông tin khách hàng', 'error');
    }
}

async function saveCustomer() {
    const id = document.getElementById('customerId')?.value;
    const name = document.getElementById('customerName')?.value?.trim();
    const email = document.getElementById('customerEmail')?.value?.trim();
    const phone = document.getElementById('customerPhone')?.value?.trim();
    const address = document.getElementById('customerAddress')?.value?.trim();

    if (!name || !phone) {
        showNotification('Vui lòng nhập đầy đủ Họ tên và Số điện thoại!', 'error');
        return;
    }

    try {
        if (id) {
            await CustomerService.update(id, { name, email, phone, address });
            showNotification('Cập nhật thông tin khách hàng thành công!', 'success');
        } else {
            await CustomerService.create({ name, email, phone, address });
            showNotification('Thêm khách hàng mới thành công!', 'success');
        }

        const modalEl = document.getElementById('customerModal');
        const modal = bootstrap.Modal.getInstance(modalEl);
        if (modal) modal.hide();

        loadCustomersTable();
    } catch (e) {
        showNotification(e.message || 'Lưu khách hàng thất bại!', 'error');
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

/**
 * Xem toàn bộ dữ liệu khách hàng đã chọn trong Khảo sát 6 câu hỏi, Lịch sử click xem SP, Thả tim & Mua hàng
 */
async function viewCustomerActivity(customerId) {
    const modalEl = document.getElementById('customerActivityModal');
    const bodyEl = document.getElementById('customerActivityModalBody');
    const titleEl = document.getElementById('customerActivityModalTitle');
    if (!modalEl || !bodyEl) return;

    bodyEl.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-primary" role="status"></div></div>';
    bootstrap.Modal.getOrCreateInstance(modalEl).show();

    try {
        const res = await CustomerService.getById(customerId);
        const data = res.data || res || {};

        if (titleEl) {
            titleEl.innerHTML = `<i class="fas fa-user-check me-2"></i>Hồ sơ Khảo sát & Hành vi: ${data.name || 'Khách hàng'} (${data.phone || data.email || ''})`;
        }

        const pref = data.preference || {};
        const favBrands = Array.isArray(pref.favoriteBrands) ? pref.favoriteBrands : [];
        const survey = pref.surveyData || {};
        const wishlist = Array.isArray(data.wishlist) ? data.wishlist : [];
        const history = Array.isArray(data.browsingHistory) ? data.browsingHistory : [];
        const orders = Array.isArray(data.orders) ? data.orders : [];
        const reviews = Array.isArray(data.reviews) ? data.reviews : [];

        const usageMap = {
            gaming: '🎮 Chiến Game mượt',
            camera: '📸 Chụp ảnh / Quay Vlog',
            battery: '🔋 Pin trâu & Sạc nhanh',
            daily: '💼 Công việc & Học tập'
        };
        const ramMap = {
            basic: 'Cơ bản (RAM 6-8GB / Bộ nhớ 128GB)',
            standard: 'Tiêu chuẩn (RAM 8-12GB / Bộ nhớ 256GB)',
            high: 'Cao cấp (RAM 12-16GB / Bộ nhớ 512GB - 1TB)'
        };
        const screenMap = {
            large: '📱 Màn hình lớn (6.7" - 6.8")',
            compact: '✋ Nhỏ gọn dễ cầm (6.1" - 6.4")',
            foldable: '🦋 Màn hình gập thời thượng'
        };

        const budgetText = (Number(pref.minBudget) > 0 || Number(pref.maxBudget) > 0)
            ? `${formatPrice(pref.minBudget || 0)} - ${Number(pref.maxBudget) >= 90000000 ? 'Trên 25.000.000 ₫' : formatPrice(pref.maxBudget)}`
            : (survey.budgetSelected ? 'Linh hoạt mọi mức giá' : 'Chưa chọn ngân sách');

        const prog = data.surveyProgress || {};
        const doneCount = Number(prog.completedCount || 0);
        const nextStep = Number(prog.resumeStep || 1);
        const modalSurveyBadge = doneCount >= 5
            ? `<span class="badge bg-success ms-2">✓ Đã hoàn thành: 5/5 câu (Đủ)</span>`
            : `<span class="badge bg-warning text-dark ms-2">⏳ Tiến độ: ${doneCount}/5 câu (Chưa đủ • Lần đăng nhập tới mở Câu ${nextStep})</span>`;

        bodyEl.innerHTML = `
            <!-- 1. KẾT QUẢ KHẢO SÁT SỞ THÍCH (user_preferences) -->
            <div class="card border-0 shadow-sm mb-4">
                <div class="card-header bg-light fw-bold d-flex align-items-center justify-content-between flex-wrap">
                    <span><i class="fas fa-poll-h text-primary me-2"></i>1. Kết quả Form Khảo sát Sở thích (Bảng <code>user_preferences</code>)</span>
                    ${modalSurveyBadge}
                </div>
                <div class="card-body">
                    <div class="row g-3">
                        <div class="col-md-4">
                            <div class="p-2 border rounded bg-white h-100">
                                <small class="text-muted d-block">Hãng điện thoại yêu thích:</small>
                                <div class="fw-bold mt-1">
                                    ${favBrands.length > 0 ? favBrands.map(b => `<span class="badge bg-primary me-1">${b}</span>`).join('') : '<span class="text-muted">Chưa chọn hãng</span>'}
                                </div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="p-2 border rounded bg-white h-100">
                                <small class="text-muted d-block">Khoảng ngân sách:</small>
                                <div class="fw-bold text-danger mt-1">${budgetText}</div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="p-2 border rounded bg-white h-100">
                                <small class="text-muted d-block">Nhu cầu sử dụng chính:</small>
                                <div class="fw-bold mt-1">
                                    ${Array.isArray(survey.usageNeeds) && survey.usageNeeds.length > 0
                                        ? survey.usageNeeds.map(u => `<span class="badge bg-info text-dark me-1">${usageMap[u] || u}</span>`).join('')
                                        : '<span class="text-muted">Chưa chọn</span>'}
                                </div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="p-2 border rounded bg-white h-100">
                                <small class="text-muted d-block">Cấu hình RAM & Bộ nhớ:</small>
                                <div class="fw-semibold mt-1">${ramMap[survey.ramStorageLevel] || 'Chưa chọn'}</div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="p-2 border rounded bg-white h-100">
                                <small class="text-muted d-block">Kiểu dáng màn hình:</small>
                                <div class="fw-semibold mt-1">${screenMap[survey.screenPreference] || 'Chưa chọn'}</div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="p-2 border rounded bg-white h-100">
                                <small class="text-muted d-block">Phụ kiện quan tâm & Ưu đãi:</small>
                                <div class="fw-semibold mt-1">
                                    ${Array.isArray(survey.accessoryTypes) && survey.accessoryTypes.length > 0
                                        ? survey.accessoryTypes.map(t => `<span class="badge bg-secondary me-1">${ACCESSORY_TYPE_LABELS[t] || t}</span>`).join('')
                                        : '<span class="text-muted">Không chọn PK</span>'}
                                    ${survey.prioritizeDiscount ? '<span class="badge bg-warning text-dark ms-1">Ưu tiên giảm giá</span>' : ''}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="row g-4">
                <!-- 2. LỊCH SỬ CLICK XEM SẢN PHẨM (user_browsing_history) -->
                <div class="col-lg-6">
                    <div class="card border-0 shadow-sm h-100">
                        <div class="card-header bg-light fw-bold d-flex justify-content-between align-items-center">
                            <span><i class="fas fa-eye text-info me-2"></i>2. Sản phẩm đã Click Xem (${history.length})</span>
                            <small class="text-muted">Bảng <code>user_browsing_history</code></small>
                        </div>
                        <div class="card-body p-0">
                            ${history.length === 0
                                ? '<div class="text-center text-muted py-4">Khách hàng chưa click xem sản phẩm nào.</div>'
                                : `<div class="table-responsive"><table class="table table-sm table-hover align-middle mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th>Sản phẩm</th>
                                            <th>Hãng</th>
                                            <th class="text-center">Số lần click</th>
                                            <th class="text-center">Thời gian xem</th>
                                            <th>Lần xem cuối</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${history.map(h => {
                                            const clickCount = Number(h.viewCount || 0);
                                            const dwellSec = Number(h.dwellSeconds || 0);
                                            const dwellText = dwellSec >= 60
                                                ? `${Math.floor(dwellSec / 60)}p ${dwellSec % 60}s`
                                                : `${dwellSec} giây`;
                                            return `
                                            <tr>
                                                <td class="fw-semibold">${h.name || 'Sản phẩm'}</td>
                                                <td><span class="badge bg-secondary">${h.brand || '-'}</span></td>
                                                <td class="text-center">
                                                    <span class="badge ${clickCount >= 3 ? 'bg-success' : 'bg-light text-dark border'}">${clickCount} lần</span>
                                                </td>
                                                <td class="text-center">
                                                    <span class="badge ${dwellSec >= 50 ? 'bg-success' : 'bg-light text-dark border'}">${dwellText}</span>
                                                </td>
                                                <td><small class="text-muted">${h.lastViewedAt ? new Date(h.lastViewedAt).toLocaleString('vi-VN') : '-'}</small></td>
                                            </tr>`;
                                        }).join('')}
                                    </tbody>
                                </table></div>`
                            }
                        </div>
                    </div>
                </div>

                <!-- 3. SẢN PHẨM ĐÃ YÊU THÍCH / THẢ TIM (user_wishlists) -->
                <div class="col-lg-6">
                    <div class="card border-0 shadow-sm h-100">
                        <div class="card-header bg-light fw-bold d-flex justify-content-between align-items-center">
                            <span><i class="fas fa-heart text-danger me-2"></i>3. Sản phẩm đã Thả tim ❤️ (${wishlist.length})</span>
                            <small class="text-muted">Bảng <code>user_wishlists</code></small>
                        </div>
                        <div class="card-body p-0">
                            ${wishlist.length === 0
                                ? '<div class="text-center text-muted py-4">Khách hàng chưa thả tim sản phẩm nào.</div>'
                                : `<div class="table-responsive"><table class="table table-sm table-hover align-middle mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th>Hình</th>
                                            <th>Tên sản phẩm</th>
                                            <th>Hãng</th>
                                            <th class="text-end">Giá</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${wishlist.map(w => `
                                            <tr>
                                                <td><img src="${w.image}" alt="${w.name}" style="width:36px;height:36px;object-fit:contain;"></td>
                                                <td class="fw-semibold">${w.name}</td>
                                                <td><span class="badge bg-secondary">${w.brand || '-'}</span></td>
                                                <td class="text-end text-danger fw-bold">${formatPrice(w.price)}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table></div>`
                            }
                        </div>
                    </div>
                </div>

                <!-- 4. ĐƠN HÀNG ĐÃ MUA & ĐÁNH GIÁ SAO -->
                <div class="col-12">
                    <div class="card border-0 shadow-sm">
                        <div class="card-header bg-light fw-bold d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <span>
                                <i class="fas fa-shopping-bag text-success me-2"></i>4. Lịch sử Mua hàng (${orders.length} đơn) & Đánh giá (${reviews.length} đánh giá)
                            </span>
                            <span class="small fw-normal text-muted">
                                Hợp lệ: <strong class="text-success">${orders.filter(o => o.status !== 'cancelled').length}</strong> •
                                Đã hủy: <strong class="text-danger">${orders.filter(o => o.status === 'cancelled').length}</strong>
                            </span>
                        </div>
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-6 border-end">
                                    <h6 class="fw-bold mb-2">Sản phẩm đã đặt mua:</h6>
                                    ${orders.length === 0
                                        ? '<p class="text-muted small mb-0">Chưa có đơn hàng nào.</p>'
                                        : `<ul class="list-group list-group-flush small">
                                            ${orders.map(o => {
                                                const stBadgeMap = {
                                                    completed: { label: 'Hoàn thành', cls: 'bg-success' },
                                                    shipping: { label: 'Đang giao', cls: 'bg-primary' },
                                                    processing: { label: 'Đã xác nhận • Đang xử lý', cls: 'bg-info text-dark' },
                                                    pending: { label: 'Chờ xác nhận', cls: 'bg-warning text-dark' },
                                                    cancelled: { label: 'Đã hủy (Không tính vào CF)', cls: 'bg-danger' }
                                                };
                                                const stInfo = stBadgeMap[o.status] || { label: o.status || 'Chờ xác nhận', cls: 'bg-secondary' };
                                                const isCancelled = o.status === 'cancelled';
                                                return `
                                                <li class="list-group-item px-0 d-flex justify-content-between align-items-center gap-2 ${isCancelled ? 'opacity-75' : ''}">
                                                    <div class="${isCancelled ? 'text-decoration-line-through text-muted' : ''}">
                                                        <strong>#${o.code || o.id}</strong>:
                                                        ${(o.items || []).map(i => `${i.name || i.productName} (x${i.quantity || 1})`).join(', ')}
                                                    </div>
                                                    <div class="d-flex align-items-center gap-2 flex-shrink-0">
                                                        <span class="badge ${stInfo.cls}" style="font-size: 10px;">${stInfo.label}</span>
                                                        <span class="text-danger fw-bold">${formatPrice(o.total || 0)}</span>
                                                    </div>
                                                </li>
                                                `;
                                            }).join('')}
                                        </ul>`
                                    }
                                </div>
                                <div class="col-md-6">
                                    <h6 class="fw-bold mb-2">Đánh giá sao của khách hàng:</h6>
                                    ${reviews.length === 0
                                        ? '<p class="text-muted small mb-0">Chưa gửi đánh giá nào.</p>'
                                        : `<ul class="list-group list-group-flush small">
                                            ${reviews.map(r => `
                                                <li class="list-group-item px-0">
                                                    <div class="d-flex justify-content-between">
                                                        <strong>${r.product?.name || 'Sản phẩm #' + r.productId}</strong>
                                                        <span class="text-warning">${'★'.repeat(Number(r.rating || 5))} (${r.rating}/5)</span>
                                                    </div>
                                                    <div class="text-muted">${r.comment || ''}</div>
                                                </li>
                                            `).join('')}
                                        </ul>`
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } catch (err) {
        bodyEl.innerHTML = `<div class="alert alert-danger">Không thể tải hồ sơ hành vi khách hàng: ${err.message || 'Lỗi kết nối'}</div>`;
    }
}

// ==================== 8. REVIEW MANAGEMENT ====================

async function loadReviewsTable() {
    const tbody = document.getElementById('reviewsTable');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></td></tr>';

    try {
        const res = await ReviewService.getAll();
        const reviews = (res && (res.data || res.reviews || (Array.isArray(res) ? res : []))) || [];

        const pendingCount = reviews.filter(r => r.status === 'pending').length;
        const approvedCount = reviews.filter(r => r.status === 'approved').length;
        if (document.getElementById('pendingReviewsCount')) document.getElementById('pendingReviewsCount').textContent = pendingCount;
        if (document.getElementById('approvedReviewsCount')) document.getElementById('approvedReviewsCount').textContent = approvedCount;

        if (reviews.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">Chưa có đánh giá nào.</td></tr>';
            return;
        }

        tbody.innerHTML = reviews.map((r, i) => `
            <tr>
                <td>${i + 1}</td>
                <td class="fw-bold">${r.name || 'Khách hàng'}</td>
                <td>${r.product?.name || r.productName || 'Sản phẩm #' + (r.productId || '')}</td>
                <td>${renderStars(r.rating || 5)}</td>
                <td>${r.comment || ''}</td>
                <td>${r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : '-'}</td>
                <td><span class="badge bg-${r.status === 'approved' ? 'success' : 'warning text-dark'}">${r.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'}</span></td>
                <td>
                    ${r.status !== 'approved' ? `<button class="btn btn-sm btn-success me-1" onclick="approveReview('${r.id || r._id}')" title="Duyệt"><i class="fas fa-check"></i></button>` : ''}
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteReview('${r.id || r._id}')" title="Xóa"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">Chưa có đánh giá nào.</td></tr>';
    }
}

async function approveReview(id) {
    try {
        await ReviewService.updateStatus(id, 'approved');
        showNotification('Đã duyệt đánh giá!', 'success');
        loadReviewsTable();
        loadAdminNotifications();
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
            loadAdminNotifications();
        } catch (e) {
            showNotification('Lỗi xóa đánh giá', 'error');
        }
    }
}

// ==================== 9. BANNERS, CATEGORIES, BRANDS, PAYMENTS & VOUCHERS ====================

// --- 9.1 BANNERS ---
async function loadBannersSection() {
    const container = document.getElementById('bannersContainer');
    if (!container) return;

    await syncAdminCatalogFromSettings();
    const banners = adminCatalogState.banners || [];

    if (banners.length === 0) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-4">Chưa có banner nào</div>';
        return;
    }

    container.innerHTML = banners.map((b, idx) => `
        <div class="col-md-6">
            <div class="card shadow-sm border-0 h-100">
                <div class="p-3 text-center bg-light">
                    <img src="${resolveAdminImageUrl(b.image)}" alt="${b.title}" class="img-fluid rounded" style="max-height: 160px; object-fit: contain;">
                </div>
                <div class="card-body d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="fw-bold mb-1">${b.title}</h6>
                        <span class="badge bg-${b.active ? 'success' : 'secondary'}">${b.active ? 'Đang hiển thị' : 'Đang ẩn'}</span>
                    </div>
                    <div>
                        <button class="btn btn-sm btn-outline-info me-1" onclick="editBanner(${idx})"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteBanner(${idx})"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function resolveAdminImageUrl(rawUrl) {
    const clean = String(rawUrl || '').trim();
    if (!clean) return '';
    if (/^(https?:|data:|blob:)/i.test(clean)) return clean;
    if (clean.startsWith('/uploads/')) {
        const apiBase = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
            ? API_CONFIG.BASE_URL
            : 'http://localhost:5000/api';
        return `${apiBase.replace(/\/api\/?$/i, '')}${clean}`;
    }
    if (clean.startsWith('../')) return clean;
    return `../${clean.replace(/^\.\//, '')}`;
}

async function uploadImageFileToServer(file) {
    if (!file) throw new Error('Vui lòng chọn file hình ảnh');
    if (file.size > 5 * 1024 * 1024) {
        throw new Error('Dung lượng ảnh vượt quá giới hạn 5MB');
    }

    const formData = new FormData();
    formData.append('image', file);

    const baseUrl = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
        ? API_CONFIG.BASE_URL
        : 'http://localhost:5000/api';
    const token = (typeof AuthService !== 'undefined' && AuthService.getAdminToken && AuthService.getAdminToken())
        || sessionStorage.getItem('admin_token')
        || localStorage.getItem('admin_token') || '';

    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}/upload/single`, {
        method: 'POST',
        headers,
        body: formData
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
        throw new Error(data.message || 'Tải ảnh lên máy chủ thất bại');
    }

    return (data.data && data.data.url) || data.url || (data.data && data.data.relativeUrl) || '';
}

function updateBannerImagePreview(rawUrl) {
    const wrap = document.getElementById('bannerImagePreviewWrap');
    const img = document.getElementById('bannerImagePreview');
    if (!wrap || !img) return;
    const resolved = resolveAdminImageUrl(rawUrl);
    if (resolved) {
        img.src = resolved;
        wrap.classList.remove('d-none');
    } else {
        img.src = '';
        wrap.classList.add('d-none');
    }
}

async function handleBannerImageUpload(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;

    const badge = document.getElementById('bannerUploadBadge');
    const urlInput = document.getElementById('bannerImage');
    const wrap = document.getElementById('bannerImagePreviewWrap');
    const img = document.getElementById('bannerImagePreview');

    if (img && wrap) {
        img.src = URL.createObjectURL(file);
        wrap.classList.remove('d-none');
    }
    if (badge) {
        badge.className = 'badge bg-warning text-dark';
        badge.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang tải ảnh lên máy chủ...';
    }

    try {
        const uploadedUrl = await uploadImageFileToServer(file);
        if (urlInput) urlInput.value = uploadedUrl;
        updateBannerImagePreview(uploadedUrl);
        if (badge) {
            badge.className = 'badge bg-success';
            badge.innerHTML = '<i class="fas fa-check me-1"></i>Đã tải ảnh Banner lên máy chủ thành công';
        }
        showNotification('Tải ảnh Banner từ máy lên máy chủ thành công!', 'success');
    } catch (err) {
        if (badge) {
            badge.className = 'badge bg-danger';
            badge.innerHTML = `<i class="fas fa-exclamation-triangle me-1"></i>${err.message || 'Lỗi tải ảnh'}`;
        }
        showNotification(err.message || 'Không thể tải ảnh Banner lên máy chủ!', 'error');
    }
}

function showAddBannerModal() {
    const form = document.getElementById('bannerForm');
    if (form) form.reset();
    if (document.getElementById('bannerIndex')) document.getElementById('bannerIndex').value = '';
    if (document.getElementById('bannerModalTitle')) document.getElementById('bannerModalTitle').textContent = 'Thêm Banner';
    const fileInput = document.getElementById('bannerImageFile');
    if (fileInput) fileInput.value = '';
    const badge = document.getElementById('bannerUploadBadge');
    if (badge) {
        badge.className = 'badge bg-secondary-subtle text-secondary';
        badge.textContent = 'Chọn ảnh từ máy (PNG, JPG, WEBP, GIF, SVG) hoặc dán URL bên dưới';
    }
    updateBannerImagePreview('');
    const modalEl = document.getElementById('bannerModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function editBanner(idx) {
    const b = adminCatalogState.banners[idx];
    if (!b) return;
    if (document.getElementById('bannerModalTitle')) document.getElementById('bannerModalTitle').textContent = 'Chỉnh sửa Banner';
    if (document.getElementById('bannerIndex')) document.getElementById('bannerIndex').value = String(idx);
    if (document.getElementById('bannerTitle')) document.getElementById('bannerTitle').value = b.title || '';
    if (document.getElementById('bannerImage')) document.getElementById('bannerImage').value = b.image || '';
    if (document.getElementById('bannerLink')) document.getElementById('bannerLink').value = b.link || '';
    if (document.getElementById('bannerActive')) document.getElementById('bannerActive').checked = !!b.active;
    const fileInput = document.getElementById('bannerImageFile');
    if (fileInput) fileInput.value = '';
    const badge = document.getElementById('bannerUploadBadge');
    if (badge) {
        badge.className = 'badge bg-secondary-subtle text-secondary';
        badge.textContent = 'Chọn ảnh mới từ máy hoặc chỉnh sửa URL bên dưới';
    }
    updateBannerImagePreview(b.image || '');
    const modalEl = document.getElementById('bannerModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

async function saveBanner() {
    const idxRaw = document.getElementById('bannerIndex')?.value;
    const title = document.getElementById('bannerTitle')?.value?.trim();
    const image = document.getElementById('bannerImage')?.value?.trim();
    const link = document.getElementById('bannerLink')?.value?.trim() || '';
    const active = document.getElementById('bannerActive')?.checked ?? true;

    if (!title || !image) {
        showNotification('Vui lòng nhập Tiêu đề và URL hình ảnh Banner!', 'error');
        return;
    }

    if (idxRaw !== '' && idxRaw !== undefined) {
        adminCatalogState.banners[Number(idxRaw)] = { title, image, link, active };
    } else {
        adminCatalogState.banners.push({ title, image, link, active });
    }

    await persistAdminCatalogKey('admin_banners', adminCatalogState.banners);
    const modalEl = document.getElementById('bannerModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    showNotification('Đã lưu Banner thành công!', 'success');
    loadBannersSection();
}

async function deleteBanner(idx) {
    if (confirm('Bạn có chắc muốn xóa banner này?')) {
        adminCatalogState.banners.splice(idx, 1);
        await persistAdminCatalogKey('admin_banners', adminCatalogState.banners);
        showNotification('Đã xóa Banner!', 'success');
        loadBannersSection();
    }
}

// --- 9.2 CATEGORIES ---
async function loadCategoriesTable() {
    const tbody = document.getElementById('categoriesTable');
    if (!tbody) return;

    await syncAdminCatalogFromSettings();
    const [prodRes, accRes] = await Promise.all([
        ProductService.getAll({ limit: 100 }).catch(() => ({ data: [] })),
        ProductService.getAllAccessories().catch(() => ({ data: [] }))
    ]);
    const phonesCount = ((prodRes && (prodRes.data || prodRes.products || prodRes)) || []).length;
    const accCount = ((accRes && (accRes.data || accRes.accessories || accRes)) || []).length;

    const categories = adminCatalogState.categories || [];
    if (categories.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Chưa có danh mục nào</td></tr>';
        return;
    }

    tbody.innerHTML = categories.map((c, idx) => {
        const count = c.slug === 'phone' ? phonesCount : c.slug === 'accessory' ? accCount : 0;
        return `
            <tr>
                <td>${idx + 1}</td>
                <td><i class="fas ${c.icon || 'fa-folder'} text-primary fs-5"></i></td>
                <td class="fw-bold">${c.name}</td>
                <td><code>${c.slug}</code></td>
                <td>${c.description || '-'}</td>
                <td><span class="badge bg-info text-dark">${count} SP</span></td>
                <td><span class="badge bg-${c.active ? 'success' : 'secondary'}">${c.active ? 'Hoạt động' : 'Ẩn'}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-info me-1" onclick="editCategory(${idx})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteCategory(${idx})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
}

function showAddCategoryModal() {
    const form = document.getElementById('categoryForm');
    if (form) form.reset();
    if (document.getElementById('categoryIndex')) document.getElementById('categoryIndex').value = '';
    if (document.getElementById('categoryModalTitle')) document.getElementById('categoryModalTitle').textContent = 'Thêm danh mục';
    const modalEl = document.getElementById('categoryModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function editCategory(idx) {
    const c = adminCatalogState.categories[idx];
    if (!c) return;
    if (document.getElementById('categoryModalTitle')) document.getElementById('categoryModalTitle').textContent = 'Chỉnh sửa danh mục';
    if (document.getElementById('categoryIndex')) document.getElementById('categoryIndex').value = String(idx);
    if (document.getElementById('categoryName')) document.getElementById('categoryName').value = c.name || '';
    if (document.getElementById('categorySlug')) document.getElementById('categorySlug').value = c.slug || '';
    if (document.getElementById('categoryIcon')) document.getElementById('categoryIcon').value = c.icon || '';
    if (document.getElementById('categoryDescription')) document.getElementById('categoryDescription').value = c.description || '';
    if (document.getElementById('categoryActive')) document.getElementById('categoryActive').checked = !!c.active;
    const modalEl = document.getElementById('categoryModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

async function saveCategory() {
    const idxRaw = document.getElementById('categoryIndex')?.value;
    const name = document.getElementById('categoryName')?.value?.trim();
    const slug = document.getElementById('categorySlug')?.value?.trim();
    const icon = document.getElementById('categoryIcon')?.value?.trim() || 'fa-mobile-alt';
    const description = document.getElementById('categoryDescription')?.value?.trim() || '';
    const active = document.getElementById('categoryActive')?.checked ?? true;

    if (!name || !slug) {
        showNotification('Vui lòng nhập Tên danh mục và Slug!', 'error');
        return;
    }

    if (idxRaw !== '' && idxRaw !== undefined) {
        adminCatalogState.categories[Number(idxRaw)] = { name, slug, icon, description, active };
    } else {
        adminCatalogState.categories.push({ name, slug, icon, description, active });
    }

    await persistAdminCatalogKey('admin_categories', adminCatalogState.categories);
    const modalEl = document.getElementById('categoryModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    showNotification('Đã lưu danh mục thành công!', 'success');
    loadCategoriesTable();
}

async function deleteCategory(idx) {
    if (confirm('Bạn có chắc muốn xóa danh mục này?')) {
        adminCatalogState.categories.splice(idx, 1);
        await persistAdminCatalogKey('admin_categories', adminCatalogState.categories);
        showNotification('Đã xóa danh mục!', 'success');
        loadCategoriesTable();
    }
}

// --- 9.3 BRANDS ---
async function loadBrandsTable() {
    const tbody = document.getElementById('brandsTable');
    if (!tbody) return;

    await syncAdminCatalogFromSettings();
    const prodRes = await ProductService.getAll({ limit: 100 }).catch(() => ({ data: [] }));
    const products = (prodRes && (prodRes.data || prodRes.products || prodRes)) || [];

    const brandCounts = {};
    products.forEach(p => {
        const b = (p.brand || '').toLowerCase();
        brandCounts[b] = (brandCounts[b] || 0) + 1;
    });

    const brands = adminCatalogState.brands || [];
    if (brands.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Chưa có thương hiệu nào</td></tr>';
        return;
    }

    tbody.innerHTML = brands.map((b, idx) => {
        const count = brandCounts[(b.name || '').toLowerCase()] || 0;
        return `
            <tr>
                <td>${idx + 1}</td>
                <td>
                    ${b.logo ? `<img src="${b.logo}" alt="${b.name}" style="height: 28px; max-width: 70px; object-fit: contain;">` : '<i class="fas fa-tag text-secondary"></i>'}
                </td>
                <td class="fw-bold">${b.name}</td>
                <td>${b.description || '-'}</td>
                <td><span class="badge bg-primary">${count} máy</span></td>
                <td><span class="badge bg-${b.active ? 'success' : 'secondary'}">${b.active ? 'Hoạt động' : 'Ẩn'}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-info me-1" onclick="editBrand(${idx})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteBrand(${idx})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
}

function showAddBrandModal() {
    const form = document.getElementById('brandForm');
    if (form) form.reset();
    if (document.getElementById('brandIndex')) document.getElementById('brandIndex').value = '';
    if (document.getElementById('brandModalTitle')) document.getElementById('brandModalTitle').textContent = 'Thêm thương hiệu';
    const modalEl = document.getElementById('brandModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function editBrand(idx) {
    const b = adminCatalogState.brands[idx];
    if (!b) return;
    if (document.getElementById('brandModalTitle')) document.getElementById('brandModalTitle').textContent = 'Chỉnh sửa thương hiệu';
    if (document.getElementById('brandIndex')) document.getElementById('brandIndex').value = String(idx);
    if (document.getElementById('brandName')) document.getElementById('brandName').value = b.name || '';
    if (document.getElementById('brandLogo')) document.getElementById('brandLogo').value = b.logo || '';
    if (document.getElementById('brandDescription')) document.getElementById('brandDescription').value = b.description || '';
    if (document.getElementById('brandActive')) document.getElementById('brandActive').checked = !!b.active;
    const modalEl = document.getElementById('brandModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

async function saveBrand() {
    const idxRaw = document.getElementById('brandIndex')?.value;
    const name = document.getElementById('brandName')?.value?.trim();
    const logo = document.getElementById('brandLogo')?.value?.trim() || '';
    const description = document.getElementById('brandDescription')?.value?.trim() || '';
    const active = document.getElementById('brandActive')?.checked ?? true;

    if (!name) {
        showNotification('Vui lòng nhập Tên thương hiệu!', 'error');
        return;
    }

    if (idxRaw !== '' && idxRaw !== undefined) {
        adminCatalogState.brands[Number(idxRaw)] = { name, logo, description, active };
    } else {
        adminCatalogState.brands.push({ name, logo, description, active });
    }

    await persistAdminCatalogKey('admin_brands', adminCatalogState.brands);
    const modalEl = document.getElementById('brandModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    showNotification('Đã lưu thương hiệu thành công!', 'success');
    loadBrandsTable();
}

async function deleteBrand(idx) {
    if (confirm('Bạn có chắc muốn xóa thương hiệu này?')) {
        adminCatalogState.brands.splice(idx, 1);
        await persistAdminCatalogKey('admin_brands', adminCatalogState.brands);
        showNotification('Đã xóa thương hiệu!', 'success');
        loadBrandsTable();
    }
}

// --- 9.4 PAYMENTS ---
async function loadPaymentsTable() {
    const tbody = document.getElementById('paymentsTable');
    if (!tbody) return;

    await syncAdminCatalogFromSettings();
    const payments = adminCatalogState.payments || [];

    if (payments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Chưa có phương thức thanh toán nào</td></tr>';
        return;
    }

    tbody.innerHTML = payments.map((p, idx) => `
        <tr>
            <td>${idx + 1}</td>
            <td>${p.logo ? `<img src="${p.logo}" alt="${p.name}" style="height: 28px;">` : '<i class="fas fa-credit-card text-primary fs-5"></i>'}</td>
            <td class="fw-bold">${p.name}</td>
            <td>${p.description || '-'}</td>
            <td>${Number(p.fee || 0)}%</td>
            <td><span class="badge bg-${p.active ? 'success' : 'secondary'}">${p.active ? 'Kích hoạt' : 'Tạm ngưng'}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-info me-1" onclick="editPayment(${idx})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-outline-danger" onclick="deletePayment(${idx})"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function showAddPaymentModal() {
    const form = document.getElementById('paymentForm');
    if (form) form.reset();
    if (document.getElementById('paymentIndex')) document.getElementById('paymentIndex').value = '';
    if (document.getElementById('paymentModalTitle')) document.getElementById('paymentModalTitle').textContent = 'Thêm phương thức thanh toán';
    const modalEl = document.getElementById('paymentModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function editPayment(idx) {
    const p = adminCatalogState.payments[idx];
    if (!p) return;
    if (document.getElementById('paymentModalTitle')) document.getElementById('paymentModalTitle').textContent = 'Chỉnh sửa phương thức thanh toán';
    if (document.getElementById('paymentIndex')) document.getElementById('paymentIndex').value = String(idx);
    if (document.getElementById('paymentName')) document.getElementById('paymentName').value = p.name || '';
    if (document.getElementById('paymentLogo')) document.getElementById('paymentLogo').value = p.logo || '';
    if (document.getElementById('paymentDescription')) document.getElementById('paymentDescription').value = p.description || '';
    if (document.getElementById('paymentFee')) document.getElementById('paymentFee').value = Number(p.fee || 0);
    if (document.getElementById('paymentActive')) document.getElementById('paymentActive').checked = !!p.active;
    const modalEl = document.getElementById('paymentModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

async function savePayment() {
    const idxRaw = document.getElementById('paymentIndex')?.value;
    const name = document.getElementById('paymentName')?.value?.trim();
    const logo = document.getElementById('paymentLogo')?.value?.trim() || '';
    const description = document.getElementById('paymentDescription')?.value?.trim() || '';
    const fee = Number(document.getElementById('paymentFee')?.value || 0);
    const active = document.getElementById('paymentActive')?.checked ?? true;

    if (!name) {
        showNotification('Vui lòng nhập Tên phương thức thanh toán!', 'error');
        return;
    }

    if (idxRaw !== '' && idxRaw !== undefined) {
        adminCatalogState.payments[Number(idxRaw)] = { name, logo, description, fee, active };
    } else {
        adminCatalogState.payments.push({ name, logo, description, fee, active });
    }

    await persistAdminCatalogKey('admin_payments', adminCatalogState.payments);
    const modalEl = document.getElementById('paymentModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    showNotification('Đã lưu phương thức thanh toán!', 'success');
    loadPaymentsTable();
}

async function deletePayment(idx) {
    if (confirm('Bạn có chắc muốn xóa phương thức thanh toán này?')) {
        adminCatalogState.payments.splice(idx, 1);
        await persistAdminCatalogKey('admin_payments', adminCatalogState.payments);
        showNotification('Đã xóa phương thức thanh toán!', 'success');
        loadPaymentsTable();
    }
}

// --- 9.5 VOUCHERS ---
async function loadVouchersTable() {
    const tbody = document.getElementById('vouchersTable');
    if (!tbody) return;

    await syncAdminCatalogFromSettings();
    const vouchers = adminCatalogState.vouchers || [];

    if (vouchers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">Chưa có mã giảm giá nào</td></tr>';
        return;
    }

    tbody.innerHTML = vouchers.map((v, idx) => `
        <tr>
            <td>${idx + 1}</td>
            <td><span class="badge bg-dark">${v.code}</span></td>
            <td>${v.type === 'percent' ? 'Phần trăm (%)' : 'Số tiền cố định'}</td>
            <td class="text-danger fw-bold">${v.type === 'percent' ? `${v.value}%` : formatPrice(v.value)}</td>
            <td>${formatPrice(v.minOrder || 0)}</td>
            <td>${v.quantity || 0}</td>
            <td>${v.expiry || 'Không thời hạn'}</td>
            <td><span class="badge bg-${v.active ? 'success' : 'secondary'}">${v.active ? 'Đang chạy' : 'Tạm ngưng'}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-info me-1" onclick="editVoucher(${idx})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteVoucher(${idx})"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function showAddVoucherModal() {
    const form = document.getElementById('voucherForm');
    if (form) form.reset();
    if (document.getElementById('voucherIndex')) document.getElementById('voucherIndex').value = '';
    if (document.getElementById('voucherModalTitle')) document.getElementById('voucherModalTitle').textContent = 'Thêm mã giảm giá';
    const modalEl = document.getElementById('voucherModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function editVoucher(idx) {
    const v = adminCatalogState.vouchers[idx];
    if (!v) return;
    if (document.getElementById('voucherModalTitle')) document.getElementById('voucherModalTitle').textContent = 'Chỉnh sửa mã giảm giá';
    if (document.getElementById('voucherIndex')) document.getElementById('voucherIndex').value = String(idx);
    if (document.getElementById('voucherCode')) document.getElementById('voucherCode').value = v.code || '';
    if (document.getElementById('voucherType')) document.getElementById('voucherType').value = v.type || 'percent';
    if (document.getElementById('voucherValue')) document.getElementById('voucherValue').value = Number(v.value || 0);
    if (document.getElementById('voucherMinOrder')) document.getElementById('voucherMinOrder').value = Number(v.minOrder || 0);
    if (document.getElementById('voucherMaxDiscount')) document.getElementById('voucherMaxDiscount').value = Number(v.maxDiscount || 0);
    if (document.getElementById('voucherQuantity')) document.getElementById('voucherQuantity').value = Number(v.quantity || 100);
    if (document.getElementById('voucherExpiry')) document.getElementById('voucherExpiry').value = v.expiry || '';
    if (document.getElementById('voucherDescription')) document.getElementById('voucherDescription').value = v.description || '';
    if (document.getElementById('voucherActive')) document.getElementById('voucherActive').checked = !!v.active;
    const modalEl = document.getElementById('voucherModal');
    if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

async function saveVoucher() {
    const idxRaw = document.getElementById('voucherIndex')?.value;
    const code = document.getElementById('voucherCode')?.value?.trim()?.toUpperCase();
    const type = document.getElementById('voucherType')?.value || 'percent';
    const value = Number(document.getElementById('voucherValue')?.value || 0);
    const minOrder = Number(document.getElementById('voucherMinOrder')?.value || 0);
    const maxDiscount = Number(document.getElementById('voucherMaxDiscount')?.value || 0);
    const quantity = Number(document.getElementById('voucherQuantity')?.value || 100);
    const expiry = document.getElementById('voucherExpiry')?.value || '';
    const description = document.getElementById('voucherDescription')?.value?.trim() || '';
    const active = document.getElementById('voucherActive')?.checked ?? true;

    if (!code || !value) {
        showNotification('Vui lòng nhập Mã giảm giá và Giá trị giảm!', 'error');
        return;
    }

    const item = { code, type, value, minOrder, maxDiscount, quantity, expiry, description, active };
    if (idxRaw !== '' && idxRaw !== undefined) {
        adminCatalogState.vouchers[Number(idxRaw)] = item;
    } else {
        adminCatalogState.vouchers.push(item);
    }

    await persistAdminCatalogKey('admin_vouchers', adminCatalogState.vouchers);
    const modalEl = document.getElementById('voucherModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    showNotification('Đã lưu mã giảm giá thành công!', 'success');
    loadVouchersTable();
}

async function deleteVoucher(idx) {
    if (confirm('Bạn có chắc muốn xóa mã giảm giá này?')) {
        adminCatalogState.vouchers.splice(idx, 1);
        await persistAdminCatalogKey('admin_vouchers', adminCatalogState.vouchers);
        showNotification('Đã xóa mã giảm giá!', 'success');
        loadVouchersTable();
    }
}

// ==================== 10. STORE SETTINGS ====================

function syncAdminLogoTextVisibility(imgEl, textEl, isSidebar = false) {
    if (!imgEl) return;
    const isWide = (imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0 && (imgEl.naturalWidth / imgEl.naturalHeight) >= 1.8)
        || String(imgEl.src || '').toLowerCase().includes('horizontal');

    if (textEl) {
        textEl.classList.toggle('d-none', isWide);
    }

    if (isSidebar) {
        imgEl.style.height = isWide ? '44px' : '44px';
        imgEl.style.width = 'auto';
        imgEl.style.maxWidth = isWide ? '200px' : '56px';
        imgEl.style.objectFit = 'contain';
    } else {
        imgEl.style.height = isWide ? '48px' : '46px';
        imgEl.style.width = 'auto';
        imgEl.style.maxWidth = isWide ? '210px' : '64px';
        imgEl.style.objectFit = 'contain';
    }
}

function applyAdminSidebarBranding(websiteName, websiteLogo) {
    const cleanName = String(websiteName || '').trim() || 'TH Tech';
    const titleEl = document.getElementById('adminSidebarTitle');
    if (titleEl) titleEl.textContent = cleanName;
    document.title = `Quản Trị - ${cleanName}`;

    const brandPreviewEl = document.getElementById('settingWebsiteLogoBrandText');
    if (brandPreviewEl) brandPreviewEl.textContent = cleanName;

    const resolvedLogo = resolveAdminImageUrl(websiteLogo);
    if (resolvedLogo) {
        const logoEl = document.getElementById('adminSidebarLogo');
        if (logoEl) {
            logoEl.onload = () => syncAdminLogoTextVisibility(logoEl, titleEl, true);
            logoEl.src = resolvedLogo;
            logoEl.alt = cleanName;
            if (logoEl.complete && logoEl.naturalWidth > 0) {
                syncAdminLogoTextVisibility(logoEl, titleEl, true);
            }
        }
        const faviconEl = document.querySelector('link[rel="icon"]');
        if (faviconEl) {
            faviconEl.href = resolvedLogo;
            if (resolvedLogo.toLowerCase().includes('.svg')) {
                faviconEl.type = 'image/svg+xml';
            } else if (resolvedLogo.toLowerCase().includes('.png')) {
                faviconEl.type = 'image/png';
            }
        }
    }
}

function updateWebsiteLogoPreview(rawUrl) {
    const previewEl = document.getElementById('settingWebsiteLogoPreview');
    const brandPreviewEl = document.getElementById('settingWebsiteLogoBrandText');
    if (!previewEl) return;
    const resolved = resolveAdminImageUrl(rawUrl) || '../images/banners/08Oct Anis  Free Upload .png';
    previewEl.onload = () => syncAdminLogoTextVisibility(previewEl, brandPreviewEl, false);
    previewEl.src = resolved;
    if (previewEl.complete && previewEl.naturalWidth > 0) {
        syncAdminLogoTextVisibility(previewEl, brandPreviewEl, false);
    }
}

function applyDefaultThTechLogo() {
    const defaultLogoPath = 'images/logo/th-tech-logo.svg';
    const logoInput = document.getElementById('settingWebsiteLogo');
    const badge = document.getElementById('settingLogoUploadBadge');
    if (logoInput) logoInput.value = defaultLogoPath;
    updateWebsiteLogoPreview(defaultLogoPath);
    if (badge) {
        badge.className = 'badge bg-info text-dark';
        badge.innerHTML = '<i class="fas fa-check me-1"></i>Đã chọn Logo Mẫu 3 (TH Tech) — Bấm Lưu thay đổi để áp dụng';
    }
    showNotification('Đã chọn Logo Mẫu 3 (TH Tech). Hãy bấm "Lưu thay đổi" để áp dụng lên toàn website!', 'info', 4500);
}

async function handleWebsiteLogoUpload(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;

    const previewEl = document.getElementById('settingWebsiteLogoPreview');
    const logoInput = document.getElementById('settingWebsiteLogo');
    const badge = document.getElementById('settingLogoUploadBadge');

    if (previewEl) {
        previewEl.src = URL.createObjectURL(file);
    }
    if (badge) {
        badge.className = 'badge bg-warning text-dark';
        badge.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang tải logo lên máy chủ...';
    }

    try {
        const uploadedUrl = await uploadImageFileToServer(file);
        if (logoInput) logoInput.value = uploadedUrl;
        updateWebsiteLogoPreview(uploadedUrl);
        if (badge) {
            badge.className = 'badge bg-success';
            badge.innerHTML = '<i class="fas fa-check me-1"></i>Đã tải logo lên server — Bấm Lưu thay đổi để áp dụng';
        }
        showNotification('Tải logo lên máy chủ thành công! Bấm "Lưu thay đổi" để áp dụng.', 'success', 4500);
    } catch (err) {
        if (badge) {
            badge.className = 'badge bg-danger';
            badge.innerHTML = `<i class="fas fa-exclamation-triangle me-1"></i>${err.message || 'Lỗi tải logo'}`;
        }
        showNotification(err.message || 'Không thể tải logo lên máy chủ!', 'error');
    }
}

async function syncAdminBrandingOnLoad() {
    if (typeof SettingService === 'undefined') return;
    try {
        const res = await SettingService.get();
        const s = (res && (res.data || res.settings || res)) || {};
        applyAdminSidebarBranding(s.websiteName, s.websiteLogo);
    } catch (e) {
        // Dùng mặc định nếu chưa tải được settings
    }
}

async function loadSettings() {
    try {
        const res = await SettingService.get();
        const s = res.data || res;
        if (!s) return;

        if (document.getElementById('settingWebsiteName')) document.getElementById('settingWebsiteName').value = s.websiteName || 'TH Tech';
        if (document.getElementById('settingWebsiteLogo')) document.getElementById('settingWebsiteLogo').value = s.websiteLogo || '';
        if (document.getElementById('settingWebsiteLogoFile')) document.getElementById('settingWebsiteLogoFile').value = '';
        updateWebsiteLogoPreview(s.websiteLogo || '');
        applyAdminSidebarBranding(s.websiteName, s.websiteLogo);

        const badge = document.getElementById('settingLogoUploadBadge');
        if (badge) {
            badge.className = 'badge bg-secondary-subtle text-secondary';
            badge.textContent = 'Hỗ trợ PNG, JPG, WEBP, GIF, SVG (≤ 5MB)';
        }

        if (document.getElementById('settingHotline')) document.getElementById('settingHotline').value = s.hotline || '';
        if (document.getElementById('settingEmail')) document.getElementById('settingEmail').value = s.email || '';
        if (document.getElementById('settingAddress')) document.getElementById('settingAddress').value = s.address || '';
        if (document.getElementById('settingShippingFee')) document.getElementById('settingShippingFee').value = s.shippingFee || '0';
        if (document.getElementById('settingFreeShipMin')) document.getElementById('settingFreeShipMin').value = s.freeShipMin || '0';
        if (document.getElementById('settingFacebook')) document.getElementById('settingFacebook').value = s.facebook || '';
        if (document.getElementById('settingYoutube')) document.getElementById('settingYoutube').value = s.youtube || '';
        if (document.getElementById('settingInstagram')) document.getElementById('settingInstagram').value = s.instagram || '';
        if (document.getElementById('settingZalo')) document.getElementById('settingZalo').value = s.zalo || '';
    } catch (e) {
        console.warn('Lỗi load settings');
    }
}

async function saveSettings() {
    const websiteName = document.getElementById('settingWebsiteName')?.value?.trim();
    const websiteLogo = document.getElementById('settingWebsiteLogo')?.value?.trim() || '';
    const hotline = document.getElementById('settingHotline')?.value?.trim();
    const email = document.getElementById('settingEmail')?.value?.trim();
    const address = document.getElementById('settingAddress')?.value?.trim();
    const shippingFee = document.getElementById('settingShippingFee')?.value || '0';
    const freeShipMin = document.getElementById('settingFreeShipMin')?.value || '0';
    const facebook = document.getElementById('settingFacebook')?.value?.trim() || '';
    const youtube = document.getElementById('settingYoutube')?.value?.trim() || '';
    const instagram = document.getElementById('settingInstagram')?.value?.trim() || '';
    const zalo = document.getElementById('settingZalo')?.value?.trim() || '';

    try {
        await SettingService.update({
            websiteName,
            websiteLogo,
            hotline,
            email,
            address,
            shippingFee,
            freeShipMin,
            facebook,
            youtube,
            instagram,
            zalo
        });
        applyAdminSidebarBranding(websiteName, websiteLogo);
        showNotification('Cập nhật cấu hình & logo website thành công!', 'success');
    } catch (err) {
        showNotification(err.message || 'Cập nhật cấu hình thất bại!', 'error');
    }
}

async function changePassword() {
    const oldPassword = document.getElementById('currentPassword')?.value;
    const newPassword = document.getElementById('newPassword')?.value;
    const confirmNewPassword = document.getElementById('confirmNewPassword')?.value;

    if (!oldPassword || !newPassword) {
        showNotification('Vui lòng nhập mật khẩu hiện tại và mật khẩu mới!', 'error');
        return;
    }
    if (newPassword.length < 6) {
        showNotification('Mật khẩu mới phải có ít nhất 6 ký tự!', 'error');
        return;
    }
    if (newPassword !== confirmNewPassword) {
        showNotification('Mật khẩu xác nhận không khớp!', 'error');
        return;
    }

    try {
        await AuthService.changePassword(oldPassword, newPassword);
        showNotification('Đổi mật khẩu quản trị viên thành công!', 'success');
        const form = document.getElementById('passwordForm');
        if (form) form.reset();
    } catch (err) {
        showNotification(err.message || 'Đổi mật khẩu thất bại!', 'error');
    }
}

// ==================== 14. RECOMMENDATION SYSTEM MANAGEMENT (3 BỘ LỌC GỢI Ý) ====================

let cachedRecommendationOverview = null;

async function loadRecommendationsOverview() {
    try {
        const res = await AdminService.getRecommendationOverview();
        const data = res.data || res;
        cachedRecommendationOverview = data;

        // 1. Cập nhật các thẻ KPI tổng quan
        const summary = data.summary || {};
        const popList = data.popularityList || [];
        const contentList = data.contentProfiles || [];
        const collabList = data.similarPairs || [];

        if (document.getElementById('recoPopCount')) {
            document.getElementById('recoPopCount').textContent = `${popList.length} sản phẩm`;
        }
        if (document.getElementById('recoTopPopName')) {
            document.getElementById('recoTopPopName').textContent = popList[0]?.name || 'Chưa có';
            document.getElementById('recoTopPopName').title = popList[0]?.name || '';
        }

        if (document.getElementById('recoContentProfilesCount')) {
            document.getElementById('recoContentProfilesCount').textContent = `${contentList.length} hồ sơ`;
        }

        if (document.getElementById('recoMatrixUsersCount')) {
            document.getElementById('recoMatrixUsersCount').textContent = `${summary.totalUsersInMatrix || 0} người dùng`;
        }
        if (document.getElementById('recoTopCollabPair')) {
            const topPair = collabList[0];
            const pairText = topPair ? `${topPair.user1.name} ↔ ${topPair.user2.name} (Sim: ${topPair.cosineSimilarity})` : 'Chưa có dữ liệu';
            document.getElementById('recoTopCollabPair').textContent = pairText;
            document.getElementById('recoTopCollabPair').title = pairText;
        }

        // 2. Điền dữ liệu Tab 1: Lọc Độ Phổ Biến
        renderPopularityTable(popList);

        // 3. Điền dữ liệu Tab 2: Lọc Nội Dung
        renderContentProfilesTable(contentList);

        // 4. Điền dữ liệu Tab 3: Lọc Cộng Tác
        renderCollaborativeTable(collabList, summary);

    } catch (err) {
        console.error('[loadRecommendationsOverview] Error:', err);
        showNotification(err.message || 'Lỗi tải dữ liệu hệ thống gợi ý', 'error');
    }
}

function switchRecoTab(tabId) {
    document.querySelectorAll('.reco-subtab').forEach(tab => tab.style.display = 'none');
    const target = document.getElementById(tabId);
    if (target) target.style.display = 'block';

    const tabButtons = {
        'tab-reco-popularity': 'btnTabRecoPop',
        'tab-reco-content': 'btnTabRecoContent',
        'tab-reco-collab': 'btnTabRecoCollab'
    };

    document.querySelectorAll('#recoNavTabs .nav-link').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(tabButtons[tabId]);
    if (activeBtn) activeBtn.classList.add('active');
}

function renderPopularityTable(popList) {
    const tbody = document.getElementById('recoPopularityTableBody');
    if (!tbody) return;

    if (!popList || popList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted">Chưa có sản phẩm nào.</td></tr>';
        return;
    }

    tbody.innerHTML = popList.map(p => {
        const rankBadge = p.rank === 1
            ? '<span class="badge bg-warning text-dark fs-6"><i class="fas fa-crown me-1"></i>#1</span>'
            : p.rank === 2
                ? '<span class="badge bg-secondary fs-6">#2</span>'
                : p.rank === 3
                    ? '<span class="badge bg-danger-subtle text-danger fs-6">#3</span>'
                    : `<span class="badge bg-light text-dark border">#${p.rank}</span>`;

        const displayImg = (p.image && p.image.startsWith('/uploads/'))
            ? `http://localhost:5000${p.image}`
            : (p.image || 'https://via.placeholder.com/50x50?text=No+Img');

        return `
            <tr>
                <td>${rankBadge}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${displayImg}" class="rounded me-2 border" style="width: 44px; height: 44px; object-fit: contain;" onerror="this.src='https://via.placeholder.com/44x44?text=Error'">
                        <span class="fw-bold">${p.name}</span>
                    </div>
                </td>
                <td><span class="badge bg-secondary">${p.brand || 'Khác'}</span></td>
                <td class="text-danger fw-bold">${formatPrice(p.price)}</td>
                <td><i class="fas fa-eye text-muted me-1"></i>${p.viewCount}</td>
                <td><span class="text-warning fw-bold">⭐ ${p.rating}</span></td>
                <td>
                    ${p.hot ? '<span class="badge bg-danger me-1">Hot</span>' : ''}
                    ${p.bestSelling ? '<span class="badge bg-success me-1">Bán chạy</span>' : ''}
                    ${!p.hot && !p.bestSelling ? '<span class="badge bg-light text-muted border">Bình thường</span>' : ''}
                </td>
                <td><strong class="text-danger fs-6">${p.popularityScore} pts</strong></td>
            </tr>
        `;
    }).join('');
}

function renderContentProfilesTable(contentList) {
    const tbody = document.getElementById('recoContentTableBody');
    if (!tbody) return;

    if (!contentList || contentList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Chưa có người dùng nào tạo hồ sơ khảo sát.</td></tr>';
        return;
    }

    tbody.innerHTML = contentList.map(item => {
        const brandsHtml = (item.favoriteBrands && item.favoriteBrands.length > 0)
            ? item.favoriteBrands.map(b => `<span class="badge bg-primary-subtle text-primary me-1">${b}</span>`).join('')
            : '<span class="text-muted small">Chưa chọn</span>';

        const budgetHtml = (item.minBudget > 0 || item.maxBudget > 0)
            ? `<span class="small fw-semibold text-dark">${formatPrice(item.minBudget)} - ${item.maxBudget ? formatPrice(item.maxBudget) : 'Không giới hạn'}</span>`
            : '<span class="text-muted small">Chưa giới hạn</span>';

        const needsHtml = (item.usageNeeds && item.usageNeeds.length > 0)
            ? item.usageNeeds.map(n => `<span class="badge bg-info-subtle text-info me-1">${n}</span>`).join('')
            : '<span class="text-muted small">Cơ bản</span>';

        const ramRom = item.ramStorageLevel || 'Tiêu chuẩn (8GB / 128GB)';

        // Đánh giá trạng thái n/5 câu hỏi khảo sát theo yêu cầu Ảnh 1
        const completedCount = typeof item.completedCount === 'number'
            ? item.completedCount
            : (item.onboardingCompleted ? 5 : 0);

        let statusBadge = '';
        if (completedCount >= 5) {
            statusBadge = '<span class="badge bg-success px-2 py-1"><i class="fas fa-check-circle me-1"></i>5/5 (Hoàn tất)</span>';
        } else if (completedCount > 0) {
            statusBadge = `<span class="badge bg-warning text-dark px-2 py-1 fw-bold"><i class="fas fa-clock-rotate-left me-1"></i>${completedCount}/5 (Đang làm)</span>`;
        } else {
            statusBadge = '<span class="badge bg-secondary-subtle text-secondary px-2 py-1">0/5 (Chưa làm)</span>';
        }

        return `
            <tr>
                <td>
                    <div class="fw-bold">${item.userName}</div>
                    <small class="text-muted">${item.userEmail || `User #${item.userId}`}</small>
                </td>
                <td>${brandsHtml}</td>
                <td>${budgetHtml}</td>
                <td>${needsHtml}</td>
                <td><span class="small fw-semibold text-secondary">${ramRom}</span></td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="simulateForUser('${item.userId}')">
                        <i class="fas fa-play me-1"></i>Kiểm thử
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

let currentRecommendationCollabList = [];
let currentCollabFilterMode = 'similar_only';
let currentCollabSearchQuery = '';

function renderCollaborativeTable(collabList, summary) {
    currentRecommendationCollabList = Array.isArray(collabList) ? collabList : [];

    // 1. Cập nhật 4 thẻ thống kê tổng quan (Khớp Hình 4.2 Báo cáo Đồ án)
    const pairStats = summary?.pairStats || {
        total: currentRecommendationCollabList.length,
        veryHigh: currentRecommendationCollabList.filter(p => Number(p.cosineSimilarity || 0) >= 0.8).length,
        moderate: currentRecommendationCollabList.filter(p => Number(p.cosineSimilarity || 0) >= 0.5 && Number(p.cosineSimilarity || 0) < 0.8).length,
        low: currentRecommendationCollabList.filter(p => Number(p.cosineSimilarity || 0) < 0.5).length
    };

    const statTotalEl = document.getElementById('statCollabTotalPairs');
    const statVeryHighEl = document.getElementById('statCollabVeryHigh');
    const statModerateEl = document.getElementById('statCollabModerate');
    const statLowEl = document.getElementById('statCollabLow');

    if (statTotalEl) statTotalEl.textContent = pairStats.total;
    if (statVeryHighEl) statVeryHighEl.textContent = pairStats.veryHigh;
    if (statModerateEl) statModerateEl.textContent = pairStats.moderate;
    if (statLowEl) statLowEl.textContent = pairStats.low;

    // 2. Render danh sách các thẻ so sánh song song 2 cột A vs B
    applyCollabFilterAndRender();
}

function setCollabFilter(mode) {
    currentCollabFilterMode = mode;
    applyCollabFilterAndRender();
}

function onCollabSearchChange() {
    const input = document.getElementById('collabSearchInput');
    currentCollabSearchQuery = input ? input.value.trim().toLowerCase() : '';
    applyCollabFilterAndRender();
}

function applyCollabFilterAndRender() {
    const container = document.getElementById('recoCollabCardsContainer');
    if (!container) return;

    const btnSimilar = document.getElementById('btnCollabFilterSimilarOnly');
    const btnAll = document.getElementById('btnCollabFilterAll');
    if (btnSimilar && btnAll) {
        if (currentCollabFilterMode === 'similar_only') {
            btnSimilar.className = 'btn btn-primary fw-bold text-white shadow-sm';
            btnAll.className = 'btn btn-outline-secondary fw-semibold';
        } else {
            btnSimilar.className = 'btn btn-outline-secondary fw-semibold';
            btnAll.className = 'btn btn-primary fw-bold text-white shadow-sm';
        }
    }

    let filtered = currentRecommendationCollabList.slice();

    if (currentCollabFilterMode === 'similar_only') {
        filtered = filtered.filter(p => Number(p.cosineSimilarity || 0) > 0 || Number(p.sharedItemsCount || 0) > 0);
    }

    if (currentCollabSearchQuery) {
        const q = currentCollabSearchQuery;
        filtered = filtered.filter(p => {
            const u1Match = (p.user1?.name || '').toLowerCase().includes(q) || String(p.user1?.id || '').includes(q) || (p.user1?.email || '').toLowerCase().includes(q);
            const u2Match = (p.user2?.name || '').toLowerCase().includes(q) || String(p.user2?.id || '').includes(q) || (p.user2?.email || '').toLowerCase().includes(q);
            const prodMatch = (p.sharedProducts || []).some(sp => (sp.name || '').toLowerCase().includes(q));
            return u1Match || u2Match || prodMatch;
        });
    }

    const sub = document.getElementById('collabTableSubtitle');
    if (sub) {
        sub.innerHTML = `Đang hiển thị <strong>${filtered.length}</strong> / ${currentRecommendationCollabList.length} cặp tài khoản (Sắp xếp theo độ tương đồng Cosine giảm dần)`;
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="card border-0 shadow-sm p-5 text-center bg-white" style="border-radius: 14px;">
                <div class="text-muted mb-2"><i class="fas fa-filter fa-3x text-secondary"></i></div>
                <h6 class="fw-bold text-dark mt-2">Không tìm thấy cặp tài khoản nào phù hợp bộ lọc</h6>
                <small class="text-muted">Thử chuyển sang chế độ "Tất Cả Cặp Đôi" hoặc xóa từ khóa tìm kiếm</small>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map((pair, idx) => {
        const u1 = pair.user1 || { id: '?', name: 'Khách A', email: '' };
        const u2 = pair.user2 || { id: '?', name: 'Khách B', email: '' };
        const u1Init = (u1.name || 'A').trim().slice(0, 2).toUpperCase();
        const u2Init = (u2.name || 'B').trim().slice(0, 2).toUpperCase();
        const sim = Number(pair.cosineSimilarity || 0);
        const simPct = (sim * 100).toFixed(1);

        // Render danh sách sản phẩm riêng cho mỗi cột (A / B)
        const renderUserProductList = (products) => {
            if (!products || products.length === 0) {
                return '<div class="text-muted small py-3 text-center"><i class="fas fa-info-circle me-1"></i>Chưa có sản phẩm tương tác ghi nhận</div>';
            }
            return products.map(prod => {
                const imgUrl = (prod.image && prod.image.startsWith('/uploads/'))
                    ? `http://localhost:5000${prod.image}`
                    : (prod.image || 'https://placehold.co/44x44?text=SP');
                return `
                    <div class="d-flex align-items-center gap-2 p-2 bg-light rounded-2 border">
                        <img src="${imgUrl}" class="rounded border object-fit-cover shadow-xs" style="width: 44px; height: 44px; min-width: 44px;" alt="${prod.name}" onerror="this.src='https://placehold.co/44x44?text=SP'">
                        <div class="overflow-hidden flex-fill">
                            <div class="fw-bold text-dark text-truncate small" title="${prod.name}">${prod.name}</div>
                            <div class="d-flex align-items-center justify-content-between">
                                <small class="text-muted">${prod.brand || 'Khác'} &bull; <strong class="text-danger">${formatPrice(prod.price || 0)}</strong></small>
                                ${prod.action?.label ? `<span class="badge ${prod.action.badge} px-2 py-0" style="font-size: 10px;">${prod.action.label}</span>` : ''}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        };

        // Render sản phẩm cả 2 cùng mua (Overlap / Giao thoa tạo ra Similarity)
        let sharedProdsHtml = '';
        if (pair.sharedProducts && pair.sharedProducts.length > 0) {
            sharedProdsHtml = pair.sharedProducts.map(sp => {
                const imgUrl = (sp.image && sp.image.startsWith('/uploads/'))
                    ? `http://localhost:5000${sp.image}`
                    : (sp.image || 'https://placehold.co/44x44?text=SP');
                return `
                    <div class="d-flex align-items-center justify-content-between p-2 bg-white rounded-2 border shadow-xs flex-wrap gap-2">
                        <div class="d-flex align-items-center gap-2">
                            <img src="${imgUrl}" class="rounded border object-fit-cover shadow-xs" style="width: 44px; height: 44px; min-width: 44px;" alt="${sp.name}" onerror="this.src='https://placehold.co/44x44?text=SP'">
                            <div>
                                <div class="fw-bold text-dark small text-truncate" style="max-width: 320px;" title="${sp.name}">${sp.name}</div>
                                <small class="text-muted">${sp.brand || 'Khác'} &bull; <strong class="text-danger">${formatPrice(sp.price || 0)}</strong></small>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-1">
                            <span class="badge bg-success px-2 py-1"><i class="fas fa-check me-1"></i>A Mua</span>
                            <span class="badge bg-success px-2 py-1"><i class="fas fa-check me-1"></i>B Mua</span>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            sharedProdsHtml = '<div class="text-muted small py-2"><i class="fas fa-circle-xmark me-1 text-secondary"></i>Chưa có sản phẩm cùng mua chung</div>';
        }

        // Chuẩn hóa URL ảnh sản phẩm cho thẻ đối chiếu Lọc cộng tác
        const resolveCollabImg = (image, size = 38) => {
            if (image && image.startsWith('/uploads/')) {
                return `http://localhost:5000${image}`;
            }
            return image || `https://placehold.co/${size}x${size}?text=SP`;
        };

        // Render 1 cột gợi ý chéo (dùng chung cho Tài khoản A & B)
        const renderCrossRecColumn = ({ targetUser, sourceUser, recs, accentColor, badgeClass, dotColor, pairKey }) => {
            const items = Array.isArray(recs) ? recs : [];
            const listHtml = items.length > 0
                ? items.map((prod, prodIdx) => {
                    const imgUrl = resolveCollabImg(prod.image, 38);
                    return `
                        <div class="cross-rec-item d-flex align-items-center gap-2 p-2 bg-light rounded-2 border">
                            <img src="${imgUrl}" class="rounded border object-fit-cover" style="width: 38px; height: 38px; min-width: 38px;" alt="${prod.name}" onerror="this.src='https://placehold.co/38x38?text=SP'">
                            <div class="overflow-hidden flex-fill">
                                <div class="fw-bold text-dark text-truncate small" title="${prod.name}">${prodIdx + 1}. ${prod.name}</div>
                                <div class="d-flex align-items-center gap-2">
                                    <small class="text-danger fw-bold">${formatPrice(prod.price || 0)}</small>
                                    ${prod.brand ? `<small class="text-muted">&bull; ${prod.brand}</small>` : ''}
                                </div>
                            </div>
                            <span class="badge ${badgeClass} px-2 py-1 flex-shrink-0" style="font-size: 10px;">
                                <i class="fas fa-gift me-1"></i>Gợi ý
                            </span>
                        </div>
                    `;
                }).join('')
                : `
                    <div class="cross-rec-empty flex-fill d-flex flex-column align-items-center justify-content-center text-center p-4 rounded-2 bg-light bg-opacity-50">
                        <div class="rounded-circle bg-white border d-flex align-items-center justify-content-center mb-2 text-success" style="width: 36px; height: 36px;">
                            <i class="fas fa-check"></i>
                        </div>
                        <div class="fw-bold text-dark small mb-1">Chưa có sản phẩm gợi ý chéo</div>
                        <div class="text-muted" style="font-size: 12px; max-width: 280px;">
                            <strong>${targetUser.name}</strong> đã sở hữu toàn bộ các sản phẩm tương đồng mà <strong>${sourceUser.name}</strong> đã mua.
                        </div>
                    </div>
                `;

            return `
                <div class="col-md-6 d-flex">
                    <div class="cross-rec-card rounded-3 border bg-white shadow-xs w-100 d-flex flex-column overflow-hidden">
                        <div class="cross-rec-header px-3 py-2 bg-light bg-opacity-75 border-bottom d-flex align-items-center justify-content-between gap-2">
                            <div class="overflow-hidden">
                                <div class="small fw-bold d-flex align-items-center gap-2 text-truncate" style="color: ${accentColor};">
                                    <span class="cross-rec-dot flex-shrink-0" style="background: ${dotColor};"></span>
                                    <span class="text-truncate">GỢI Ý CHO ${targetUser.name}</span>
                                </div>
                                <div class="text-muted text-truncate" style="font-size: 11px;">
                                    Từ món ${sourceUser.name} đã mua mà ${targetUser.name} chưa mua
                                </div>
                            </div>
                            <span class="badge ${badgeClass} rounded-pill px-2 py-1 flex-shrink-0">
                                ${items.length} SP
                            </span>
                        </div>
                        <div class="cross-rec-body p-3 flex-fill d-flex flex-column gap-2">
                            ${listHtml}
                        </div>
                        <div class="cross-rec-footer px-3 py-2 bg-light bg-opacity-50 border-top d-flex align-items-center justify-content-between gap-2">
                            <small class="text-muted" style="font-size: 11px;">
                                <i class="fas fa-wand-magic-sparkles me-1"></i>Lọc cộng tác (Mua hàng)
                            </small>
                            ${pairKey ? `
                                <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2 fw-semibold" style="font-size: 11px;" onclick="openPairCompareModal('${pairKey}')">
                                    <i class="fas fa-magnifying-glass-chart me-1"></i>Đối chiếu
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
        };

        return `
            <div class="card border-0 shadow-sm collab-pair-card" style="border-radius: 14px; overflow: hidden; border: 1px solid #e2e8f0;">
                <!-- Header Thẻ: Cặp số, Tên 2 người, Số SP cùng mua & Điểm Cosine -->
                <div class="card-header bg-white py-3 px-4 d-flex justify-content-between align-items-center border-bottom flex-wrap gap-2">
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                        <span class="badge px-3 py-2 fw-bold text-white rounded-pill" style="background: #1e3a8a;">CẶP #${idx + 1}</span>
                        <h6 class="mb-0 fw-bold text-dark fs-6">${u1.name} <span class="text-muted fw-normal px-1">&harr;</span> ${u2.name}</h6>
                        <span class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 rounded-pill fw-semibold">
                            <i class="fas fa-bag-shopping me-1"></i>${pair.sharedItemsCount || 0} SP cùng mua
                        </span>
                    </div>
                    <div>
                        <span class="badge px-3 py-2 fw-bold text-white rounded-pill fs-6 shadow-xs" style="background: #2563eb;">
                            <i class="fas fa-chart-pie me-1"></i>Tương đồng: ${simPct}%
                        </span>
                    </div>
                </div>

                <div class="card-body p-4 bg-light bg-opacity-25">
                    <!-- Hai Cột Song Song: Khách Hàng A vs Khách Hàng B (Đúng chuẩn Hình 4.2) -->
                    <div class="row g-4 mb-4">
                        <!-- Cột Trái: KHÁCH HÀNG A -->
                        <div class="col-lg-6">
                            <div class="p-3 bg-white rounded-3 border h-100 shadow-xs">
                                <div class="d-flex align-items-center gap-3 mb-3">
                                    <div class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-xs" style="width: 48px; height: 48px; min-width: 48px; background: #2563eb; font-size: 18px;">
                                        ${u1Init}
                                    </div>
                                    <div class="overflow-hidden">
                                        <div class="text-uppercase text-muted fw-bold" style="font-size: 11px;">KHÁCH HÀNG A</div>
                                        <h6 class="fw-bold mb-0 text-dark text-truncate">${u1.name}</h6>
                                        <small class="text-muted text-truncate d-block">${u1.email || 'User #' + u1.id}</small>
                                    </div>
                                </div>
                                <!-- 3 thông số mini của A -->
                                <div class="row g-2 text-center mb-3">
                                    <div class="col-4">
                                        <div class="bg-light p-2 rounded-2 border">
                                            <div class="fw-bold text-dark fs-6">${u1.purchasedCount !== undefined ? u1.purchasedCount : (u1.products ? u1.products.length : 0)}</div>
                                            <div class="text-muted" style="font-size: 11px;">SP đã mua</div>
                                        </div>
                                    </div>
                                    <div class="col-4">
                                        <div class="bg-light p-2 rounded-2 border">
                                            <div class="fw-bold text-dark fs-6">${u1.orderCount || 0}</div>
                                            <div class="text-muted" style="font-size: 11px;">Đơn hàng</div>
                                        </div>
                                    </div>
                                    <div class="col-4">
                                        <div class="bg-light p-2 rounded-2 border">
                                            <div class="fw-bold text-danger fs-6">${formatPrice(u1.totalSpent || 0)}</div>
                                            <div class="text-muted" style="font-size: 11px;">Đã chi</div>
                                        </div>
                                    </div>
                                </div>
                                <!-- Danh sách sản phẩm của A -->
                                <div class="mb-2 fw-bold text-secondary small d-flex align-items-center gap-1">
                                    <i class="fas fa-boxes-stacked me-1"></i>SẢN PHẨM ĐÃ MUA
                                </div>
                                <div class="d-flex flex-column gap-2" style="max-height: 240px; overflow-y: auto;">
                                    ${renderUserProductList(u1.products)}
                                </div>
                            </div>
                        </div>

                        <!-- Cột Phải: KHÁCH HÀNG B -->
                        <div class="col-lg-6">
                            <div class="p-3 bg-white rounded-3 border h-100 shadow-xs">
                                <div class="d-flex align-items-center gap-3 mb-3">
                                    <div class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-xs" style="width: 48px; height: 48px; min-width: 48px; background: #7c3aed; font-size: 18px;">
                                        ${u2Init}
                                    </div>
                                    <div class="overflow-hidden">
                                        <div class="text-uppercase text-muted fw-bold" style="font-size: 11px;">KHÁCH HÀNG B</div>
                                        <h6 class="fw-bold mb-0 text-dark text-truncate">${u2.name}</h6>
                                        <small class="text-muted text-truncate d-block">${u2.email || 'User #' + u2.id}</small>
                                    </div>
                                </div>
                                <!-- 3 thông số mini của B -->
                                <div class="row g-2 text-center mb-3">
                                    <div class="col-4">
                                        <div class="bg-light p-2 rounded-2 border">
                                            <div class="fw-bold text-dark fs-6">${u2.purchasedCount !== undefined ? u2.purchasedCount : (u2.products ? u2.products.length : 0)}</div>
                                            <div class="text-muted" style="font-size: 11px;">SP đã mua</div>
                                        </div>
                                    </div>
                                    <div class="col-4">
                                        <div class="bg-light p-2 rounded-2 border">
                                            <div class="fw-bold text-dark fs-6">${u2.orderCount || 0}</div>
                                            <div class="text-muted" style="font-size: 11px;">Đơn hàng</div>
                                        </div>
                                    </div>
                                    <div class="col-4">
                                        <div class="bg-light p-2 rounded-2 border">
                                            <div class="fw-bold text-danger fs-6">${formatPrice(u2.totalSpent || 0)}</div>
                                            <div class="text-muted" style="font-size: 11px;">Đã chi</div>
                                        </div>
                                    </div>
                                </div>
                                <!-- Danh sách sản phẩm của B -->
                                <div class="mb-2 fw-bold text-secondary small d-flex align-items-center gap-1">
                                    <i class="fas fa-boxes-stacked me-1"></i>SẢN PHẨM ĐÃ MUA
                                </div>
                                <div class="d-flex flex-column gap-2" style="max-height: 240px; overflow-y: auto;">
                                    ${renderUserProductList(u2.products)}
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Phần Dưới: Điểm Chung Tạo Similarity & Gợi Ý Chéo (Chỉ 1 tiêu chí Mua hàng) -->
                    <!-- 1. Sản phẩm cả 2 cùng mua (Điểm chung tạo ra similarity) -->
                    <div class="p-3 bg-white rounded-3 border mb-3 shadow-xs">
                        <div class="fw-bold text-dark small mb-2 d-flex align-items-center gap-1">
                            <i class="fas fa-circle-check text-success me-1"></i>
                            <span>SẢN PHẨM CẢ 2 CÙNG MUA (${pair.sharedItemsCount || 0})</span>
                            <span class="text-muted fw-normal">&mdash; Tiêu chí duy nhất tạo ra similarity</span>
                        </div>
                        <div class="d-flex flex-column gap-2">
                            ${sharedProdsHtml}
                        </div>
                    </div>

                    <!-- 3. GỢI Ý CHÉO CHO NHAU (CROSS RECOMMENDATIONS - CHIA 2 CỘT SONG SONG) -->
                    <div class="row g-3 align-items-stretch">
                        ${renderCrossRecColumn({
                            targetUser: u1,
                            sourceUser: u2,
                            recs: pair.recommendationsForUser1,
                            accentColor: '#2563eb',
                            badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle',
                            dotColor: '#2563eb',
                            pairKey: pair.pairKey
                        })}
                        ${renderCrossRecColumn({
                            targetUser: u2,
                            sourceUser: u1,
                            recs: pair.recommendationsForUser2,
                            accentColor: '#7c3aed',
                            badgeClass: 'cross-rec-badge-purple',
                            dotColor: '#7c3aed',
                            pairKey: pair.pairKey
                        })}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function openTopMatchModal() {
    if (window._currentTopMatchPair) {
        openPairCompareModal(window._currentTopMatchPair.pairKey);
    } else if (currentRecommendationCollabList.length > 0) {
        openPairCompareModal(currentRecommendationCollabList[0].pairKey);
    }
}

function simulateTopMatch() {
    if (window._currentTopMatchPair) {
        simulateForUser(window._currentTopMatchPair.user1.id);
    } else if (currentRecommendationCollabList.length > 0) {
        simulateForUser(currentRecommendationCollabList[0].user1.id);
    }
}

function openPairCompareModal(pairKey) {
    const pair = currentRecommendationCollabList.find(p => p.pairKey === pairKey);
    if (!pair) {
        showNotification('Không tìm thấy dữ liệu đối chiếu cho cặp tài khoản này', 'warning');
        return;
    }

    window._comparingPair = pair;
    const body = document.getElementById('modalCompareUsersBody');
    if (!body) return;

    const u1 = pair.user1;
    const u2 = pair.user2;
    const u1Init = (u1.name || 'A').trim().charAt(0).toUpperCase();
    const u2Init = (u2.name || 'B').trim().charAt(0).toUpperCase();
    const sim = Number(pair.cosineSimilarity || 0);
    const simPct = (sim * 100).toFixed(1);

    let sharedProdsHtml = '';
    if (pair.sharedProducts && pair.sharedProducts.length > 0) {
        sharedProdsHtml = `
            <div class="row g-3">
                ${pair.sharedProducts.map(p => `
                    <div class="col-md-12">
                        <div class="card border-0 shadow-sm p-3 bg-white rounded-3">
                            <div class="d-flex align-items-center gap-3">
                                <img src="${p.image || 'https://placehold.co/80x80?text=Phone'}" 
                                     class="rounded border object-fit-cover shadow-sm" 
                                     style="width: 80px; height: 80px; min-width: 80px;" 
                                     alt="${p.name}"
                                     onerror="this.src='https://placehold.co/80x80?text=Phone'">
                                <div class="flex-fill overflow-hidden">
                                    <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-1">
                                        <h6 class="fw-bold text-dark mb-0">${p.name}</h6>
                                        <span class="badge bg-success-subtle text-success border border-success">Sản phẩm chung</span>
                                    </div>
                                    <div class="text-danger fw-bold mb-2">${formatCurrency(p.price)} &bull; <span class="text-muted fw-normal">${p.brand}</span></div>
                                    <div class="row g-2">
                                        <div class="col-sm-6">
                                            <div class="p-2 rounded bg-light border">
                                                <div class="small fw-bold text-primary mb-1"><i class="fas fa-user me-1"></i>#${u1.id} ${u1.name}:</div>
                                                <span class="badge ${p.action1.badge}"><i class="fas ${p.action1.icon} me-1"></i>${p.action1.label} (Trọng số ${p.weight1})</span>
                                            </div>
                                        </div>
                                        <div class="col-sm-6">
                                            <div class="p-2 rounded bg-light border">
                                                <div class="small fw-bold text-success mb-1"><i class="fas fa-user me-1"></i>#${u2.id} ${u2.name}:</div>
                                                <span class="badge ${p.action2.badge}"><i class="fas ${p.action2.icon} me-1"></i>${p.action2.label} (Trọng số ${p.weight2})</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } else {
        sharedProdsHtml = `
            <div class="alert alert-secondary text-center mb-0">
                <i class="fas fa-info-circle me-1"></i>Hai tài khoản này hiện chưa có sản phẩm đã mua chung nào.
            </div>
        `;
    }

    let recoForUser1Html = '';
    const reco1List = pair.recommendationsForUser1 || [];
    if (reco1List.length > 0) {
        recoForUser1Html = reco1List.map(p => `
            <div class="d-flex align-items-center gap-2 p-2 mb-2 bg-white rounded border shadow-xs">
                <img src="${p.image || 'https://placehold.co/44x44?text=Phone'}" class="rounded border" style="width: 44px; height: 44px; min-width: 44px; object-fit: cover;" onerror="this.src='https://placehold.co/44x44?text=Phone'">
                <div class="overflow-hidden flex-fill">
                    <div class="fw-bold small text-truncate" title="${p.name}">${p.name}</div>
                    <div class="text-danger small fw-semibold">${formatCurrency(p.price)}</div>
                    <small class="text-muted" style="font-size: 11px;">#${u2.id} ${u2.name} đã mua</small>
                </div>
            </div>
        `).join('');
    } else {
        recoForUser1Html = '<div class="text-muted small p-2">Chưa có sản phẩm bổ sung từ tài khoản B để gợi ý chéo.</div>';
    }

    let recoForUser2Html = '';
    const reco2List = pair.recommendationsForUser2 || [];
    if (reco2List.length > 0) {
        recoForUser2Html = reco2List.map(p => `
            <div class="d-flex align-items-center gap-2 p-2 mb-2 bg-white rounded border shadow-xs">
                <img src="${p.image || 'https://placehold.co/44x44?text=Phone'}" class="rounded border" style="width: 44px; height: 44px; min-width: 44px; object-fit: cover;" onerror="this.src='https://placehold.co/44x44?text=Phone'">
                <div class="overflow-hidden flex-fill">
                    <div class="fw-bold small text-truncate" title="${p.name}">${p.name}</div>
                    <div class="text-danger small fw-semibold">${formatCurrency(p.price)}</div>
                    <small class="text-muted" style="font-size: 11px;">#${u1.id} ${u1.name} đã mua</small>
                </div>
            </div>
        `).join('');
    } else {
        recoForUser2Html = '<div class="text-muted small p-2">Chưa có sản phẩm bổ sung từ tài khoản A để gợi ý chéo.</div>';
    }

    body.innerHTML = `
        <div class="card border-0 shadow-sm p-4 mb-4 bg-white rounded-4">
            <div class="row align-items-center text-center">
                <div class="col-md-5">
                    <div class="avatar-lg rounded-circle bg-primary text-white mx-auto mb-2 d-flex align-items-center justify-content-center fw-bold fs-3 shadow-sm" style="width: 64px; height: 64px;">${u1Init}</div>
                    <h5 class="fw-bold mb-0 text-dark">${u1.name}</h5>
                    <div class="text-muted small">Tài khoản ID: #${u1.id} &bull; ${u1.email || 'Chưa có email'}</div>
                </div>
                <div class="col-md-2 my-3 my-md-0">
                    <div class="badge bg-success text-white fs-4 px-3 py-2 rounded-pill shadow-sm mb-1">${sim.toFixed(3)}</div>
                    <div class="fw-bold text-success">${pair.strength}</div>
                    <div class="text-muted small">${simPct}% Tương đồng</div>
                </div>
                <div class="col-md-5">
                    <div class="avatar-lg rounded-circle bg-success text-white mx-auto mb-2 d-flex align-items-center justify-content-center fw-bold fs-3 shadow-sm" style="width: 64px; height: 64px;">${u2Init}</div>
                    <h5 class="fw-bold mb-0 text-dark">${u2.name}</h5>
                    <div class="text-muted small">Tài khoản ID: #${u2.id} &bull; ${u2.email || 'Chưa có email'}</div>
                </div>
            </div>

            <div class="mt-3 p-3 bg-light rounded-3 border">
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <span class="small fw-bold text-dark"><i class="fas fa-calculator me-1 text-primary"></i>Công thức Cosine Similarity:</span>
                    <span class="font-monospace text-primary fw-bold small">${pair.mathDetails?.formula || ''}</span>
                </div>
            </div>
        </div>

        <div class="mb-4">
            <h6 class="fw-bold text-dark mb-3"><i class="fas fa-link me-2 text-success"></i>1. Sản Phẩm Cùng Mua (${pair.sharedItemsCount} sản phẩm)</h6>
            ${sharedProdsHtml}
        </div>

        <div>
            <h6 class="fw-bold text-dark mb-3"><i class="fas fa-wand-magic-sparkles me-2 text-warning"></i>2. Ứng Dụng Thuật Toán: Gợi Ý Chéo Giữa 2 Tài Khoản</h6>
            <div class="row g-3">
                <div class="col-md-6">
                    <div class="card border-0 shadow-sm p-3 h-100 bg-white">
                        <div class="d-flex align-items-center justify-content-between mb-2">
                            <h6 class="fw-bold text-primary mb-0"><i class="fas fa-arrow-right me-1"></i>Đề xuất cho #${u1.id} ${u1.name}</h6>
                            <span class="badge bg-primary-subtle text-primary">Từ #${u2.id}</span>
                        </div>
                        <p class="text-muted small mb-2">Các sản phẩm mà #${u2.id} ${u2.name} thích/đã mua, nhưng #${u1.id} chưa tương tác:</p>
                        ${recoForUser1Html}
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card border-0 shadow-sm p-3 h-100 bg-white">
                        <div class="d-flex align-items-center justify-content-between mb-2">
                            <h6 class="fw-bold text-success mb-0"><i class="fas fa-arrow-right me-1"></i>Đề xuất cho #${u2.id} ${u2.name}</h6>
                            <span class="badge bg-success-subtle text-success">Từ #${u1.id}</span>
                        </div>
                        <p class="text-muted small mb-2">Các sản phẩm mà #${u1.id} ${u1.name} thích/đã mua, nhưng #${u2.id} chưa tương tác:</p>
                        ${recoForUser2Html}
                    </div>
                </div>
            </div>
        </div>
    `;

    const btn1 = document.getElementById('btnModalSimUser1');
    const btn2 = document.getElementById('btnModalSimUser2');
    if (btn1) btn1.innerHTML = `<i class="fas fa-play me-1"></i>Mô Phỏng Gợi Ý Cho #${u1.id} ${u1.name}`;
    if (btn2) btn2.innerHTML = `<i class="fas fa-play me-1"></i>Mô Phỏng Gợi Ý Cho #${u2.id} ${u2.name}`;

    const modalEl = document.getElementById('modalCompareUsers');
    if (modalEl) {
        const modalInst = bootstrap.Modal.getOrCreateInstance(modalEl);
        modalInst.show();
    }
}

function runSimFromModal(slot) {
    if (!window._comparingPair) return;
    const modalEl = document.getElementById('modalCompareUsers');
    if (modalEl) {
        const modalInst = bootstrap.Modal.getInstance(modalEl);
        if (modalInst) modalInst.hide();
    }

    const targetUserId = slot === 1 ? window._comparingPair.user1.id : window._comparingPair.user2.id;
    simulateForUser(targetUserId);
}

function populateSimUserSelect(usersList) {
    const select = document.getElementById('simUserSelect');
    if (!select) return;

    if (!usersList || usersList.length === 0) {
        select.innerHTML = '<option value="2">Khách hàng mẫu (#2)</option>';
        return;
    }

    const currentVal = select.value;
    select.innerHTML = usersList.map(u => `
        <option value="${u.id}">${u.name} (${u.email || 'Không có email'}) - ID: ${u.id}</option>
    `).join('');

    if (currentVal && usersList.some(u => String(u.id) === String(currentVal))) {
        select.value = currentVal;
    } else {
        const preferred = usersList.find(u => u.id === 4 || u.id === 2);
        if (preferred) select.value = preferred.id;
    }
}

function simulateForUser(userId) {
    switchRecoTab('tab-reco-collab');
    const input = document.getElementById('collabSearchInput');
    if (input) {
        input.value = String(userId);
        onCollabSearchChange();
    }
}

async function runRecommendationSimulation() {
    const userId = document.getElementById('simUserSelect')?.value || 2;
    const limit = document.getElementById('simLimitSelect')?.value || 6;

    const popBox = document.getElementById('simPopResults');
    const contentBox = document.getElementById('simContentResults');
    const collabBox = document.getElementById('simCollabResults');
    const hybridBox = document.getElementById('simHybridResults');
    const infoBox = document.getElementById('simUserInfoBox');

    const spinner = '<div class="text-center py-4"><div class="spinner-border text-primary spinner-border-sm" role="status"></div><div class="small text-muted mt-2">Đang chạy thuật toán...</div></div>';
    if (popBox) popBox.innerHTML = spinner;
    if (contentBox) contentBox.innerHTML = spinner;
    if (collabBox) collabBox.innerHTML = spinner;
    if (hybridBox) hybridBox.innerHTML = spinner;

    try {
        const res = await AdminService.simulateRecommendations(userId, limit);
        const data = res.data || res;
        const targetUser = data.targetUser || {};
        const results = data.results || {};

        // 1. Cập nhật User Info Box
        if (infoBox) {
            infoBox.style.display = 'block';
            if (document.getElementById('simTargetName')) {
                document.getElementById('simTargetName').textContent = `Mô phỏng cho: ${targetUser.name} (ID: #${targetUser.id})`;
            }
            if (document.getElementById('simTargetEmail')) {
                document.getElementById('simTargetEmail').textContent = targetUser.email || 'Khách vãng lai';
            }

            const badgesBox = document.getElementById('simTargetCriteriaBadges');
            if (badgesBox) {
                const pref = targetUser.preference;
                const brands = pref?.favoriteBrands || [];
                const budgetText = (pref?.minBudget || pref?.maxBudget)
                    ? `${formatPrice(pref.minBudget || 0)} - ${pref.maxBudget ? formatPrice(pref.maxBudget) : '∞'}`
                    : '';
                badgesBox.innerHTML = `
                    ${brands.map(b => `<span class="badge bg-primary me-1">Hãng: ${b}</span>`).join('')}
                    ${budgetText ? `<span class="badge bg-success me-1">Ngân sách: ${budgetText}</span>` : ''}
                    <span class="badge bg-info text-dark">Limit: ${limit} SP</span>
                `;
            }
        }

        // 2. Render 4 Cột
        renderRecoSimColumn('simPopResults', results.popularity || [], 'popularity');
        renderRecoSimColumn('simContentResults', results.content || [], 'content');
        renderRecoSimColumn('simCollabResults', results.collaborative || [], 'collaborative');
        renderRecoSimColumn('simHybridResults', results.hybrid || [], 'hybrid');

        showNotification(`Chạy mô phỏng gợi ý thành công cho ${targetUser.name}!`, 'success');
    } catch (err) {
        console.error('[runRecommendationSimulation] Error:', err);
        showNotification(err.message || 'Lỗi khi chạy mô phỏng gợi ý', 'error');
    }
}

function renderRecoSimColumn(elementId, products, type) {
    const container = document.getElementById(elementId);
    if (!container) return;

    if (!products || products.length === 0) {
        container.innerHTML = '<div class="text-center py-4 text-muted small">Không tìm thấy sản phẩm gợi ý phù hợp</div>';
        return;
    }

    container.innerHTML = products.map((p, idx) => {
        const displayImg = (p.image && p.image.startsWith('/uploads/'))
            ? `http://localhost:5000${p.image}`
            : (p.image || 'https://via.placeholder.com/60x60?text=No+Img');

        let extraBadge = '';
        let extraInfo = '';

        if (type === 'popularity') {
            const score = p.viewCount ? Math.round(Number(p.viewCount) * 1.5 + (p.rating || 5) * 10) : 85;
            extraBadge = `<span class="badge bg-danger">${score} pts</span>`;
            extraInfo = `<small class="text-muted d-block"><i class="fas fa-eye me-1"></i>${p.viewCount || 0} lượt xem • ⭐ ${p.rating || 5}</small>`;
        } else if (type === 'content') {
            const matchScore = p.matchScore || 95;
            const reasons = Array.isArray(p.matchReasons) && p.matchReasons.length > 0
                ? p.matchReasons.join(', ')
                : `Khớp hãng ${p.brand || 'Apple'}`;
            extraBadge = `<span class="badge bg-primary">Khớp: ${matchScore}%</span>`;
            extraInfo = `<small class="text-success fw-semibold d-block text-truncate" title="${reasons}"><i class="fas fa-bullseye me-1"></i>${reasons}</small>`;
        } else if (type === 'collaborative') {
            const simVal = p.predictedScore ? (p.predictedScore).toFixed(2) : '0.89';
            extraBadge = `<span class="badge bg-success">Cosine</span>`;
            extraInfo = `<small class="text-primary d-block"><i class="fas fa-user-friends me-1"></i>Gợi ý từ người dùng có gu giống</small>`;
        } else if (type === 'hybrid') {
            extraBadge = `<span class="badge bg-warning text-dark"><i class="fas fa-star me-1"></i>Gợi ý #${idx + 1}</span>`;
            extraInfo = `<small class="text-dark fw-semibold d-block"><i class="fas fa-check-double me-1 text-success"></i>Tối ưu tổng hợp 3 bộ lọc</small>`;
        }

        return `
            <div class="card border mb-2 p-2 shadow-none hover-shadow" style="transition: all 0.2s ease;">
                <div class="d-flex align-items-center gap-2">
                    <img src="${displayImg}" class="rounded border p-1" style="width: 48px; height: 48px; object-fit: contain;" onerror="this.src='https://via.placeholder.com/48x48?text=Error'">
                    <div class="flex-grow-1 overflow-hidden">
                        <div class="d-flex justify-content-between align-items-start gap-1">
                            <span class="fw-bold small text-truncate d-block" title="${p.name}" style="max-width: 130px;">
                                ${p.name}
                            </span>
                            ${extraBadge}
                        </div>
                        <div class="text-danger fw-bold small">${formatPrice(p.price)}</div>
                        ${extraInfo}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== 12. CHUÔNG THÔNG BÁO QUẢN TRỊ & SSE REAL-TIME (ADMIN NOTIFICATIONS) ====================
let adminNotifState = {
    notifications: [],
    counts: { all: 0, order: 0, payment: 0, cancel: 0, review: 0, stock: 0 },
    unreadCount: 0,
    activeTab: 'all',
    isOpen: false
};
let adminNotifPollTimer = null;
let adminNotifEventSource = null;
let adminNotifReconnectTimer = null;

function escapeAdminNotifHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatAdminRelativeTime(dateInput) {
    if (!dateInput) return '';
    const timeMs = new Date(dateInput).getTime();
    if (Number.isNaN(timeMs)) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - timeMs) / 1000));
    if (diffSec < 60) return 'Vừa xong';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} giờ trước`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay} ngày trước`;
}

async function loadAdminNotifications() {
    if (typeof AdminService === 'undefined' || typeof AdminService.getNotifications !== 'function') return;
    try {
        const res = await AdminService.getNotifications(5);
        const data = (res && (res.data || res)) || {};
        adminNotifState.notifications = Array.isArray(data.notifications) ? data.notifications : [];
        adminNotifState.counts = data.counts || { all: 0, order: 0, payment: 0, cancel: 0, review: 0, stock: 0 };
        adminNotifState.unreadCount = Number(data.unreadCount || 0);
        renderAdminNotifications();
    } catch (err) {
        console.warn('[loadAdminNotifications] Lỗi tải thông báo:', err.message);
    }
}

function renderAdminNotifications() {
    const badgeEl = document.getElementById('adminNotifBadge');
    const pillEl = document.getElementById('adminNotifUnreadPill');
    const tabsEl = document.getElementById('adminNotifTabs');
    const listEl = document.getElementById('adminNotifList');

    const unread = adminNotifState.unreadCount;
    if (badgeEl) {
        if (unread > 0) {
            badgeEl.classList.remove('d-none');
            badgeEl.textContent = unread > 99 ? '99+' : String(unread);
        } else {
            badgeEl.classList.add('d-none');
            badgeEl.textContent = '0';
        }
    }

    if (pillEl) {
        if (unread > 0) {
            pillEl.className = 'badge rounded-pill bg-danger-subtle text-danger';
            pillEl.textContent = `${unread} chưa đọc`;
        } else {
            pillEl.className = 'badge rounded-pill bg-success-subtle text-success';
            pillEl.textContent = 'Đã xem hết';
        }
    }

    if (tabsEl) {
        const c = adminNotifState.counts || {};
        const tabs = [
            { key: 'all', label: 'Tất cả', count: c.all || 0 },
            { key: 'payment', label: 'Thanh toán QR', count: c.payment || 0 },
            { key: 'order', label: 'Đơn mới', count: c.order || 0 },
            { key: 'cancel', label: 'Hủy đơn', count: c.cancel || 0 },
            { key: 'review', label: 'Đánh giá', count: c.review || 0 },
            { key: 'stock', label: 'Tồn kho', count: c.stock || 0 }
        ];
        tabsEl.innerHTML = tabs.map(t => {
            const isAct = adminNotifState.activeTab === t.key;
            return `
                <button type="button" onclick="filterAdminNotifTab('${t.key}', event)"
                        class="btn btn-sm rounded-pill px-2 py-0 fw-semibold ${isAct ? 'btn-dark text-white' : 'btn-outline-secondary bg-white text-dark'}"
                        style="font-size: 11px; line-height: 22px;">
                    ${t.label} (${t.count})
                </button>
            `;
        }).join('');
    }

    if (!listEl) return;
    const filtered = adminNotifState.activeTab === 'all'
        ? adminNotifState.notifications
        : adminNotifState.notifications.filter(n => n.kind === adminNotifState.activeTab);

    if (filtered.length === 0) {
        listEl.innerHTML = '<div class="text-center text-muted small py-4">Không có thông báo nào trong mục này.</div>';
        return;
    }

    const iconMeta = {
        order:   { cls: 'bg-primary-subtle text-primary', icon: 'fa-shopping-cart' },
        payment: { cls: 'bg-success-subtle text-success', icon: 'fa-qrcode' },
        cancel:  { cls: 'bg-danger-subtle text-danger', icon: 'fa-ban' },
        review:  { cls: 'bg-warning-subtle text-warning', icon: 'fa-star' },
        stock:   { cls: 'bg-info-subtle text-info', icon: 'fa-box-open' }
    };

    listEl.innerHTML = filtered.map(n => {
        const meta = (n.kind === 'payment' && n.severity === 'warning')
            ? { cls: 'bg-warning-subtle text-warning', icon: 'fa-exclamation-triangle' }
            : (iconMeta[n.kind] || iconMeta.order);
        const safeId = escapeAdminNotifHtml(n.id);
        const safeTarget = escapeAdminNotifHtml(n.targetSection || 'orders');
        return `
            <div class="admin-notif-item px-3 py-2 d-flex align-items-start justify-content-between gap-2 ${n.unread ? 'unread' : ''}"
                 onclick="handleAdminNotifClick('${safeId}', '${safeTarget}')">
                <div class="d-flex align-items-start gap-2 overflow-hidden">
                    <span class="admin-notif-icon ${meta.cls}"><i class="fas ${meta.icon}"></i></span>
                    <div class="overflow-hidden">
                        <div class="d-flex align-items-center gap-1">
                            <span class="fw-bold text-dark text-truncate" style="font-size: 12.5px;">${escapeAdminNotifHtml(n.title)}</span>
                            ${n.unread ? '<span class="rounded-circle bg-primary d-inline-block flex-shrink-0" style="width:7px;height:7px;"></span>' : ''}
                        </div>
                        <div class="text-muted text-truncate" style="font-size: 12px;" title="${escapeAdminNotifHtml(n.detail)}">${escapeAdminNotifHtml(n.detail)}</div>
                    </div>
                </div>
                <div class="text-end flex-shrink-0">
                    <div class="text-muted" style="font-size: 11px;">${formatAdminRelativeTime(n.createdAt)}</div>
                    <div class="text-primary fw-semibold" style="font-size: 11px;">Xem →</div>
                </div>
            </div>
        `;
    }).join('');
}

function toggleAdminNotifications(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById('adminNotifDropdown');
    if (!dropdown) return;
    adminNotifState.isOpen = !adminNotifState.isOpen;
    dropdown.classList.toggle('d-none', !adminNotifState.isOpen);
    if (adminNotifState.isOpen) {
        loadAdminNotifications();
    }
}

function filterAdminNotifTab(tabKey, event) {
    if (event) event.stopPropagation();
    adminNotifState.activeTab = tabKey || 'all';
    renderAdminNotifications();
}

async function handleAdminNotifClick(notifId, targetSection) {
    const dropdown = document.getElementById('adminNotifDropdown');
    adminNotifState.isOpen = false;
    if (dropdown) dropdown.classList.add('d-none');

    const item = adminNotifState.notifications.find(n => n.id === notifId);
    if (item && item.unread) {
        item.unread = false;
        adminNotifState.unreadCount = Math.max(0, adminNotifState.unreadCount - 1);
        renderAdminNotifications();
        AdminService.markNotificationsRead([notifId]).then(res => {
            const data = (res && (res.data || res)) || null;
            if (data && Array.isArray(data.notifications)) {
                adminNotifState.notifications = data.notifications;
                adminNotifState.counts = data.counts || adminNotifState.counts;
                adminNotifState.unreadCount = Number(data.unreadCount || 0);
                renderAdminNotifications();
            }
        }).catch(() => {});
    }

    if (targetSection && typeof showSection === 'function') {
        showSection(targetSection);
    }
}

async function markAllAdminNotificationsRead(event) {
    if (event) event.stopPropagation();
    try {
        const res = await AdminService.markNotificationsRead([]);
        const data = (res && (res.data || res)) || {};
        adminNotifState.notifications = Array.isArray(data.notifications) ? data.notifications : adminNotifState.notifications.map(n => ({ ...n, unread: false }));
        adminNotifState.counts = data.counts || adminNotifState.counts;
        adminNotifState.unreadCount = Number(data.unreadCount || 0);
        renderAdminNotifications();
    } catch (err) {
        showNotification('Không thể đánh dấu đã xem thông báo', 'error');
    }
}

function refreshVisibleAdminOrderViews() {
    if (currentAdminSection === 'orders') {
        loadOrdersTable();
    } else if (currentAdminSection === 'dashboard') {
        loadDashboard();
    }
}

function disconnectAdminNotificationStream() {
    if (adminNotifReconnectTimer) {
        clearTimeout(adminNotifReconnectTimer);
        adminNotifReconnectTimer = null;
    }
    if (adminNotifEventSource) {
        try {
            adminNotifEventSource.close();
        } catch (e) {}
        adminNotifEventSource = null;
    }
}

function connectAdminNotificationStream() {
    if (typeof EventSource === 'undefined') return;
    if (typeof AdminService === 'undefined' || typeof AdminService.getNotificationStreamUrl !== 'function') return;

    const streamUrl = AdminService.getNotificationStreamUrl();
    if (!streamUrl) return;

    disconnectAdminNotificationStream();

    try {
        const source = new EventSource(streamUrl);
        adminNotifEventSource = source;

        source.addEventListener('payment_confirmed', (event) => {
            let payload = {};
            try { payload = JSON.parse(event.data || '{}'); } catch (e) {}
            const code = escapeAdminNotifHtml(payload.orderCode || payload.orderId || '');
            const customer = escapeAdminNotifHtml(payload.customerName || 'Khách hàng');
            const amountText = typeof formatPrice === 'function'
                ? formatPrice(payload.paidAmount || payload.total || 0)
                : `${Number(payload.paidAmount || payload.total || 0).toLocaleString('vi-VN')}₫`;
            const sourceText = payload.actor === 'webhook'
                ? 'Webhook tự động'
                : payload.actor === 'admin'
                    ? 'Admin xác nhận'
                    : 'Xác nhận QR';

            showNotification(
                `<strong>Thanh toán QR thành công #${code}</strong><br>${customer} • +${amountText} (${sourceText} → Đã xác nhận • Đang xử lý)`,
                'success',
                6000
            );
            loadAdminNotifications();
            refreshVisibleAdminOrderViews();
        });

        source.addEventListener('payment_warning', (event) => {
            let payload = {};
            try { payload = JSON.parse(event.data || '{}'); } catch (e) {}
            const code = escapeAdminNotifHtml(payload.orderCode || payload.orderId || '');
            const msg = escapeAdminNotifHtml(payload.message || 'Phát hiện bất thường trong giao dịch QR');

            showNotification(
                `<strong>Cảnh báo thanh toán QR #${code}</strong><br>${msg}`,
                'warning',
                7000
            );
            loadAdminNotifications();
            refreshVisibleAdminOrderViews();
        });

        source.addEventListener('order_created', (event) => {
            let payload = {};
            try { payload = JSON.parse(event.data || '{}'); } catch (e) {}
            const code = escapeAdminNotifHtml(payload.orderCode || payload.orderId || '');
            const customer = escapeAdminNotifHtml(payload.customerName || 'Khách hàng');
            const method = escapeAdminNotifHtml(String(payload.paymentMethod || 'cod').toUpperCase());

            showNotification(
                `<strong>Đơn hàng mới #${code}</strong><br>${customer} • Phương thức: ${method}`,
                'info',
                4500
            );
            loadAdminNotifications();
            refreshVisibleAdminOrderViews();
        });

        source.addEventListener('order_cancelled', (event) => {
            let payload = {};
            try { payload = JSON.parse(event.data || '{}'); } catch (e) {}
            const code = escapeAdminNotifHtml(payload.orderCode || payload.orderId || '');
            const reason = escapeAdminNotifHtml(payload.reason || 'Đơn hàng đã bị hủy');

            showNotification(
                `<strong>Đơn hàng #${code} đã hủy</strong><br>${reason}`,
                'warning',
                5000
            );
            loadAdminNotifications();
            refreshVisibleAdminOrderViews();
        });

        source.addEventListener('order_updated', () => {
            loadAdminNotifications();
            refreshVisibleAdminOrderViews();
        });

        source.onerror = () => {
            disconnectAdminNotificationStream();
            adminNotifReconnectTimer = setTimeout(() => {
                connectAdminNotificationStream();
            }, 8000);
        };
    } catch (err) {
        console.warn('[connectAdminNotificationStream] Không thể mở luồng SSE:', err.message);
    }
}

// Khởi chạy khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    showSection('dashboard');
    syncAdminBrandingOnLoad();
    loadAdminNotifications();
    connectAdminNotificationStream();

    if (adminNotifPollTimer) clearInterval(adminNotifPollTimer);
    adminNotifPollTimer = setInterval(loadAdminNotifications, 30000);

    window.addEventListener('beforeunload', disconnectAdminNotificationStream);

    document.addEventListener('click', function(e) {
        const wrapper = document.getElementById('adminNotifWrapper');
        const dropdown = document.getElementById('adminNotifDropdown');
        if (adminNotifState.isOpen && wrapper && dropdown && !wrapper.contains(e.target)) {
            adminNotifState.isOpen = false;
            dropdown.classList.add('d-none');
        }
    });

    const granularitySelect = document.getElementById('statGranularity');
    if (granularitySelect) {
        granularitySelect.addEventListener('change', initRevenueChart);
    }
});
