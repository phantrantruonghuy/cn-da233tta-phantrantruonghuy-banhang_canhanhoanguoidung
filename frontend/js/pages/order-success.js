/**
 * Order Success & QR Payment Page Controller
 * Quản lý trạng thái thanh toán mã QR (MoMo / VietQR), đếm ngược giữ chỗ 15 phút,
 * tự động polling kiểm tra trạng thái thanh toán và hoàn thành đơn hàng.
 */

const QR_IMAGE_PATH = '../images/payments/momo-vietqr.jpg';
const QR_RECEIVER_NAME = 'PHAN TRAN TRUONG HUY';
const QR_RECEIVER_ACCOUNT = '0961157102';
const QR_TIMEOUT_MS = 15 * 60 * 1000;

let qrPollingTimer = null;
let qrCountdownTimer = null;
let currentOrderState = null;

function escHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function stopQrTimers() {
    if (qrPollingTimer) {
        clearInterval(qrPollingTimer);
        qrPollingTimer = null;
    }
    if (qrCountdownTimer) {
        clearInterval(qrCountdownTimer);
        qrCountdownTimer = null;
    }
}

function getPaymentMethodLabel(method) {
    const m = String(method || 'cod').toLowerCase();
    if (m === 'momo') return 'Ví MoMo (Quét mã QR)';
    if (m === 'banking') return 'Chuyển khoản ngân hàng (VietQR)';
    if (m === 'cod') return 'Thanh toán khi nhận hàng (COD)';
    return m.toUpperCase();
}

function getOrderStatusBadge(status) {
    const map = {
        pending: { label: 'Chờ xác nhận', cls: 'bg-warning text-dark' },
        processing: { label: 'Đã xác nhận • Đang xử lý', cls: 'bg-info text-dark' },
        shipping: { label: 'Đang giao hàng', cls: 'bg-primary text-white' },
        completed: { label: 'Hoàn thành', cls: 'bg-success text-white' },
        cancelled: { label: 'Đã hủy', cls: 'bg-danger text-white' }
    };
    return map[status] || { label: status || 'Chờ xác nhận', cls: 'bg-secondary text-white' };
}

function getPaymentStatusBadge(paymentStatus) {
    const map = {
        unpaid: { label: 'Chưa thanh toán', cls: 'bg-warning text-dark' },
        paid: { label: 'Đã thanh toán', cls: 'bg-success text-white' },
        refunded: { label: 'Đã hoàn tiền', cls: 'bg-secondary text-white' }
    };
    return map[paymentStatus] || { label: 'Chưa thanh toán', cls: 'bg-warning text-dark' };
}

function formatCountdown(totalSeconds) {
    const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const mins = String(Math.floor(sec / 60)).padStart(2, '0');
    const rem = String(sec % 60).padStart(2, '0');
    return `${mins}:${rem}`;
}

async function copyPaymentText(text, btnEl) {
    try {
        await navigator.clipboard.writeText(String(text));
        if (btnEl) {
            const orig = btnEl.innerHTML;
            btnEl.innerHTML = '<i class="fas fa-check text-success"></i> Đã chép';
            setTimeout(() => { btnEl.innerHTML = orig; }, 1600);
        }
    } catch (e) {
        window.prompt('Sao chép nội dung bên dưới:', String(text));
    }
}

