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

    async userGoogleLogin(req, res, next) {
        try {
            const result = await authService.userGoogleLogin(req.body || {});
            return res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Đăng nhập người dùng bằng Google thành công',
                token: result.token,
                user: result.user,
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

        const cfg = authService.getGoogleAdminConfig();
        const clientId = (cfg.clientId || '').trim();
        const hasSecret = Boolean(cfg.hasClientSecret);
        const callbackUrl = (cfg.callbackUrl || `${req.protocol}://${req.get('host')}/api/auth/google/callback`).trim();

        // 1. NẾU ĐÃ CÓ GOOGLE CLIENT ID VÀ SECRET -> Chuyển hướng trực tiếp tới trang OAuth 2.0 thật của Google
        if (clientId && hasSecret) {
            const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
                `client_id=${encodeURIComponent(clientId)}&` +
                `redirect_uri=${encodeURIComponent(callbackUrl)}&` +
                `response_type=code&` +
                `scope=${encodeURIComponent('openid email profile')}&` +
                `access_type=offline&` +
                `prompt=select_account&` +
                `state=admin`;
            return res.redirect(googleAuthUrl);
        }

        // 2. NẾU CHƯA CẤU HÌNH -> Hiển thị màn hình hướng dẫn và cho phép nhập Client ID / Secret trực tiếp
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        const defaultEmail = cfg.allowedEmails || 'truonghuyy2005@gmail.com';

        const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cấu hình Google OAuth 2.0 - Quản Trị Viên</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { margin: 0; background: #f8f9fa; color: #202124; display: flex; flex-direction: column; min-height: 100vh; padding: 24px 16px; }
    .card { max-width: 480px; width: 100%; margin: auto; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); padding: 28px 24px; }
    .header { text-align: center; margin-bottom: 20px; }
    .header h2 { font-size: 20px; margin: 10px 0 6px; color: #1a73e8; }
    .header p { font-size: 13px; color: #5f6368; margin: 0; line-height: 1.5; }
    .notice { background: #e8f0fe; border-left: 4px solid #1a73e8; padding: 12px 14px; border-radius: 4px; font-size: 13px; color: #174ea6; margin-bottom: 20px; line-height: 1.5; }
    .form-group { margin-bottom: 16px; text-align: left; }
    .form-group label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: #3c4043; }
    .form-group input { width: 100%; padding: 10px 12px; font-size: 14px; border: 1px solid #dadce0; border-radius: 6px; outline: none; transition: border-color 0.2s; }
    .form-group input:focus { border-color: #1a73e8; box-shadow: 0 0 0 2px rgba(26,115,232,0.2); }
    .form-group small { display: block; font-size: 11px; color: #70757a; margin-top: 4px; }
    .btn-submit { width: 100%; background: #1a73e8; color: #fff; border: none; padding: 12px; font-size: 14px; font-weight: 600; border-radius: 6px; cursor: pointer; transition: background 0.2s; }
    .btn-submit:hover { background: #1557b0; }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }
    .status-msg { margin-top: 14px; font-size: 13px; display: none; padding: 10px; border-radius: 6px; text-align: center; }
    .status-error { background: #fce8e6; color: #c5221f; }
    .status-success { background: #e6f4ea; color: #137333; }
    .guide-box { margin-top: 22px; padding-top: 16px; border-top: 1px dashed #dadce0; font-size: 12px; color: #5f6368; line-height: 1.6; }
    .guide-box h4 { margin: 0 0 8px; color: #3c4043; font-size: 13px; }
    .guide-box ol { margin: 0; padding-left: 18px; }
    .guide-box li { margin-bottom: 4px; }
    .guide-box a { color: #1a73e8; text-decoration: none; font-weight: 500; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <svg viewBox="0 0 24 24" width="36" height="36">
        <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/>
        <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/>
        <path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 12.3s.6 3.3 1.6 5.3l3.7-2.8z"/>
        <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 19.9 7.4 23 12 23z"/>
      </svg>
      <h2>Cấu Hình Google OAuth 2.0 Thật</h2>
      <p>Hệ thống cần Google Client ID và Secret để kết nối tới máy chủ Google</p>
    </div>

    <div class="notice">
      💡 <strong>Lưu ý:</strong> Bạn có thể điền thông tin bên dưới để hệ thống tự động lưu vào <code>backend/.env</code> và chuyển thẳng tới Google Đăng nhập thật.
    </div>

    <form onsubmit="return handleSaveConfig(event)">
      <div class="form-group">
        <label>Google Client ID (*)</label>
        <input type="text" id="clientId" required placeholder="xxx.apps.googleusercontent.com" value="${clientId}">
        <small>Lấy từ Google Cloud Console -> Credentials</small>
      </div>

      <div class="form-group">
        <label>Google Client Secret (*)</label>
        <input type="password" id="clientSecret" required placeholder="GOCSPX-xxxxxxxxxxxx">
        <small>Khóa bí mật tạo kèm theo Client ID</small>
      </div>

      <div class="form-group">
        <label>Admin Gmail được ủy quyền (*)</label>
        <input type="email" id="allowedEmails" required placeholder="truonghuyy2005@gmail.com" value="${defaultEmail}">
        <small>Chỉ tài khoản Gmail này mới có quyền đăng nhập trang Quản trị</small>
      </div>

      <div class="form-group">
        <label>Redirect URI đã cấu hình trên Google</label>
        <input type="text" id="callbackUrl" readonly value="${callbackUrl}" style="background:#f1f3f4; color:#5f6368;">
        <small>Hãy copy link này dán vào "Authorized redirect URIs" trên Google Cloud</small>
      </div>

      <div id="statusBox" class="status-msg"></div>

      <button type="submit" id="btnSave" class="btn-submit">
        Lưu Cấu Hình &amp; Đăng Nhập Google Ngay
      </button>
    </form>

    <div class="guide-box">
      <h4>Các bước nhanh tạo khóa Google OAuth:</h4>
      <ol>
        <li>Vào <a href="https://console.cloud.google.com/" target="_blank">Google Cloud Console</a>.</li>
        <li>Tạo hoặc chọn Project -> <strong>APIs &amp; Services</strong> -> <strong>Credentials</strong>.</li>
        <li>Bấm <strong>Create Credentials</strong> -> <strong>OAuth client ID</strong> (Web application).</li>
        <li>Thêm Redirect URI: <code>${callbackUrl}</code>.</li>
        <li>Copy <strong>Client ID</strong> &amp; <strong>Client Secret</strong> dán vào form trên.</li>
      </ol>
    </div>
  </div>

  <script>
    async function handleSaveConfig(e) {
      e.preventDefault();
      const btn = document.getElementById('btnSave');
      const box = document.getElementById('statusBox');
      const clientId = document.getElementById('clientId').value.trim();
      const clientSecret = document.getElementById('clientSecret').value.trim();
      const allowedEmails = document.getElementById('allowedEmails').value.trim();
      const callbackUrl = document.getElementById('callbackUrl').value.trim();

      btn.disabled = true;
      btn.textContent = 'Đang lưu cấu hình...';
      box.style.display = 'none';

      try {
        const res = await fetch('/api/auth/admin-google-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId, clientSecret, allowedEmails, callbackUrl })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Lưu cấu hình thất bại');
        }

        box.className = 'status-msg status-success';
        box.textContent = 'Đã lưu cấu hình thành công! Đang chuyển hướng tới Google...';
        box.style.display = 'block';

        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } catch (err) {
        box.className = 'status-msg status-error';
        box.textContent = err.message;
        box.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Lưu Cấu Hình & Đăng Nhập Google Ngay';
      }
      return false;
    }
  </script>
</body>
</html>`;

        return res.status(200).send(html);
    }

    /**
     * Mở Popup Đăng nhập Google dành cho Khách Hàng / Người Dùng (Customer / User)
     * Cho phép mọi tài khoản Google đăng nhập vào hệ thống
     */
    async renderGoogleUserPopup(req, res, next) {
        res.removeHeader('Content-Security-Policy');
        res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none');

        const cfg = authService.getGoogleAdminConfig();
        const clientId = (cfg.clientId || '').trim();
        const hasSecret = Boolean(cfg.hasClientSecret);
        const callbackUrl = (cfg.callbackUrl || `${req.protocol}://${req.get('host')}/api/auth/google/callback`).trim();

        if (clientId && hasSecret) {
            const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
                `client_id=${encodeURIComponent(clientId)}&` +
                `redirect_uri=${encodeURIComponent(callbackUrl)}&` +
                `response_type=code&` +
                `scope=${encodeURIComponent('openid email profile')}&` +
                `access_type=offline&` +
                `prompt=select_account&` +
                `state=user`;
            return res.redirect(googleAuthUrl);
        }

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.status(500).send(`
            <!DOCTYPE html>
            <html lang="vi">
            <head><meta charset="UTF-8"><title>Chưa cấu hình Google OAuth</title></head>
            <body style="font-family:-apple-system, BlinkMacSystemFont, sans-serif; text-align:center; padding:50px;">
              <h3 style="color:#d32f2f;">Chưa cấu hình Google OAuth 2.0</h3>
              <p>Hệ thống chưa được thiết lập Google Client ID và Secret trong backend/.env.</p>
              <button onclick="window.close()" style="padding:8px 16px; border:none; background:#1976d2; color:#fff; border-radius:4px; cursor:pointer;">Đóng cửa sổ</button>
            </body>
            </html>
        `);
    }

    /**
     * Endpoint callback nhận Authorization Code từ Google OAuth 2.0
     * Xử lý cho cả Quản trị viên (state=admin) và Khách hàng (state=user)
     */
    async handleGoogleCallback(req, res, next) {
        res.removeHeader('Content-Security-Policy');
        res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');

        const { code, error, error_description, state } = req.query;
        const authState = (state || 'admin').toLowerCase();

        // Nếu Google trả về lỗi hoặc người dùng bấm từ chối / hủy
        if (error) {
            return res.status(400).send(`
                <!DOCTYPE html>
                <html lang="vi">
                <head>
                  <meta charset="UTF-8">
                  <title>Đăng nhập Google thất bại</title>
                  <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 40px; background: #fafafa; }
                    .card { background: #fff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); max-width: 420px; margin: 40px auto; }
                    h3 { color: #d32f2f; margin-top: 0; }
                    p { color: #555; font-size: 14px; line-height: 1.6; }
                    button { background: #1976d2; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; margin-top: 15px; }
                  </style>
                </head>
                <body>
                  <div class="card">
                    <h3>❌ Đăng nhập bị hủy hoặc từ chối</h3>
                    <p>${error_description || error || 'Bạn đã đóng hoặc từ chối cấp quyền trên Google.'}</p>
                    <button onclick="window.close()">Đóng cửa sổ</button>
                  </div>
                </body>
                </html>
            `);
        }

        // 1. NẾU LÀ NGƯỜI DÙNG / KHÁCH HÀNG (state = user)
        if (authState === 'user') {
            try {
                const result = await authService.handleGoogleUserOAuthCallback(code);
                return res.status(200).send(`
                    <!DOCTYPE html>
                    <html lang="vi">
                    <head>
                      <meta charset="UTF-8">
                      <title>Đăng nhập thành công</title>
                      <style>
                        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 40px; background: #fafafa; }
                        .card { background: #fff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); max-width: 420px; margin: 40px auto; }
                        h3 { color: #2e7d32; margin-top: 0; }
                        p { color: #555; font-size: 14px; }
                        .avatar { width: 64px; height: 64px; border-radius: 50%; margin: 10px auto; object-fit: cover; border: 2px solid #2e7d32; }
                        .spinner { width: 28px; height: 28px; border: 3px solid #e0e0e0; border-top-color: #2e7d32; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 15px auto; }
                        @keyframes spin { to { transform: rotate(360deg); } }
                      </style>
                    </head>
                    <body>
                      <div class="card">
                        ${result.user.avatar ? `<img src="${result.user.avatar}" class="avatar" alt="Avatar">` : ''}
                        <h3>✅ Đăng nhập Google thành công!</h3>
                        <p>Xin chào <strong>${result.user.name || result.user.email}</strong>.</p>
                        <div class="spinner"></div>
                        <p style="font-size:12px; color:#888;">Đang chuyển hướng về trang web Thế Giới Di Động...</p>
                      </div>
                      <script>
                        if (window.opener) {
                          window.opener.postMessage({
                            type: 'GOOGLE_USER_AUTH_SUCCESS',
                            token: ${JSON.stringify(result.token)},
                            user: ${JSON.stringify(result.user)}
                          }, '*');
                        }
                        setTimeout(() => window.close(), 600);
                      </script>
                    </body>
                    </html>
                `);
            } catch (err) {
                return res.status(400).send(`
                    <!DOCTYPE html>
                    <html lang="vi">
                    <head>
                      <meta charset="UTF-8">
                      <title>Đăng nhập thất bại</title>
                      <style>
                        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 40px; background: #fafafa; }
                        .card { background: #fff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); max-width: 440px; margin: 40px auto; }
                        h3 { color: #d32f2f; margin-top: 0; }
                        p { color: #555; font-size: 14px; }
                        .alert { background: #ffebee; color: #c62828; padding: 12px; border-radius: 6px; font-size: 13px; margin: 15px 0; }
                        button { background: #d32f2f; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; }
                      </style>
                    </head>
                    <body>
                      <div class="card">
                        <h3>❌ Đăng nhập thất bại</h3>
                        <div class="alert">${err.message}</div>
                        <button onclick="window.close()">Đóng cửa sổ</button>
                      </div>
                      <script>
                        if (window.opener) {
                          window.opener.postMessage({
                            type: 'GOOGLE_USER_AUTH_FAILED',
                            message: ${JSON.stringify(err.message)}
                          }, '*');
                        }
                      </script>
                    </body>
                    </html>
                `);
            }
        }

        // 2. NẾU LÀ QUẢN TRỊ VIÊN (state = admin)

        try {
            const result = await authService.handleGoogleOAuthCallback(code);
            return res.status(200).send(`
                <!DOCTYPE html>
                <html lang="vi">
                <head>
                  <meta charset="UTF-8">
                  <title>Xác thực Google thành công</title>
                  <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 40px; background: #fafafa; }
                    .card { background: #fff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); max-width: 420px; margin: 40px auto; }
                    h3 { color: #2e7d32; margin-top: 0; }
                    p { color: #555; font-size: 14px; }
                    .avatar { width: 64px; height: 64px; border-radius: 50%; margin: 10px auto; object-fit: cover; border: 2px solid #2e7d32; }
                    .spinner { width: 28px; height: 28px; border: 3px solid #e0e0e0; border-top-color: #2e7d32; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 15px auto; }
                    @keyframes spin { to { transform: rotate(360deg); } }
                  </style>
                </head>
                <body>
                  <div class="card">
                    ${result.admin.avatar ? `<img src="${result.admin.avatar}" class="avatar" alt="Avatar">` : ''}
                    <h3>✅ Đăng nhập Google thành công!</h3>
                    <p>Chào mừng Quản trị viên <strong>${result.admin.name || result.admin.email}</strong>.</p>
                    <div class="spinner"></div>
                    <p style="font-size:12px; color:#888;">Đang chuyển hướng về Bảng điều khiển Quản trị...</p>
                  </div>
                  <script>
                    if (window.opener) {
                      window.opener.postMessage({
                        type: 'GOOGLE_ADMIN_AUTH_SUCCESS',
                        token: ${JSON.stringify(result.token)},
                        admin: ${JSON.stringify(result.admin)}
                      }, '*');
                    }
                    setTimeout(() => window.close(), 600);
                  </script>
                </body>
                </html>
            `);
        } catch (err) {
            return res.status(403).send(`
                <!DOCTYPE html>
                <html lang="vi">
                <head>
                  <meta charset="UTF-8">
                  <title>Từ chối quyền Quản trị viên</title>
                  <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 40px; background: #fafafa; }
                    .card { background: #fff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); max-width: 440px; margin: 40px auto; }
                    h3 { color: #d32f2f; margin-top: 0; }
                    p { color: #555; font-size: 14px; line-height: 1.6; }
                    .alert { background: #ffebee; color: #c62828; padding: 12px; border-radius: 6px; font-size: 13px; margin: 15px 0; text-align: left; }
                    button { background: #d32f2f; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; margin-top: 10px; }
                  </style>
                </head>
                <body>
                  <div class="card">
                    <h3>⛔ Từ chối quyền Quản trị viên</h3>
                    <div class="alert">${err.message}</div>
                    <p>Vui lòng đăng nhập bằng đúng tài khoản Gmail quản trị viên được chỉ định: <strong>truonghuyy2005@gmail.com</strong>.</p>
                    <button onclick="window.close()">Đóng cửa sổ</button>
                  </div>
                  <script>
                    if (window.opener) {
                      window.opener.postMessage({
                        type: 'GOOGLE_ADMIN_AUTH_FAILED',
                        message: ${JSON.stringify(err.message)}
                      }, '*');
                    }
                  </script>
                </body>
                </html>
            `);
        }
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
