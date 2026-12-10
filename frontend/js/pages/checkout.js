/**
 * Checkout Page Controller
 * Quản lý Sổ địa chỉ (lưu địa chỉ đầu làm mặc định, chọn/thêm/đặt mặc định/xóa),
 * danh mục hành chính Việt Nam 2 cấp 2026 (34 Tỉnh/Thành phố & 3.321 Phường/Xã/Đặc khu),
 * và gửi yêu cầu tạo đơn hàng tới OrderService -> Node.js REST API.
 */

let cartItems = [];
let savedAddresses = [];
let selectedAddressId = null;
let isAddingNewAddress = false;
let currentUserEmail = '';

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getAddressTypeLabel(type) {
    if (type === 'office') return 'Văn phòng';
    if (type === 'other') return 'Khác';
    return 'Nhà riêng';
}

function formatSavedAddressText(addr) {
    if (!addr) return '';
    return [addr.streetAddress, addr.ward, addr.district, addr.province]
        .map(v => String(v || '').trim())
        .filter(Boolean)
        .join(', ');
}

/**
 * Khởi tạo danh sách 34 Tỉnh/Thành phố và Phường/Xã/Đặc khu (mô hình 2 cấp 2025-2026)
 */
function initVietnamAddressSelectors() {
    const citySelect = document.getElementById('customerCity');
    const wardSelect = document.getElementById('customerWard');
    if (!citySelect || !wardSelect) return;

    const provinces = Array.isArray(window.VN_PROVINCES_2026) ? window.VN_PROVINCES_2026 : [];
    const sortedProvinces = [...provinces].sort((a, b) => a.name.localeCompare(b.name, 'vi'));

    citySelect.innerHTML = '<option value="">-- Chọn Tỉnh/Thành phố (34) --</option>' +
        sortedProvinces.map(p => `<option value="${escapeHtml(p.name)}" data-code="${p.code}">${escapeHtml(p.name)}</option>`).join('');

    const renderWardsForProvince = (provinceName) => {
        const selected = provinces.find(p => p.name === provinceName);
        if (!selected || !Array.isArray(selected.wards)) {
            wardSelect.innerHTML = '<option value="">-- Chọn Phường/Xã/Đặc khu --</option>';
            wardSelect.disabled = true;
            updateDeliveryPreview();
            return;
        }
        const sortedWards = [...selected.wards].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
        wardSelect.innerHTML = `<option value="">-- Chọn Phường/Xã/Đặc khu (${sortedWards.length}) --</option>` +
            sortedWards.map(w => `<option value="${escapeHtml(w.name)}">${escapeHtml(w.name)}</option>`).join('');
        wardSelect.disabled = false;
        updateDeliveryPreview();
    };

    citySelect.addEventListener('change', () => {
        renderWardsForProvince(citySelect.value);
    });
    wardSelect.addEventListener('change', updateDeliveryPreview);

    ['customerName', 'customerPhone', 'customerAddress'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', updateDeliveryPreview);
    });

    // Mặc định chọn Thành phố Hồ Chí Minh để hiển thị sẵn danh sách Phường/Xã/Đặc khu
    if (provinces.some(p => p.name === 'Thành phố Hồ Chí Minh')) {
        citySelect.value = 'Thành phố Hồ Chí Minh';
        renderWardsForProvince('Thành phố Hồ Chí Minh');
    }
}

/**
 * Tải Sổ địa chỉ của khách hàng từ Backend
 */
async function loadSavedAddresses() {
    if (typeof PersonalizationService === 'undefined') {
        savedAddresses = [];
        renderAddressSection();
        return;
    }

    try {
        const res = await PersonalizationService.getAddresses();
        const list = (res && (res.data || res.addresses || (Array.isArray(res) ? res : []))) || [];
        savedAddresses = Array.isArray(list) ? list : [];

        if (savedAddresses.length > 0) {
            const defaultAddr = savedAddresses.find(a => Boolean(a.isDefault)) || savedAddresses[0];
            selectedAddressId = Number(defaultAddr.id);
        } else {
            selectedAddressId = null;
        }
    } catch (err) {
        console.warn('[loadSavedAddresses] Không thể tải sổ địa chỉ:', err.message);
        savedAddresses = [];
        selectedAddressId = null;
    }

    isAddingNewAddress = false;
    renderAddressSection();
}

/**
 * Hiển thị khu vực Chọn địa chỉ đã lưu / Form nhập địa chỉ đầu tiên hoặc thêm mới
 */