function renderOrderItemsSummary(items = []) {
    if (!Array.isArray(items) || items.length === 0) return '';
    return `
        <div class="mt-4 text-start">
            <h6 class="fw-bold mb-2"><i class="fas fa-box-open text-primary me-1"></i> Sản phẩm trong đơn (${items.length})</h6>
            <div class="table-responsive">
                <table class="table table-sm table-bordered align-middle mb-0 bg-white">
                    <thead class="table-light">
                        <tr>
                            <th>Sản phẩm</th>
                            <th class="text-center" style="width: 70px;">SL</th>
                            <th class="text-end" style="width: 140px;">Thành tiền</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => `
                            <tr>
                                <td>${escHtml(item.name || item.productName || 'Sản phẩm')}</td>
                                <td class="text-center">${Number(item.quantity || 1)}</td>
                                <td class="text-end fw-semibold text-danger">${formatPrice(Number(item.price || 0) * Number(item.quantity || 1))}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderQrWaitingView(order) {
    const container = document.getElementById('orderSuccessDetails');
    if (!container) return;

    const orderCode = order.code || order.orderCode || order.id;
    const methodLabel = getPaymentMethodLabel(order.paymentMethod);
    const qrData = order.qrPayment || order.paymentInfo?.qrData || {};
    const qrImageSrc = qrData.qrDataUrl || QR_IMAGE_PATH;
    const receiverName = qrData.accountName || QR_RECEIVER_NAME;
    const receiverAccount = qrData.accountNumber || QR_RECEIVER_ACCOUNT;
    const bankBin = qrData.bankBin || '970422';
    const bankName = qrData.bankName || (bankBin === '970422' ? 'MB Bank' : 'VietQR');
    const transferContent = qrData.transferContent || `TT ${orderCode}`;
    const rawEmvPayload = qrData.payload || '';

    const createdMs = order.createdAt ? new Date(order.createdAt).getTime() : Date.now();
    const expiresAtMs = order.paymentInfo?.expiresAt
        ? new Date(order.paymentInfo.expiresAt).getTime()
        : (createdMs + QR_TIMEOUT_MS);
    const initialSec = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
    const demoConfirmEnabled = order.paymentInfo?.demoConfirmEnabled !== false;
    const currentUser = typeof AuthService !== 'undefined' && AuthService.isAuthenticated()
        ? AuthService.getCurrentUser()
        : null;
    const canCancel = Boolean(currentUser && (!order.userId || Number(currentUser.id) === Number(order.userId)));

    document.title = `Thanh toán QR #${orderCode} - Thế Giới Di Động`;

    container.innerHTML = `
        <div class="card shadow border-0 rounded-4 overflow-hidden mb-4">
            <div class="card-header text-white py-3 px-4" style="background: linear-gradient(135deg, #ae2070 0%, #d82d8b 55%, #0d6efd 100%);">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                        <span class="badge bg-white text-dark mb-1"><i class="fas fa-qrcode me-1"></i> ${escHtml(methodLabel)}</span>
                        <h4 class="mb-0 fw-bold">Quét mã QR động để thanh toán đơn hàng</h4>
                    </div>
                    <div class="text-end bg-dark bg-opacity-25 rounded-3 px-3 py-2">
                        <div class="small opacity-75">Thời gian giữ đơn còn lại</div>
                        <div class="fs-4 fw-bold font-monospace" id="qrCountdownDisplay">${formatCountdown(initialSec)}</div>
                    </div>
                </div>
            </div>

            <div class="card-body p-4">
                <div class="alert alert-warning border-0 d-flex align-items-start gap-2 small mb-4">
                    <i class="fas fa-clock text-warning mt-1"></i>
                    <div>
                        Đơn hàng <strong>#${escHtml(orderCode)}</strong> đang ở trạng thái <strong>Chờ thanh toán</strong> (đã giữ chỗ tồn kho trong 15 phút).
                        Mã QR bên dưới được sinh theo chuẩn <strong>EMVCo / VietQR</strong> gắn sẵn <strong>số tiền ${formatPrice(order.total || 0)}</strong> và <strong>nội dung ${escHtml(transferContent)}</strong>.
                        Nếu quá 15 phút chưa thanh toán, hệ thống tự động hủy đơn và hoàn lại tồn kho.
                    </div>
                </div>

                <div class="row g-4 align-items-center">
                    <div class="col-md-5 text-center">
                        <div class="p-3 rounded-4 border bg-white d-inline-block shadow-sm">
                            <div class="small fw-bold text-primary mb-2">
                                <i class="fas fa-shield-alt me-1"></i> VIETQR • NAPAS 247 • ${escHtml(bankName.toUpperCase())}
                            </div>
                            <img src="${qrImageSrc}" alt="Mã QR thanh toán động ${escHtml(orderCode)}" class="img-fluid rounded-2 border p-1 bg-white" style="max-width: 260px; width: 100%;">
                            <div class="mt-2 fw-bold text-dark small">${escHtml(receiverName)}</div>
                            <div class="text-danger fw-bold">${formatPrice(order.total || 0)}</div>
                        </div>
                        <div class="mt-2 small text-muted">
                            Mở App Ngân hàng hoặc Ví MoMo để quét — số tiền &amp; nội dung sẽ tự động điền sẵn.
                        </div>
                    </div>

                    <div class="col-md-7">
                        <div class="bg-light rounded-4 p-3 border">
                            <h6 class="fw-bold text-dark mb-3 border-bottom pb-2">
                                <i class="fas fa-receipt text-primary me-1"></i> Thông tin chuyển khoản QR động
                            </h6>

                            <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
                                <span class="text-muted small">Chủ tài khoản nhận:</span>
                                <strong class="text-dark">${escHtml(receiverName)}</strong>
                            </div>
                            <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
                                <span class="text-muted small">Ngân hàng nhận (${escHtml(bankName)} - ${escHtml(bankBin)}):</span>
                                <div class="d-flex align-items-center gap-2">
                                    <span class="fw-semibold">${escHtml(receiverAccount)}</span>
                                    <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="copyPaymentText('${escHtml(receiverAccount)}', this)">
                                        <i class="far fa-copy"></i> Chép
                                    </button>
                                </div>
                            </div>
                            <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
                                <span class="text-muted small">Số tiền cần chuyển:</span>
                                <div class="d-flex align-items-center gap-2">
                                    <span class="fs-5 fw-bold text-danger">${formatPrice(order.total || 0)}</span>
                                    <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="copyPaymentText('${Math.round(Number(order.total || 0))}', this)">
                                        <i class="far fa-copy"></i> Chép
                                    </button>
                                </div>
                            </div>
                            <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
                                <span class="text-muted small">Nội dung chuyển khoản:</span>
                                <div class="d-flex align-items-center gap-2">
                                    <code class="fs-6 fw-bold text-primary bg-white px-2 py-1 rounded border">${escHtml(transferContent)}</code>
                                    <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="copyPaymentText('${escHtml(transferContent)}', this)">
                                        <i class="far fa-copy"></i> Chép
                                    </button>
                                </div>
                            </div>
                            <div class="d-flex justify-content-between align-items-center pt-2">
                                <span class="text-muted small">Trạng thái hiện tại:</span>
                                <div class="d-flex align-items-center gap-2">
                                    <span class="badge bg-warning text-dark">Chưa thanh toán</span>
                                    <span class="badge bg-secondary">Chờ xác nhận</span>
                                </div>
                            </div>
                            ${rawEmvPayload ? `
                                <details class="mt-2 pt-2 border-top small">
                                    <summary class="text-muted" style="cursor: pointer;">Xem chuỗi dữ liệu EMVCo VietQR (CRC-16)</summary>
                                    <div class="mt-2 p-2 bg-white border rounded font-monospace text-break" style="font-size: 11px;">${escHtml(rawEmvPayload)}</div>
                                </details>
                            ` : ''}
                        </div>

                        <div id="qrPollingStatusBox" class="mt-3 p-2 px-3 rounded-3 bg-primary bg-opacity-10 text-primary small d-flex align-items-center gap-2">
                            <span class="spinner-border spinner-border-sm flex-shrink-0" role="status"></span>
                            <span>${demoConfirmEnabled
                                ? 'Hệ thống đang tự động kiểm tra giao dịch mỗi 3 giây (hỗ trợ đối soát Webhook thật). Hoặc bấm nút bên dưới để mô phỏng chuyển khoản thành công.'
                                : 'Hệ thống đang tự động kiểm tra giao dịch mỗi 3 giây. Sau khi bạn chuyển khoản đúng số tiền và nội dung, đơn hàng sẽ tự động được xác nhận.'}</span>
                        </div>

                        <div class="d-grid gap-2 mt-3">
                            ${demoConfirmEnabled ? `
                                <button type="button" id="btnConfirmQrPayment" class="btn btn-success btn-lg fw-bold" onclick="confirmQrTransfer('${order.id}', '${escHtml(orderCode)}')">
                                    <i class="fas fa-check-circle me-1"></i> Xác nhận đã chuyển khoản (Mô phỏng)
                                </button>
                            ` : ''}
                            <div class="d-flex flex-wrap gap-2">
                                <a href="account.html" class="btn btn-outline-primary flex-fill">
                                    <i class="fas fa-history me-1"></i> Thanh toán sau (Đơn hàng của tôi)
                                </a>
                                ${canCancel ? `
                                    <button type="button" class="btn btn-outline-danger flex-fill" onclick="cancelPendingQrOrder('${order.id}', '${escHtml(orderCode)}')">
                                        <i class="fas fa-times-circle me-1"></i> Hủy đơn hàng
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>

                ${renderOrderItemsSummary(order.items)}
            </div>
        </div>
    `;

    startQrTimers(orderCode, expiresAtMs);
}

function startQrTimers(orderCode, expiresAtMs) {
    stopQrTimers();

    const updateCountdown = () => {
        const el = document.getElementById('qrCountdownDisplay');
        if (!el) return;
        const sec = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
        el.textContent = formatCountdown(sec);
        if (sec <= 60) {
            el.classList.add('text-warning');
        }
        if (sec <= 0) {
            stopQrTimers();
            pollQrPaymentStatus(orderCode);
        }
    };

    updateCountdown();
    qrCountdownTimer = setInterval(updateCountdown, 1000);
    qrPollingTimer = setInterval(() => pollQrPaymentStatus(orderCode), 3000);
}

async function pollQrPaymentStatus(orderCode) {
    try {
        const res = await OrderService.getPaymentStatus(orderCode);
        const st = (res && (res.data || res)) || null;
        if (!st) return;

        if (st.isPaid || ['processing', 'shipping', 'completed', 'cancelled'].includes(st.status) || st.isExpired) {
            stopQrTimers();
            const fullRes = await OrderService.track(orderCode);
            const fullOrder = (fullRes && (fullRes.data || fullRes.order || fullRes)) || null;
            if (fullOrder) {
                renderOrderState(fullOrder);
            }
        }
    } catch (err) {
        // Bỏ qua lỗi mạng tạm thời trong quá trình polling
    }
}

async function confirmQrTransfer(orderId, orderCode) {
    const btn = document.getElementById('btnConfirmQrPayment');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang xác nhận giao dịch...';
    }

    try {
        const res = await OrderService.confirmPayment(orderId || orderCode, { orderCode });
        const updatedOrder = (res && (res.data || res.order || res)) || null;
        stopQrTimers();
        if (updatedOrder) {
            renderOrderState(updatedOrder);
        } else {
            await loadOrderSuccess();
        }
    } catch (err) {
        alert(err.message || 'Không thể xác nhận thanh toán lúc này.');
        await loadOrderSuccess();
    }
}

async function cancelPendingQrOrder(orderId, orderCode) {
    const reason = window.prompt(
        `Bạn muốn hủy đơn hàng #${orderCode}?\nNhập lý do hủy (bấm Cancel để quay lại thanh toán):`,
        'Chưa muốn thanh toán lúc này'
    );
    if (reason === null) return;

    try {
        stopQrTimers();
        const res = await OrderService.cancel(orderId, reason.trim());
        const updatedOrder = (res && (res.data || res.order || res)) || null;
        if (updatedOrder) {
            renderOrderState(updatedOrder);
        } else {
            await loadOrderSuccess();
        }
    } catch (err) {
        alert(err.message || 'Không thể hủy đơn hàng.');
        await loadOrderSuccess();
    }
}

