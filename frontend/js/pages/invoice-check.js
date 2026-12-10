/**
 * Invoice / Order Tracking Page Controller
 * Tra cứu tiến độ đơn hàng trực tiếp qua OrderService -> Node.js REST API
 */

const statusMap = {
    'pending': { label: 'Chờ xác nhận', class: 'bg-warning text-dark' },
    'processing': { label: 'Đã xác nhận • Đang xử lý', class: 'bg-info text-dark' },
    'shipping': { label: 'Đang giao hàng', class: 'bg-primary text-white' },
    'completed': { label: 'Đã hoàn thành', class: 'bg-success text-white' },
    'cancelled': { label: 'Đã hủy', class: 'bg-danger text-white' }
};

/**
 * Xử lý tra cứu đơn hàng
 */
async function searchOrder(e) {
    if (e) e.preventDefault();

    const orderId = document.getElementById('orderId')?.value?.trim();
    const phoneNumber = document.getElementById('phoneNumber')?.value?.trim();
    const keyword = orderId || phoneNumber;

    if (!keyword) {
        alert('Vui lòng nhập Mã đơn hàng hoặc Số điện thoại để tra cứu!');
        return false;
    }

    const resultBox = document.getElementById('orderResult');
    const noResultBox = document.getElementById('noResult');

    try {
        const res = await OrderService.track(keyword);
        const order = (res && (res.data || res.order || res)) || null;

        if (!order || (!order.id && !order.code && !order._id)) {
            if (resultBox) resultBox.classList.add('d-none');
            if (noResultBox) noResultBox.classList.remove('d-none');
            return false;
        }

        // Hiển thị kết quả
        if (noResultBox) noResultBox.classList.add('d-none');
        if (resultBox) resultBox.classList.remove('d-none');

        // Điền thông tin khách hàng
        const customer = order.customer || {};
        const setText = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val || '';
        };

        setText('resultName', customer.name);
        setText('resultPhone', customer.phone);
        setText('resultEmail', customer.email || 'Không có');
        setText('resultAddress', customer.address);

        // Thông tin đơn hàng
        setText('resultOrderId', `#${order.code || order.id || order._id}`);
        setText('resultDate', order.createdAt ? new Date(order.createdAt).toLocaleString('vi-VN') : 'Mới tạo');
        setText('resultPayment', (order.paymentMethod || 'COD').toUpperCase());

        const statusEl = document.getElementById('resultStatus');
        if (statusEl) {
            const st = statusMap[order.status] || { label: order.status || 'Đang xử lý', class: 'bg-secondary' };
            statusEl.className = `badge ${st.class}`;
            statusEl.textContent = st.label;
        }

        const payStatusEl = document.getElementById('resultPaymentStatus');
        if (payStatusEl) {
            const payMap = {
                paid: { label: 'Đã thanh toán', cls: 'bg-success text-white' },
                refunded: { label: 'Đã hoàn tiền', cls: 'bg-secondary text-white' },
                unpaid: { label: 'Chưa thanh toán', cls: 'bg-warning text-dark' }
            };
            const pSt = payMap[order.paymentStatus || 'unpaid'] || payMap.unpaid;
            payStatusEl.className = `badge ${pSt.cls}`;
            payStatusEl.textContent = pSt.label;
        }

        const qrActionBox = document.getElementById('resultQrPayAction');
        const btnPayQr = document.getElementById('btnResultPayQr');
        const method = String(order.paymentMethod || 'cod').toLowerCase();
        const isUnpaidQr = (method === 'banking' || method === 'momo') && order.status === 'pending' && order.paymentStatus !== 'paid';
        if (qrActionBox && btnPayQr) {
            qrActionBox.classList.toggle('d-none', !isUnpaidQr);
            if (isUnpaidQr) {
                btnPayQr.href = `order-success.html?code=${encodeURIComponent(order.code || order.id)}`;
            }
        }

        // Render danh sách sản phẩm
        const itemsContainer = document.getElementById('resultItems');
        const items = order.items || [];
        if (itemsContainer) {
            itemsContainer.innerHTML = items.map(item => `
                <tr>
                    <td>
                        <div class="d-flex align-items-center">
                            <img src="${item.image}" alt="${item.name}" class="rounded me-2" style="width: 40px; height: 40px; object-fit: contain;">
                            <span>${item.name}</span>
                        </div>
                    </td>
                    <td class="text-center">${item.quantity || 1}</td>
                    <td class="text-end">${formatPrice(item.price)}</td>
                    <td class="text-end fw-bold">${formatPrice(Number(item.price) * (item.quantity || 1))}</td>
                </tr>
            `).join('');
        }

        setText('resultSubtotal', formatPrice(order.subtotal || order.total || 0));
        setText('resultDiscount', formatPrice(order.discount || 0));
        setText('resultTotal', formatPrice(order.total || 0));
    } catch (err) {
        if (resultBox) resultBox.classList.add('d-none');
        if (noResultBox) noResultBox.classList.remove('d-none');
    }

    return false;
}

document.addEventListener('DOMContentLoaded', function() {
    const searchForm = document.getElementById('searchOrderForm');
    if (searchForm) {
        searchForm.addEventListener('submit', searchOrder);
    }

    // Tự động tìm kiếm nếu URL có tham số ?code=...
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code') || urlParams.get('id');
    if (code) {
        const orderInput = document.getElementById('orderId');
        if (orderInput) {
            orderInput.value = code;
            searchOrder();
        }
    }
});
