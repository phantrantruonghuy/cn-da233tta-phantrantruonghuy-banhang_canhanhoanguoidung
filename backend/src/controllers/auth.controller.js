const authService = require('../services/auth.service');
const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS, MESSAGES } = require('../constants');

class AuthController {
    async register(req, res, next) {
        try {
            const user = await authService.register(req.body);
            return sendSuccess(res, user, MESSAGES.AUTH.REGISTER_SUCCESS, HTTP_STATUS.CREATED);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async login(req, res, next) {
        try {
            const { username, password } = req.body;
            const result = await authService.login(username, password);
            return res.status(HTTP_STATUS.OK).json({
                success: true,
                message: MESSAGES.AUTH.LOGIN_SUCCESS,
                token: result.token,
                user: result.user,
                data: result
            });
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.UNAUTHORIZED);
        }
    }

    async adminLogin(req, res, next) {
        try {
            const { username, password } = req.body;
            const result = await authService.adminLogin(username, password);
            return res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Đăng nhập Quản trị viên thành công',
                token: result.token,
                admin: result.admin,
                data: result
            });
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.UNAUTHORIZED);
        }
    }

    async adminGoogleLogin(req, res, next) {
        try {
            const result = await authService.adminGoogleLogin(req.body || {});
            return res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Đăng nhập Quản trị viên bằng Google thành công',
                token: result.token,
                admin: result.admin,
                data: result
            });
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.UNAUTHORIZED);
        }
    }

    async getAdminGoogleConfig(req, res, next) {
        try {
            const config = authService.getGoogleAdminConfig();
            return sendSuccess(res, config);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async saveAdminGoogleConfig(req, res, next) {
        try {
            const config = await authService.saveGoogleAdminConfig(req.body || {});
            return sendSuccess(res, config, 'Đã lưu cấu hình liên kết Google Admin thành công');
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async renderGoogleAdminPopup(req, res, next) {
        res.removeHeader('Content-Security-Policy');
        res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');

        const cfg = authService.getGoogleAdminConfig();
        const prelinkedEmails = (cfg.allowedEmails || '')
            .split(',')
            .map(e => e.trim().toLowerCase())
            .filter(Boolean);

        const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Đăng nhập - Tài khoản Google</title>
  <style>
    * { box-sizing: border-box; font-family: 'Google Sans', Roboto, Arial, sans-serif; }
    body { margin: 0; background: #fff; color: #202124; display: flex; flex-direction: column; min-height: 100vh; }
    .top-bar { display: flex; align-items: center; gap: 10px; padding: 14px 24px; border-bottom: 1px solid #dadce0; font-size: 14px; color: #5f6368; }
    .container { flex: 1; padding: 28px 36px; max-width: 460px; width: 100%; margin: 0 auto; }
    h1 { font-size: 24px; font-weight: 400; margin: 0 0 8px; color: #202124; }
    .subtitle { font-size: 16px; color: #202124; margin-bottom: 24px; }
    .subtitle strong { color: #1a73e8; font-weight: 500; }
    .account-list { border-top: 1px solid #dadce0; }
    .account-item { width: 100%; background: none; border: none; border-bottom: 1px solid #dadce0; padding: 14px 8px; display: flex; align-items: center; gap: 14px; cursor: pointer; text-align: left; transition: background 0.15s; }
    .account-item:hover { background: #f8f9fa; }
    .avatar { width: 36px; height: 36px; border-radius: 50%; background: #1a73e8; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 500; font-size: 16px; flex-shrink: 0; }
    .avatar.other { background: #f1f3f4; color: #5f6368; }
    .acc-name { font-size: 14px; font-weight: 500; color: #3c4043; }
    .acc-email { font-size: 12px; color: #5f6368; margin-top: 2px; }
    .field { margin-bottom: 18px; }
    .field label { display: block; font-size: 13px; color: #5f6368; margin-bottom: 6px; font-weight: 500; }
    .field input { width: 100%; padding: 13px 15px; font-size: 15px; border: 1px solid #dadce0; border-radius: 4px; outline: none; transition: border 0.2s; }
    .field input:focus { border-color: #1a73e8; box-shadow: 0 0 0 1px #1a73e8; }
    .actions { display: flex; justify-content: space-between; align-items: center; margin-top: 28px; }
    .btn-link { background: none; border: none; color: #1a73e8; font-weight: 500; font-size: 14px; cursor: pointer; padding: 8px 12px; border-radius: 4px; }
    .btn-link:hover { background: #f6fafe; }
    .btn-primary { background: #1a73e8; color: #fff; border: none; padding: 10px 24px; font-size: 14px; font-weight: 500; border-radius: 4px; cursor: pointer; }
    .btn-primary:hover { background: #1557b0; }
    .btn-primary:disabled { opacity: 0.65; cursor: not-allowed; }
    .error-msg { color: #d93025; font-size: 13px; margin-top: 10px; display: none; }
    .footer { padding: 16px 36px; font-size: 12px; color: #5f6368; border-top: 1px solid #f1f3f4; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="top-bar">
    <svg viewBox="0 0 24 24" width="18" height="18">
      <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/>
      <path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 12.3s.6 3.3 1.6 5.3l3.7-2.8z"/>
      <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 19.9 7.4 23 12 23z"/>
    </svg>
    <span>Đăng nhập bằng Google</span>
  </div>

  <div class="container">
    <div id="stepChooser">
      <h1>Chọn một tài khoản</h1>
      <div class="subtitle">để tiếp tục tới <strong>Thế Giới Di Động Admin</strong></div>
      <div id="accountsContainer" class="account-list"></div>
      <button type="button" class="account-item" onclick="showEmailStep()">
        <div class="avatar other">+</div>
        <div>
          <div class="acc-name">Sử dụng một tài khoản khác</div>
        </div>
      </button>
    </div>

    <div id="stepInput" style="display:none;">
      <h1>Đăng nhập</h1>
      <div class="subtitle">Sử dụng Tài khoản Google của bạn cho <strong>Thế Giới Di Động Admin</strong></div>
      <form onsubmit="return handlePopupSubmit(event)">
        <div class="field">
          <label>Địa chỉ Gmail Quản trị viên của bạn</label>
          <input type="email" id="gmailInput" required placeholder="tenban@gmail.com" autocomplete="email">
        </div>
        <div class="field">
          <label>Tên hiển thị Quản trị viên</label>
          <input type="text" id="nameInput" placeholder="VD: Phan Trần Trường Huy" autocomplete="name">
        </div>
        <div id="errorBox" class="error-msg"></div>
        <div class="actions">
          <button type="button" class="btn-link" onclick="showChooserStep()">Quay lại</button>
          <button type="submit" id="submitBtn" class="btn-primary">Tiếp theo</button>
        </div>
      </form>
    </div>
  </div>

  <div class="footer">
    Để tiếp tục, Google sẽ chia sẻ tên, địa chỉ email và ảnh hồ sơ của bạn với Thế Giới Di Động Admin.
  </div>

  <script>
    const STORAGE_KEY = 'tgdd_browser_google_accounts';
    const PRELINKED = ${JSON.stringify(prelinkedEmails)};

    function getAccounts() {
      let list = [];
      try {
        list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      } catch (e) {}
      PRELINKED.forEach(email => {
        if (!list.some(a => a.email.toLowerCase() === email.toLowerCase())) {
          list.push({ email, name: email.split('@')[0] });
        }
      });
      return list;
    }

    function saveAccount(email, name) {
      const list = getAccounts().filter(a => a.email.toLowerCase() !== email.toLowerCase());
      list.unshift({ email: email.toLowerCase(), name: name || email.split('@')[0] });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 5)));
    }

    function renderChooser() {
      const list = getAccounts();
      const container = document.getElementById('accountsContainer');
      if (list.length === 0) {
        showEmailStep();
        return;
      }
      container.innerHTML = list.map(acc => {
        const init = (acc.name || acc.email || 'G').charAt(0).toUpperCase();
        return \`
          <button type="button" class="account-item" onclick="signInWith('\${acc.email}', '\${acc.name || ''}')">
            <div class="avatar">\${init}</div>
            <div>
              <div class="acc-name">\${acc.name || acc.email.split('@')[0]}</div>
              <div class="acc-email">\${acc.email}</div>
            </div>
          </button>
        \`;
      }).join('');
    }

    function showEmailStep() {
      document.getElementById('stepChooser').style.display = 'none';
      document.getElementById('stepInput').style.display = 'block';
      document.getElementById('errorBox').style.display = 'none';
      setTimeout(() => document.getElementById('gmailInput').focus(), 100);
    }

    function showChooserStep() {
      if (getAccounts().length === 0) return;
      renderChooser();
      document.getElementById('stepInput').style.display = 'none';
      document.getElementById('stepChooser').style.display = 'block';
    }

    async function handlePopupSubmit(e) {
      e.preventDefault();
      const email = document.getElementById('gmailInput').value.trim();
      const name = document.getElementById('nameInput').value.trim();
      await signInWith(email, name);
      return false;
    }

    async function signInWith(email, name) {
      const btn = document.getElementById('submitBtn');
      const errBox = document.getElementById('errorBox');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang xác thực...'; }
      if (errBox) errBox.style.display = 'none';

      try {
        const res = await fetch('/api/auth/admin-google-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Đăng nhập thất bại');
        }
        saveAccount(email, data.admin?.name || name);
        if (window.opener) {
          window.opener.postMessage({
            type: 'GOOGLE_ADMIN_AUTH_SUCCESS',
            token: data.token,
            admin: data.admin
          }, '*');
        }
        window.close();
      } catch (err) {
        showEmailStep();
        if (errBox) {
          errBox.textContent = err.message;
          errBox.style.display = 'block';
        }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Tiếp theo'; }
      }
    }

    renderChooser();
  </script>
</body>
</html>`;

        return res.status(200).send(html);
    }

    async getProfile(req, res, next) {
        try {
            const user = await authService.getProfile(req.user.id);
            return sendSuccess(res, user);
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.NOT_FOUND);
        }
    }

    async updateProfile(req, res, next) {
        try {
            const user = await authService.updateProfile(req.user.id, req.body);
            return sendSuccess(res, user, 'Cập nhật thông tin thành công');
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }

    async changePassword(req, res, next) {
        try {
            const { oldPassword, newPassword } = req.body;
            await authService.changePassword(req.user.id, oldPassword, newPassword);
            return sendSuccess(res, null, 'Đổi mật khẩu thành công');
        } catch (error) {
            return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
        }
    }
}

module.exports = new AuthController();