function renderCancelledView(order) {
    stopQrTimers();
    const container = document.getElementById('orderSuccessDetails');
    if (!container) return;

    const orderCode = order.code || order.id || '';
    document.title = `Đơn hàng đã hủy #${orderCode} - Thế Giới Di Động`;

    container.innerHTML = `
        <div class="card shadow-sm border-0 rounded-4 mb-4">
            <div class="card-body p-4 text-center">
                <div class="rounded-circle bg-danger bg-opacity-10 text-danger d-inline-flex align-items-center justify-content-center mb-3" style="width: 76px; height: 76px;">
                    <i class="fas fa-times-circle fa-3x"></i>
                </div>
                <h3 class="fw-bold text-danger mb-2">Đơn Hàng Đã Bị Hủy</h3>
                <p class="text-muted mb-3">
                    Mã đơn hàng: <strong class="text-dark fs-5">#${escHtml(orderCode)}</strong>
                </p>
                <div class="alert alert-light border text-start small mx-auto" style="max-width: 560px;">
                    <div><strong>Trạng thái đơn:</strong> <span class="badge bg-danger">Đã hủy</span></div>
                    <div class="mt-1"><strong>Trạng thái thanh toán:</strong> <span class="badge ${getPaymentStatusBadge(order.paymentStatus).cls}">${getPaymentStatusBadge(order.paymentStatus).label}</span></div>
                    ${order.note ? `<div class="mt-1"><strong>Ghi chú:</strong> ${escHtml(order.note)}</div>` : ''}
                    <div class="mt-1 text-muted">Số lượng tồn kho của các sản phẩm trong đơn đã được hoàn lại vào kho.</div>
                </div>

                ${renderOrderItemsSummary(order.items)}

                <div class="d-flex flex-wrap justify-content-center gap-3 mt-4">
                    <a href="sanpham.html" class="btn btn-primary">
                        <i class="fas fa-shopping-bag me-1"></i> Đặt đơn hàng mới
                    </a>
                    <a href="account.html" class="btn btn-outline-secondary">
                        <i class="fas fa-list me-1"></i> Lịch sử đơn hàng
                    </a>
                </div>
            </div>
        </div>
    `;
}

