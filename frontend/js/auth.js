/**
 * User Authentication UI Controller
 * Giao diện đăng nhập, đăng ký và điều khiển trạng thái người dùng
 * Kết nối trực tiếp với AuthService -> Node.js REST API
 */

// Toggle hiển thị mật khẩu
function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const icon = button ? button.querySelector('i') : null;

    if (input.type === 'password') {
        input.type = 'text';
        if (icon) {
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        }
    } else {
        input.type = 'password';
        if (icon) {
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }
}

// Xử lý Form Đăng ký tài khoản
async function handleRegister(event) {
    if (event) event.preventDefault();

    const name = document.getElementById('registerName')?.value?.trim();
    const email = document.getElementById('registerEmail')?.value?.trim();
    const phone = document.getElementById('registerPhone')?.value?.trim();
    const password = document.getElementById('registerPassword')?.value;
    const confirmPassword = document.getElementById('registerConfirmPassword')?.value;

    if (!name) {
        alert('Vui lòng nhập họ tên!');
        return false;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert('Email không hợp lệ!');
        return false;
    }

    if (!phone || !/^[0-9]{10}$/.test(phone)) {
        alert('Số điện thoại phải có đúng 10 chữ số!');
        return false;
    }

    if (!password || password.length < 6) {
        alert('Mật khẩu phải có ít nhất 6 ký tự!');
        return false;
    }

    if (password !== confirmPassword) {
        alert('Mật khẩu xác nhận không khớp!');
        return false;
    }

    const submitBtn = document.querySelector('#registerForm button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
        await AuthService.register({ name, email, phone, password });
        alert('Đăng ký tài khoản thành công! Vui lòng đăng nhập.');

        const loginTab = document.getElementById('login-tab');
        if (loginTab) loginTab.click();
        const registerForm = document.getElementById('registerForm');
        if (registerForm) registerForm.reset();
    } catch (err) {
        alert(err.message || 'Đăng ký thất bại. Vui lòng thử lại!');
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }

    return false;
}

// Xử lý Form Đăng nhập
async function handleLogin(event) {
    if (event) event.preventDefault();

    const username = document.getElementById('loginUsername')?.value?.trim();
    const password = document.getElementById('loginPassword')?.value;
    const remember = document.getElementById('rememberMe')?.checked || false;

    if (!username || !password) {
        alert('Vui lòng nhập tên đăng nhập và mật khẩu!');
        return false;
    }

    const submitBtn = document.querySelector('#loginForm button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
        await AuthService.login(username, password, remember);
        alert('Đăng nhập thành công!');

        const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
        const defaultReturn = isInPages ? '../index.html' : 'index.html';
        const returnUrl = sessionStorage.getItem('returnUrl') || defaultReturn;
        sessionStorage.removeItem('returnUrl');
        window.location.href = returnUrl;
    } catch (err) {
        alert(err.message || 'Tên đăng nhập hoặc mật khẩu không đúng!');
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }

    return false;
}

// Đăng xuất
function logout() {
    if (confirm('Bạn có chắc muốn đăng xuất?')) {
        AuthService.logout();
        const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
        window.location.href = isInPages ? '../index.html' : 'index.html';
    }
}

// Kiểm tra thông tin phiên đăng nhập
function checkLogin() {
    return AuthService.getCurrentUser();
}

// Yêu cầu bắt buộc đăng nhập để truy cập trang
function requireLogin() {
    const user = checkLogin();
    if (!user) {
        sessionStorage.setItem('returnUrl', window.location.href);
        alert('Vui lòng đăng nhập để tiếp tục!');
        const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
        window.location.href = isInPages ? 'login.html' : 'pages/login.html';
        return null;
    }
    return user;
}