function renderAddressSection() {
    const listWrap = document.getElementById('savedAddressListWrapper');
    const formWrap = document.getElementById('addressFormWrapper');
    const btnAdd = document.getElementById('btnToggleAddAddress');
    const btnCancel = document.getElementById('btnCancelNewAddress');
    const defaultRow = document.getElementById('defaultCheckboxRow');
    const saveNewActions = document.getElementById('saveNewAddressActions');
    const banner = document.getElementById('addressContextBanner');
    const formTitle = document.getElementById('addressFormTitle');

    if (!listWrap || !formWrap) return;

    if (savedAddresses.length === 0) {
        listWrap.classList.add('d-none');
        if (btnAdd) btnAdd.classList.add('d-none');
        formWrap.classList.remove('d-none');
        if (btnCancel) btnCancel.classList.add('d-none');
        if (defaultRow) defaultRow.classList.add('d-none');
        if (saveNewActions) {
            saveNewActions.classList.add('d-none');
            saveNewActions.classList.remove('d-flex');
        }
        if (formTitle) formTitle.textContent = 'Nhập địa chỉ nhận hàng (lưu làm mặc định)';
        if (banner) {
            banner.innerHTML = '<i class="fas fa-info-circle text-primary me-1"></i>Bạn chưa có địa chỉ nào trong Sổ địa chỉ. Khi bấm <strong>Đặt hàng</strong>, địa chỉ đầu tiên này sẽ tự động được lưu làm <strong>Mặc định</strong>.';
        }
        prefillFormWithUser();
    } else {
        const sorted = [...savedAddresses].sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)));
        listWrap.classList.remove('d-none');
        if (btnAdd) btnAdd.classList.remove('d-none');
        if (banner) {
            banner.innerHTML = '<i class="fas fa-check-circle text-success me-1"></i>Hệ thống tự động chọn <strong>Địa chỉ mặc định</strong>. Bạn có thể chọn địa chỉ khác hoặc bấm <strong>+ Thêm địa chỉ mới</strong>.';
        }

        listWrap.innerHTML = sorted.map(addr => {
            const addrId = Number(addr.id);
            const isSelected = addrId === Number(selectedAddressId);
            const fullAddr = formatSavedAddressText(addr);
            const typeLabel = getAddressTypeLabel(addr.addressType);

            const cardStyle = isSelected
                ? 'cursor: pointer; background-color: #f0f7ff; border: 1.5px solid #0066cc;'
                : 'cursor: pointer; background-color: #ffffff; border: 1px solid #dee2e6;';

            return `
                <div class="p-3 rounded-3 mb-2"
                     style="${cardStyle}" onclick="selectSavedAddress(${addrId})">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                        <div class="d-flex align-items-start gap-2">
                            <input class="form-check-input mt-1 flex-shrink-0" type="radio" name="selectedSavedAddress" ${isSelected ? 'checked' : ''}>
                            <div>
                                <div class="d-flex flex-wrap align-items-center gap-2">
                                    <span class="fw-bold text-dark">${escapeHtml(addr.receiverName)}</span>
                                    <span class="small text-muted">• ${escapeHtml(addr.receiverPhone)}</span>
                                    <span class="badge bg-white text-dark border">${escapeHtml(typeLabel)}</span>
                                    ${addr.isDefault ? '<span class="badge bg-primary text-white">Mặc định</span>' : ''}
                                </div>
                                <div class="small text-muted mt-1">${escapeHtml(fullAddr)}</div>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-2 flex-shrink-0" onclick="event.stopPropagation()">
                            ${!addr.isDefault ? `<button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" onclick="setSavedAddressDefault(${addrId})">Đặt mặc định</button>` : ''}
                            <button type="button" class="btn btn-link btn-sm p-0 text-danger text-decoration-none" onclick="deleteSavedAddress(${addrId})">Xóa</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        if (isAddingNewAddress) {
            formWrap.classList.remove('d-none');
            if (btnCancel) btnCancel.classList.remove('d-none');
            if (defaultRow) defaultRow.classList.remove('d-none');
            if (saveNewActions) {
                saveNewActions.classList.remove('d-none');
                saveNewActions.classList.add('d-flex');
            }
            if (formTitle) formTitle.textContent = 'Thêm địa chỉ giao hàng mới';
        } else {
            formWrap.classList.add('d-none');
        }
    }

    updateDeliveryPreview();
}

function prefillFormWithUser() {
    const user = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;
    if (!user) return;

    currentUserEmail = user.email || '';
    const nameEl = document.getElementById('customerName');
    const phoneEl = document.getElementById('customerPhone');
    const emailEl = document.getElementById('customerEmail');
    const addrEl = document.getElementById('customerAddress');

    if (nameEl && !nameEl.value) nameEl.value = user.name || '';
    if (phoneEl && !phoneEl.value) phoneEl.value = user.phone || '';
    if (emailEl && !emailEl.value) emailEl.value = user.email || '';
    if (addrEl && !addrEl.value && user.address) addrEl.value = user.address;
}