function renderCompletedOrCodView(order) {
    stopQrTimers();
    const container = document.getElementById('orderSuccessDetails');
    if (!container) return;

    const orderCode = order.code || order.id || '';
    const isPaid = order.paymentStatus === 'paid';
    const isCompleted = order.status === 'completed';
    const stBadge = getOrderStatusBadge(order.status);
    const payBadge = getPaymentStatusBadge(order.paymentStatus);

    const heading = isPaid && isCompleted
        ? 'Thanh Toán Thành Công — Đơn Hàng Đã Hoàn Thành!'
        : isPaid
            ? 'Thanh Toán Thành Công — Đơn Hàng Đã Được Xác Nhận!'
            : 'Đặt Hàng Thành Công!';
    const subtitle = isPaid && isCompleted
        ? 'Cảm ơn bạn đã chuyển khoản thành công. Hệ thống đã ghi nhận thanh toán và hoàn tất đơn hàng của bạn.'
        : isPaid
            ? 'Hệ thống đã ghi nhận thanh toán chuyển khoản QR thành công và tự động xác nhận đơn hàng. Cửa hàng đang chuẩn bị hàng để giao cho bạn.'
            : 'Cảm ơn bạn đã đặt hàng tại Thế Giới Di Động. Đơn hàng của bạn đang được xử lý.';

    document.title = `${isPaid ? 'Thanh toán thành công' : 'Đặt hàng thành công'} #${orderCode} - Thế Giới Di Động`;

    container.innerHTML = `
        <div class="card shadow-sm border-0 rounded-4 mb-4">
            <div class="card-body p-4 text-center">
                <i class="fas fa-check-circle fa-4x text-success mb-3"></i>
                <h3 class="fw-bold text-success mb-2">${heading}</h3>
                <p class="text-muted mb-2">${subtitle}</p>
                <p class="text-muted mb-4">Mã đơn hàng của bạn: <strong class="text-dark fs-5">#${escHtml(orderCode)}</strong></p>

                <div class="row text-start mt-4 bg-light p-3 rounded-3 border g-2">
                    <div class="col-md-6">
                        <strong>Khách hàng:</strong> ${escHtml(order.customer?.name || order.customerName || 'Khách hàng')}
                    </div>
                    <div class="col-md-6">
                        <strong>Số điện thoại:</strong> ${escHtml(order.customer?.phone || order.customerPhone || '')}
                    </div>
                    <div class="col-md-12">
                        <strong>Địa chỉ giao:</strong> ${escHtml(order.customer?.address || order.customerAddress || 'Địa chỉ đã ghi nhận')}
                    </div>
                    <div class="col-md-6">
                        <strong>Phương thức thanh toán:</strong> ${escHtml(getPaymentMethodLabel(order.paymentMethod))}
                    </div>
                    <div class="col-md-6">
                        <strong>Tổng thanh toán:</strong> <span class="text-danger fw-bold">${formatPrice(order.total || 0)}</span>
                    </div>
                    <div class="col-md-6">
                        <strong>Trạng thái thanh toán:</strong> <span class="badge ${payBadge.cls}">${payBadge.label}</span>
                    </div>
                    <div class="col-md-6">
                        <strong>Trạng thái đơn hàng:</strong> <span class="badge ${stBadge.cls}">${stBadge.label}</span>
                    </div>
                </div>

                ${renderOrderItemsSummary(order.items)}

                <div class="d-flex flex-wrap justify-content-center gap-3 mt-4">
                    <a href="kiem-tra-hoa-don.html?code=${encodeURIComponent(orderCode)}" class="btn btn-outline-primary">
                        <i class="fas fa-search me-1"></i> Tra cứu đơn hàng
                    </a>
                    <a href="account.html" class="btn btn-outline-secondary">
                        <i class="fas fa-user me-1"></i> Đơn hàng của tôi
                    </a>
                    <a href="../index.html" class="btn btn-primary">
                        <i class="fas fa-home me-1"></i> Tiếp tục mua sắm
                    </a>
                </div>
            </div>
        </div>
    `;
}