// Kiểm tra và hiển thị tên người dùng + nút Đăng xuất trên thanh Header
function checkAuth() {
    const user = AuthService.getCurrentUser();
    const userAccountLink = document.getElementById('userAccountLink');
    if (!userAccountLink) return;

    const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
    const pagePrefix = isInPages ? '' : 'pages/';
    let logoutBtn = document.getElementById('headerLogoutBtn');

    if (user && user.name) {
        userAccountLink.href = `${pagePrefix}account.html`;
        userAccountLink.innerHTML = `
            <i class="fas fa-user-circle text-primary"></i>
            <span class="fw-semibold text-truncate" style="max-width: 120px;">${user.name}</span>
        `;

        if (!logoutBtn && userAccountLink.parentNode) {
            logoutBtn = document.createElement('a');
            logoutBtn.id = 'headerLogoutBtn';
            logoutBtn.href = 'javascript:void(0)';
            logoutBtn.className = 'text-dark text-decoration-none d-flex align-items-center gap-1';
            logoutBtn.title = 'Đăng xuất tài khoản';
            logoutBtn.onclick = function (e) {
                e.preventDefault();
                logout();
            };
            logoutBtn.innerHTML = `<i class="fas fa-sign-out-alt text-warning"></i> <span>Đăng xuất</span>`;
            userAccountLink.insertAdjacentElement('afterend', logoutBtn);
        }
    } else {
        userAccountLink.href = `${pagePrefix}login.html`;
        userAccountLink.innerHTML = `
            <i class="fas fa-user"></i>
            <span>Đăng nhập</span>
        `;
        if (logoutBtn) {
            logoutBtn.remove();
        }
    }
}

// Tự động kiểm tra Auth khi DOM ready
document.addEventListener('DOMContentLoaded', checkAuth);

// ==========================================
// ĐĂNG NHẬP NGƯỜI DÙNG BẰNG GOOGLE OAUTH 2.0
// ==========================================
let googleUserPopupWin = null;
let googleUserPopupTimer = null;

function handleGoogleUserLoginClick() {
    const baseUrl = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
        ? API_CONFIG.BASE_URL
        : 'http://localhost:5000/api';
    const popupUrl = `${baseUrl}/auth/google/user?origin=${encodeURIComponent(window.location.origin)}`;

    const width = 500;
    const height = 620;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));

    if (googleUserPopupWin && !googleUserPopupWin.closed) {
        googleUserPopupWin.focus();
        return;
    }

    const btn = document.getElementById('btnGoogleUserLogin');
    if (btn) btn.disabled = true;

    googleUserPopupWin = window.open(
        popupUrl,
        'GoogleCustomerSignInPopup',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes`
    );

    if (!googleUserPopupWin) {
        if (btn) btn.disabled = false;
        alert('Trình duyệt đã chặn cửa sổ Pop-up! Vui lòng cho phép Pop-up để đăng nhập bằng Google.');
        return;
    }

    if (googleUserPopupTimer) clearInterval(googleUserPopupTimer);
    googleUserPopupTimer = setInterval(() => {
        if (!googleUserPopupWin || googleUserPopupWin.closed) {
            clearInterval(googleUserPopupTimer);
            if (btn) btn.disabled = false;
        }
    }, 500);
}

// Lắng nghe kết quả xác thực từ Cửa sổ Google
window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data) return;

    if (data.type === 'GOOGLE_USER_AUTH_FAILED') {
        if (googleUserPopupTimer) clearInterval(googleUserPopupTimer);
        const btn = document.getElementById('btnGoogleUserLogin');
        if (btn) btn.disabled = false;
        alert(data.message || 'Đăng nhập Google thất bại!');
        return;
    }

    if (data.type !== 'GOOGLE_USER_AUTH_SUCCESS') return;

    if (googleUserPopupTimer) clearInterval(googleUserPopupTimer);
    if (googleUserPopupWin && !googleUserPopupWin.closed) {
        googleUserPopupWin.close();
    }

    const token = data.token;
    const user = data.user || {};

    if (token) {
        const tokenKey = (typeof API_CONFIG !== 'undefined' && API_CONFIG.TOKEN_KEY) || 'auth_token';
        const userKey = (typeof API_CONFIG !== 'undefined' && API_CONFIG.USER_KEY) || 'auth_user';

        localStorage.removeItem(tokenKey);
        localStorage.removeItem(userKey);
        sessionStorage.removeItem(tokenKey);
        sessionStorage.removeItem(userKey);

        localStorage.setItem(tokenKey, token);
        localStorage.setItem(userKey, JSON.stringify(user));

        if (typeof checkAuth === 'function') checkAuth();

        const isInPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
        const defaultReturn = isInPages ? '../index.html' : 'index.html';
        const returnUrl = sessionStorage.getItem('returnUrl') || defaultReturn;
        sessionStorage.removeItem('returnUrl');

        alert(`Đăng nhập Google thành công! Xin chào ${user.name || user.email}`);
        window.location.href = returnUrl;
    }
});