function selectSavedAddress(id) {
    selectedAddressId = Number(id);
    isAddingNewAddress = false;
    renderAddressSection();
}

async function setSavedAddressDefault(id) {
    try {
        await PersonalizationService.setDefaultAddress(id);
        await loadSavedAddresses();
        selectedAddressId = Number(id);
        renderAddressSection();
    } catch (err) {
        alert(err.message || 'Không thể đặt địa chỉ mặc định.');
    }
}

async function deleteSavedAddress(id) {
    if (!window.confirm('Bạn có chắc muốn xóa địa chỉ này khỏi sổ địa chỉ?')) return;

    try {
        await PersonalizationService.deleteAddress(id);
        await loadSavedAddresses();
    } catch (err) {
        alert(err.message || 'Không thể xóa địa chỉ.');
    }
}

function openNewAddressForm() {
    isAddingNewAddress = true;
    const user = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;
    if (document.getElementById('customerName')) document.getElementById('customerName').value = user?.name || '';
    if (document.getElementById('customerPhone')) document.getElementById('customerPhone').value = user?.phone || '';
    if (document.getElementById('customerEmail')) document.getElementById('customerEmail').value = user?.email || '';
    if (document.getElementById('customerAddress')) document.getElementById('customerAddress').value = '';
    if (document.getElementById('chkSetDefaultAddress')) document.getElementById('chkSetDefaultAddress').checked = false;
    renderAddressSection();
}

function cancelNewAddressForm() {
    isAddingNewAddress = false;
    renderAddressSection();
}

function readAddressFormValues() {
    const name = document.getElementById('customerName')?.value?.trim() || '';
    const phone = document.getElementById('customerPhone')?.value?.trim() || '';
    const email = document.getElementById('customerEmail')?.value?.trim() || currentUserEmail || '';
    const streetAddress = document.getElementById('customerAddress')?.value?.trim() || '';
    const province = document.getElementById('customerCity')?.value?.trim() || '';
    const ward = document.getElementById('customerWard')?.value?.trim() || '';
    const addressType = document.querySelector('input[name="addressType"]:checked')?.value || 'home';
    const isDefault = Boolean(document.getElementById('chkSetDefaultAddress')?.checked);

    return { name, phone, email, streetAddress, province, ward, addressType, isDefault };
}

function isValidEmailFormat(email) {
    const cleaned = String(email || '').trim();
    if (!cleaned) return true; // Email không bắt buộc, nhưng nếu đã nhập thì phải đúng định dạng
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned);
}

function syncCheckoutEmailValidityUI() {
    const emailEl = document.getElementById('customerEmail');
    if (!emailEl) return true;
    const val = emailEl.value.trim();
    const ok = isValidEmailFormat(val);
    emailEl.classList.toggle('is-invalid', !ok);
    return ok;
}

function validateAddressFormValues(vals) {
    if (!vals.name || !vals.phone || !vals.streetAddress || !vals.province || !vals.ward) {
        alert('Vui lòng điền đầy đủ họ tên, số điện thoại, số nhà/tên đường, Tỉnh/Thành phố và Phường/Xã/Đặc khu!');
        return false;
    }
    if (!/^[0-9]{10,11}$/.test(vals.phone)) {
        alert('Số điện thoại không hợp lệ! Vui lòng nhập đúng 10-11 chữ số (VD: 0901234567).');
        return false;
    }
    if (vals.email && !isValidEmailFormat(vals.email)) {
        const emailEl = document.getElementById('customerEmail');
        if (emailEl) {
            emailEl.classList.add('is-invalid');
            emailEl.focus();
        }
        alert('Email không hợp lệ! Vui lòng nhập đúng định dạng có ký tự @ và tên miền (VD: example@gmail.com).');
        return false;
    }
    return true;
}

async function saveNewAddressFromCheckout() {
    const vals = readAddressFormValues();
    if (!validateAddressFormValues(vals)) return null;

    try {
        const res = await PersonalizationService.addAddress({
            receiverName: vals.name,
            receiverPhone: vals.phone,
            province: vals.province,
            district: '',
            ward: vals.ward,
            streetAddress: vals.streetAddress,
            addressType: vals.addressType,
            isDefault: savedAddresses.length === 0 ? true : vals.isDefault
        });
        const created = (res && (res.data || res.address || res)) || null;
        await loadSavedAddresses();
        if (created && created.id) {
            selectedAddressId = Number(created.id);
        }
        isAddingNewAddress = false;
        renderAddressSection();
        return created;
    } catch (err) {
        alert(err.message || 'Không thể lưu địa chỉ mới. Vui lòng kiểm tra lại!');
        return null;
    }
}