function renderOrderState(order) {
    currentOrderState = order;
    const method = String(order.paymentMethod || 'cod').toLowerCase();
    const isQrMethod = method === 'banking' || method === 'momo';

    if (order.status === 'cancelled') {
        renderCancelledView(order);
        return;
    }

    if (isQrMethod && order.paymentStatus === 'unpaid' && order.status === 'pending') {
        renderQrWaitingView(order);
        return;
    }

    renderCompletedOrCodView(order);
}

async function loadOrderSuccess() {
    const container = document.getElementById('orderSuccessDetails');
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const orderCode = params.get('code') || params.get('id');

    if (!orderCode) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-check-circle fa-4x text-success mb-3"></i>
                <h3>Đặt hàng thành công!</h3>
                <p class="text-muted">Cảm ơn bạn đã mua hàng tại Thế Giới Di Động. Đơn hàng của bạn đang được xử lý.</p>
                <a href="../index.html" class="btn btn-primary mt-2">Về trang chủ</a>
            </div>
        `;
        return;
    }

    try {
        const res = await OrderService.track(orderCode);
        const order = (res && (res.data || res.order || res)) || null;
        if (!order || (!order.id && !order.code)) {
            throw new Error('Không tìm thấy đơn hàng');
        }
        renderOrderState(order);
    } catch (err) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-exclamation-circle fa-4x text-warning mb-3"></i>
                <h3>Không tìm thấy thông tin đơn hàng</h3>
                <p class="text-muted">Mã đơn hàng: <strong>#${escHtml(orderCode)}</strong></p>
                <a href="../index.html" class="btn btn-primary mt-2">Về trang chủ</a>
            </div>
        `;
    }
}

window.addEventListener('beforeunload', stopQrTimers);
document.addEventListener('DOMContentLoaded', loadOrderSuccess);
