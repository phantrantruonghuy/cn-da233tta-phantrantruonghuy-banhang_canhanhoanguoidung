/**
 * Admin Login Page Controller
 * Đăng nhập bảng điều khiển Quản trị viên qua AuthService -> Node.js REST API
 * Hỗ trợ đăng nhập tài khoản truyền thống và Đăng nhập bằng Google trực tiếp qua Cửa sổ Trình duyệt (Browser Popup OAuth)
 */

let googlePopupWin = null;
let googlePopupTimer = null;

async function handleLogin(event) {
    if (event) event.preventDefault();

    const username = document.getElementById('username')?.value?.trim();
    const password = document.getElementById('password')?.value;
    const remember = document.getElementById('remember')?.checked || false;

    if (!username || !password) {
        alert('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu quản trị!');
        return false;
    }

    const submitBtn = document.querySelector('#loginForm button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang kiểm tra...';
    }

    try {
        await AuthService.adminLogin(username, password);
        sessionStorage.setItem('adminLoggedIn', 'true');
        sessionStorage.setItem('adminUsername', username);
        if (remember) {
            localStorage.setItem('adminRemember', 'true');
            localStorage.setItem('adminUsername', username);
        }
        window.location.href = 'index.html';
    } catch (err) {
        alert(err.message || 'Tên đăng nhập hoặc mật khẩu không chính xác!');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Đăng Nhập';
        }
    }

    return false;
}

/**
 * Mở trực tiếp Cửa sổ Trình duyệt Đăng nhập Google (Browser OAuth Popup)
 */
function handleGoogleLoginClick() {
    const baseUrl = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
        ? API_CONFIG.BASE_URL
        : 'http://localhost:5000/api';
    const popupUrl = `${baseUrl}/auth/google/admin?origin=${encodeURIComponent(window.location.origin)}`;

    const width = 500;
    const height = 620;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));

    if (googlePopupWin && !googlePopupWin.closed) {
        googlePopupWin.focus();
        return;
    }

    const mainGoogleBtn = document.getElementById('btnGoogleAdminLogin');
    if (mainGoogleBtn) {
        mainGoogleBtn.disabled = true;
    }

    googlePopupWin = window.open(
        popupUrl,
        'GoogleAdminSignInPopup',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes`
    );

    if (!googlePopupWin) {
        if (mainGoogleBtn) mainGoogleBtn.disabled = false;
        alert('Trình duyệt đã chặn cửa sổ Pop-up! Vui lòng cho phép mở Pop-up để đăng nhập bằng Google.');
        return;
    }

    if (googlePopupTimer) clearInterval(googlePopupTimer);
    googlePopupTimer = setInterval(() => {
        if (!googlePopupWin || googlePopupWin.closed) {
            clearInterval(googlePopupTimer);
            if (mainGoogleBtn) mainGoogleBtn.disabled = false;
        }
    }, 500);
}

/**
 * Lắng nghe kết quả xác thực trả về từ Cửa sổ Trình duyệt Google
 */
window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data) return;

    if (data.type === 'GOOGLE_ADMIN_AUTH_FAILED') {
        if (googlePopupTimer) clearInterval(googlePopupTimer);
        const mainGoogleBtn = document.getElementById('btnGoogleAdminLogin');
        if (mainGoogleBtn) mainGoogleBtn.disabled = false;
        alert(data.message || 'Tài khoản Google không có quyền Quản trị viên!');
        return;
    }

    if (data.type !== 'GOOGLE_ADMIN_AUTH_SUCCESS') return;

    if (googlePopupTimer) clearInterval(googlePopupTimer);
    if (googlePopupWin && !googlePopupWin.closed) {
        googlePopupWin.close();
    }

    const token = data.token;
    const admin = data.admin || {};

    if (token) {
        const tokenKey = (typeof API_CONFIG !== 'undefined' && API_CONFIG.ADMIN_TOKEN_KEY) || 'admin_token';
        const userKey = (typeof API_CONFIG !== 'undefined' && API_CONFIG.ADMIN_USER_KEY) || 'admin_user';
        sessionStorage.setItem(tokenKey, token);
        sessionStorage.setItem(userKey, JSON.stringify(admin));
        sessionStorage.setItem('adminLoggedIn', 'true');
        sessionStorage.setItem('adminUsername', admin.name || admin.email || 'Admin');
        window.location.href = 'index.html';
    }
});

window.addEventListener('DOMContentLoaded', () => {
    if (sessionStorage.getItem('adminLoggedIn') === 'true' || AuthService.isAdminAuthenticated()) {
        window.location.href = 'index.html';
        return;
    }

    if (localStorage.getItem('adminRemember') === 'true') {
        const usernameEl = document.getElementById('username');
        const rememberEl = document.getElementById('remember');
        if (usernameEl) usernameEl.value = localStorage.getItem('adminUsername') || '';
        if (rememberEl) rememberEl.checked = true;
    }
});