function updateDeliveryPreview() {
    const previewEl = document.getElementById('deliveryPreviewText');
    if (!previewEl) return;

    if (savedAddresses.length > 0 && !isAddingNewAddress) {
        const chosen = savedAddresses.find(a => Number(a.id) === Number(selectedAddressId)) || savedAddresses[0];
        if (chosen) {
            previewEl.innerHTML = `<span class="fw-semibold text-dark">${escapeHtml(chosen.receiverName)} (${escapeHtml(chosen.receiverPhone)})</span><br>${escapeHtml(formatSavedAddressText(chosen))}`;
            return;
        }
    }

    const vals = readAddressFormValues();
    const addrText = [vals.streetAddress, vals.ward, vals.province].filter(Boolean).join(', ');
    previewEl.innerHTML = `<span class="fw-semibold text-dark">${escapeHtml(vals.name || '---')} (${escapeHtml(vals.phone || '---')})</span><br>${escapeHtml(addrText || 'Chưa nhập địa chỉ nhận hàng')}`;
}

/**
 * Tải danh sách sản phẩm cần thanh toán và sổ địa chỉ
 */
async function loadCheckoutCart() {
    const summaryContainer = document.getElementById('orderSummary');
    if (!summaryContainer) return;

    if (typeof AuthService === 'undefined' || !AuthService.isAuthenticated()) {
        alert('Vui lòng đăng nhập mới được thêm vào giỏ hàng và thanh toán!');
        window.location.href = 'login.html';
        return;
    }

    try {
        const user = AuthService.getCurrentUser();
        if (user) {
            currentUserEmail = user.email || '';
        }

        const [fetchedCart] = await Promise.all([
            CartService.getCart(),
            loadSavedAddresses()
        ]);
        cartItems = fetchedCart || [];

        if (!cartItems || cartItems.length === 0) {
            alert('Giỏ hàng của bạn đang trống! Vui lòng chọn sản phẩm trước khi thanh toán.');
            window.location.href = 'sanpham.html';
            return;
        }

        // Render tóm tắt danh sách sản phẩm
        summaryContainer.innerHTML = cartItems.map(item => `
            <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                <div class="d-flex align-items-center">
                    <img src="${item.image}" alt="${escapeHtml(item.name)}" class="rounded me-2" style="width: 45px; height: 45px; object-fit: contain;">
                    <div>
                        <h6 class="mb-0 fs-6">${escapeHtml(item.name)}</h6>
                        <small class="text-muted">SL: ${item.quantity || 1} x ${formatPrice(item.price)}</small>
                    </div>
                </div>
                <span class="fw-bold">${formatPrice(Number(item.price) * (item.quantity || 1))}</span>
            </div>
        `).join('');

        const { subtotal } = CartService.calculateTotals(cartItems);
        const discount = Number(sessionStorage.getItem('tgdd_cart_discount') || 0);
        const finalTotal = Math.max(0, subtotal - discount);

        const subtotalEl = document.getElementById('subtotal');
        const discountEl = document.getElementById('discount');
        const totalAmountEl = document.getElementById('totalAmount');

        if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
        if (discountEl) discountEl.textContent = formatPrice(discount);
        if (totalAmountEl) totalAmountEl.textContent = formatPrice(finalTotal);
    } catch (err) {
        console.error('[loadCheckoutCart] Lỗi:', err);
    }
}

/**
 * Xử lý tạo đơn hàng khi submit form
 */
async function handleCheckout(e) {
    if (e) e.preventDefault();

    if (!cartItems || cartItems.length === 0) {
        alert('Giỏ hàng trống!');
        return false;
    }

    const note = document.getElementById('orderNote')?.value?.trim() || '';
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'cod';

    let customerName = '';
    let customerPhone = '';
    let customerEmail = currentUserEmail || '';
    let fullAddress = '';
    let shouldPersistNewAddress = false;
    let formValuesToPersist = null;

    if (savedAddresses.length > 0 && !isAddingNewAddress) {
        const chosen = savedAddresses.find(a => Number(a.id) === Number(selectedAddressId)) || savedAddresses[0];
        if (!chosen) {
            alert('Vui lòng chọn địa chỉ giao hàng!');
            return false;
        }
        customerName = chosen.receiverName;
        customerPhone = chosen.receiverPhone;
        fullAddress = formatSavedAddressText(chosen);
        if (customerEmail && !isValidEmailFormat(customerEmail)) {
            alert('Email tài khoản không hợp lệ (thiếu ký tự @ hoặc tên miền). Vui lòng cập nhật lại email đúng định dạng!');
            return false;
        }
    } else {
        const vals = readAddressFormValues();
        if (!validateAddressFormValues(vals)) {
            return false;
        }
        customerName = vals.name;
        customerPhone = vals.phone;
        customerEmail = vals.email;
        fullAddress = [vals.streetAddress, vals.ward, vals.province].filter(Boolean).join(', ');
        shouldPersistNewAddress = true;
        formValuesToPersist = vals;
    }

    const { subtotal } = CartService.calculateTotals(cartItems);
    const discount = Number(sessionStorage.getItem('tgdd_cart_discount') || 0);
    const total = Math.max(0, subtotal - discount);

    const orderData = {
        customer: {
            name: customerName,
            phone: customerPhone,
            email: customerEmail,
            address: fullAddress
        },
        items: cartItems.map(item => ({
            productId: String(item.id || item._id).startsWith('acc_') ? null : (item.id || item._id),
            name: item.name,
            price: item.price,
            quantity: item.quantity || 1,
            image: item.image
        })),
        paymentMethod,
        note,
        subtotal,
        discount,
        shippingFee: 0,
        total
    };

    const submitBtn = document.getElementById('btnPlaceOrder') || document.querySelector('button[onclick="placeOrder()"]') || document.querySelector('#checkoutForm button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang tạo đơn hàng...';
    }

    try {
        // Nếu là địa chỉ đầu tiên hoặc khách nhập mới trực tiếp -> lưu vào Sổ địa chỉ (địa chỉ đầu tiên tự thành Mặc định)
        if (shouldPersistNewAddress && formValuesToPersist && typeof PersonalizationService !== 'undefined') {
            try {
                await PersonalizationService.addAddress({
                    receiverName: formValuesToPersist.name,
                    receiverPhone: formValuesToPersist.phone,
                    province: formValuesToPersist.province,
                    district: '',
                    ward: formValuesToPersist.ward,
                    streetAddress: formValuesToPersist.streetAddress,
                    addressType: formValuesToPersist.addressType,
                    isDefault: savedAddresses.length === 0 ? true : formValuesToPersist.isDefault
                });
            } catch (addrErr) {
                console.warn('[handleCheckout] Không thể lưu sổ địa chỉ tự động:', addrErr.message);
            }
        }

        const res = await OrderService.create(orderData);
        const order = res.data || res.order || res;
        const orderCode = order.code || order.orderCode || order.id || Date.now().toString();

        // Xóa giỏ hàng sau khi đặt thành công
        sessionStorage.removeItem('tgdd_cart_discount');
        await CartService.clearCart();

        // Chuyển hướng tới trang chi tiết đơn / thanh toán QR
        window.location.href = `order-success.html?code=${encodeURIComponent(orderCode)}`;
    } catch (err) {
        alert(err.message || 'Đặt hàng thất bại. Vui lòng thử lại!');
        if (submitBtn) {
            submitBtn.disabled = false;
            updatePaymentMethodUI();
        }
    }

    return false;
}

function updatePaymentMethodUI() {
    const method = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'cod';
    const isQr = method === 'banking' || method === 'momo';
    const hintEl = document.getElementById('qrPaymentPreviewHint');
    const submitBtn = document.getElementById('btnPlaceOrder');

    if (hintEl) {
        hintEl.classList.toggle('d-none', !isQr);
    }
    if (submitBtn && !submitBtn.disabled) {
        submitBtn.innerHTML = isQr
            ? '<i class="fas fa-qrcode me-1"></i> Đặt hàng & Thanh toán QR'
            : '<i class="fas fa-check-circle"></i> Đặt hàng';
    }
}

/**
 * Hàm gọi từ nút onclick="placeOrder()" trên trang checkout.html
 */
function placeOrder() {
    handleCheckout();
}

document.addEventListener('DOMContentLoaded', function() {
    initVietnamAddressSelectors();
    loadCheckoutCart();
    updatePaymentMethodUI();

    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
        radio.addEventListener('change', updatePaymentMethodUI);
    });

    const customerEmailInput = document.getElementById('customerEmail');
    if (customerEmailInput) {
        customerEmailInput.addEventListener('input', syncCheckoutEmailValidityUI);
        customerEmailInput.addEventListener('blur', syncCheckoutEmailValidityUI);
    }

    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handleCheckout);
    }
});
