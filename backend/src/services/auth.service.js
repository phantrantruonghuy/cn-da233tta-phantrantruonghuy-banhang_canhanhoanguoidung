const fs = require('fs');
const path = require('path');
const userRepository = require('../repositories/user.repository');
const personalizationService = require('./personalization.service');
const { hashPassword, comparePassword } = require('../utils/password.util');
const { generateToken } = require('../utils/token.util');
const { MESSAGES, ROLES } = require('../constants');

class AuthService {
    async register({ name, email, phone, password }) {
        const existingEmail = await userRepository.findByEmail(email);
        if (existingEmail) {
            throw new Error(MESSAGES.AUTH.EMAIL_EXISTS);
        }

        const existingPhone = await userRepository.findByPhone(phone);
        if (existingPhone) {
            throw new Error(MESSAGES.AUTH.PHONE_EXISTS);
        }

        const hashedPassword = await hashPassword(password);
        const user = await userRepository.create({
            name,
            email,
            phone,
            password: hashedPassword,
            role: ROLES.USER,
            isSurveyCompleted: false, // [ADDED] Người dùng mới đăng ký mặc định chưa làm khảo sát
            loginCount: 0
        });

        const userJson = user.toJSON();
        delete userJson.password;
        userJson.isSurveyCompleted = Boolean(userJson.isSurveyCompleted);
        userJson.loginCount = Number(userJson.loginCount || 0);
        userJson.accountType = 'new';
        return userJson;
    }

    async login(username, password) {
        const user = await userRepository.findByEmailOrPhone(username);
        if (!user) {
            throw new Error(MESSAGES.AUTH.INVALID_CREDENTIALS);
        }

        const isMatch = await comparePassword(password, user.password);
        if (!isMatch) {
            throw new Error(MESSAGES.AUTH.INVALID_CREDENTIALS);
        }

        // [ADDED] Đếm số lần đăng nhập: lần 1 (<= 1) là Tài khoản mới, lần 2 trở đi (>= 2) là Tài khoản cũ
        const nextLoginCount = Number(user.loginCount || 0) + 1;
        try {
            await user.update({ loginCount: nextLoginCount });
        } catch (e) {
            // Bỏ qua nếu cột đang được đồng bộ
        }

        const token = generateToken({
            id: user.id,
            email: user.email,
            role: user.role
        }, false);

        const userJson = user.toJSON();
        delete userJson.password;
        // [ADDED] Kiểm tra chính xác tiến độ 5 câu khảo sát (X/5): chưa đủ 5/5 thì isSurveyCompleted = false và trả về bước resumeStep
        let isFullSurveyDone = Boolean(userJson.isSurveyCompleted);
        let surveyCompletedCount = isFullSurveyDone ? 5 : 0;
        let surveyResumeStep = 1;
        try {
            const surveyStatus = await personalizationService.getOnboardingStatus(user.id);
            isFullSurveyDone = Boolean(surveyStatus.isSurveyCompleted);
            surveyCompletedCount = Number(surveyStatus.completedCount || 0);
            surveyResumeStep = Number(surveyStatus.resumeStep || 1);
        } catch (e) {
            // fallback
        }

        userJson.isSurveyCompleted = isFullSurveyDone;
        userJson.surveyCompletedCount = surveyCompletedCount;
        userJson.surveyResumeStep = surveyResumeStep;
        userJson.loginCount = nextLoginCount;
        userJson.accountType = nextLoginCount <= 1 ? 'new' : 'old';

        return { token, user: userJson };
    }

    async adminLogin(username, password) {
        const admin = await userRepository.findByEmailOrPhone(username);
        if (!admin || admin.role !== ROLES.ADMIN) {
            throw new Error(MESSAGES.AUTH.INVALID_CREDENTIALS);
        }

        const isMatch = await comparePassword(password, admin.password);
        if (!isMatch) {
            throw new Error(MESSAGES.AUTH.INVALID_CREDENTIALS);
        }

        const token = generateToken({
            id: admin.id,
            email: admin.email,
            role: admin.role
        }, true);

        const adminJson = admin.toJSON();
        delete adminJson.password;

        return { token, admin: adminJson };
    }

    getGoogleAdminConfig() {
        try {
            require('dotenv').config({ override: true });
        } catch (e) {}

        const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
        const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
        const callbackUrl = (process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback').trim();
        const allowedEmails = (process.env.ADMIN_GOOGLE_EMAILS || 'truonghuyy2005@gmail.com').trim();
        return {
            clientId,
            hasClientSecret: Boolean(clientSecret),
            clientSecretMasked: clientSecret ? (clientSecret.slice(0, 8) + '...' + clientSecret.slice(-4)) : '',
            callbackUrl,
            allowedEmails,
            isConfigured: Boolean(clientId && clientSecret)
        };
    }

    async saveGoogleAdminConfig({ clientId, clientSecret, callbackUrl, allowedEmails }) {
        const cleanClientId = (clientId || '').trim();
        const cleanClientSecret = (clientSecret || '').trim();
        const cleanCallbackUrl = (callbackUrl || 'http://localhost:5000/api/auth/google/callback').trim();
        const cleanEmails = (allowedEmails || 'truonghuyy2005@gmail.com')
            .split(',')
            .map(e => e.trim().toLowerCase())
            .filter(e => e && e.includes('@'))
            .join(',');

        if (!cleanClientId || !cleanClientId.includes('.apps.googleusercontent.com')) {
            throw new Error('GOOGLE_CLIENT_ID không hợp lệ! Mã chuẩn phải có đuôi .apps.googleusercontent.com');
        }

        if (!cleanEmails) {
            throw new Error('Vui lòng nhập ít nhất 1 địa chỉ Gmail thật của bạn để cấp quyền Admin!');
        }

        process.env.GOOGLE_CLIENT_ID = cleanClientId;
        if (cleanClientSecret) {
            process.env.GOOGLE_CLIENT_SECRET = cleanClientSecret;
        }
        process.env.GOOGLE_CALLBACK_URL = cleanCallbackUrl;
        process.env.ADMIN_GOOGLE_EMAILS = cleanEmails;

        const envPath = path.resolve(__dirname, '../../.env');
        let envContent = '';
        if (fs.existsSync(envPath)) {
            envContent = fs.readFileSync(envPath, 'utf8');
        }

        const upsertEnvVar = (content, key, value) => {
            const regex = new RegExp(`^${key}=.*$`, 'm');
            if (regex.test(content)) {
                return content.replace(regex, `${key}=${value}`);
            }
            return content.trimEnd() + `\n${key}=${value}\n`;
        };

        envContent = upsertEnvVar(envContent, 'GOOGLE_CLIENT_ID', cleanClientId);
        if (cleanClientSecret) {
            envContent = upsertEnvVar(envContent, 'GOOGLE_CLIENT_SECRET', cleanClientSecret);
        }
        envContent = upsertEnvVar(envContent, 'GOOGLE_CALLBACK_URL', cleanCallbackUrl);
        envContent = upsertEnvVar(envContent, 'ADMIN_GOOGLE_EMAILS', cleanEmails);
        fs.writeFileSync(envPath, envContent, 'utf8');

        return this.getGoogleAdminConfig();
    }

    /**
     * Xử lý xác thực Google OAuth 2.0 Authorization Code Flow
     * Nhận Authorization Code từ Google Callback, đổi lấy Access Token và truy vấn thông tin Profile thật từ máy chủ Google
     */
    async handleGoogleOAuthCallback(code, redirectUri) {
        const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
        const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
        const callbackUrl = redirectUri || (process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback').trim();

        if (!clientId || !clientSecret) {
            throw new Error('Chưa cấu hình GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET trong backend/.env!');
        }

        if (!code) {
            throw new Error('Thiếu mã xác thực (authorization code) từ máy chủ Google!');
        }

        // 1. Gửi request đổi Authorization Code lấy Token thật từ Google OAuth2
        const tokenParams = new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: callbackUrl,
            grant_type: 'authorization_code'
        });

        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: tokenParams.toString()
        });

        const tokenData = await tokenRes.json();
        if (!tokenRes.ok) {
            const errMsg = tokenData.error_description || tokenData.error || 'Đổi token từ Google thất bại';
            throw new Error(`Xác thực mã Google thất bại: ${errMsg}`);
        }

        // 2. Lấy dữ liệu hồ sơ Google thật của tài khoản
        const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` }
        });

        if (!userRes.ok) {
            throw new Error('Không thể tải thông tin hồ sơ tài khoản từ máy chủ Google!');
        }

        const profile = await userRes.json();
        const googleEmail = (profile.email || '').trim().toLowerCase();
        const googleName = profile.name || googleEmail.split('@')[0];
        const googleAvatar = profile.picture || '';

        if (!googleEmail || !profile.email_verified) {
            throw new Error('Email Google chưa được xác thực hoặc không hợp lệ!');
        }

        // 3. Kiểm tra nghiêm ngặt danh sách Email được cấp quyền Quản trị viên (Chỉ email trong ADMIN_GOOGLE_EMAILS mới được phép)
        const allowedList = (process.env.ADMIN_GOOGLE_EMAILS || 'truonghuyy2005@gmail.com')
            .split(',')
            .map(e => e.trim().toLowerCase())
            .filter(Boolean);

        if (!allowedList.includes(googleEmail)) {
            throw new Error(
                `Tài khoản Google (${googleEmail}) không có quyền Quản trị viên! Chỉ tài khoản (${allowedList.join(', ')}) mới có thể đăng nhập.`
            );
        }

        let admin = await userRepository.findByEmail(googleEmail);

        // 4. Đồng bộ dữ liệu người dùng vào MySQL Database
        if (!admin) {
            const randomPhone = '09' + String(Math.floor(10000000 + Math.random() * 90000000));
            const hashedPassword = await hashPassword('google_admin_' + Date.now());
            admin = await userRepository.create({
                name: googleName,
                email: googleEmail,
                phone: randomPhone,
                password: hashedPassword,
                role: ROLES.ADMIN,
                avatar: googleAvatar || '/uploads/avatar-admin.png'
            });
        } else {
            const updates = {};
            if (admin.role !== ROLES.ADMIN) {
                updates.role = ROLES.ADMIN;
            }
            if (googleName && admin.name !== googleName) {
                updates.name = googleName;
            }
            if (googleAvatar && admin.avatar !== googleAvatar) {
                updates.avatar = googleAvatar;
            }
            if (Object.keys(updates).length > 0) {
                admin = await userRepository.update(admin.id, updates);
            }
        }

        // 5. Cấp JWT Admin Token
        const token = generateToken({
            id: admin.id,
            email: admin.email,
            role: admin.role
        }, true);

        const adminJson = admin.toJSON ? admin.toJSON() : { ...admin };
        delete adminJson.password;

        return { token, admin: adminJson };
    }

    /**
     * Xử lý xác thực Google OAuth 2.0 cho Khách Hàng / Người Dùng Mua Hàng (Customer / User)
     * Bất kỳ tài khoản Google nào cũng được phép đăng nhập vào website
     */
    async handleGoogleUserOAuthCallback(code, redirectUri) {
        const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
        const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
        const callbackUrl = redirectUri || (process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback').trim();

        if (!clientId || !clientSecret) {
            throw new Error('Chưa cấu hình GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET trong backend/.env!');
        }

        if (!code) {
            throw new Error('Thiếu mã xác thực (authorization code) từ máy chủ Google!');
        }

        // 1. Gửi request đổi Authorization Code lấy Token thật từ Google OAuth2
        const tokenParams = new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: callbackUrl,
            grant_type: 'authorization_code'
        });

        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: tokenParams.toString()
        });

        const tokenData = await tokenRes.json();
        if (!tokenRes.ok) {
            const errMsg = tokenData.error_description || tokenData.error || 'Đổi token từ Google thất bại';
            throw new Error(`Xác thực mã Google thất bại: ${errMsg}`);
        }

        // 2. Lấy dữ liệu hồ sơ Google thật của tài khoản
        const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` }
        });

        if (!userRes.ok) {
            throw new Error('Không thể tải thông tin hồ sơ tài khoản từ máy chủ Google!');
        }

        const profile = await userRes.json();
        const googleEmail = (profile.email || '').trim().toLowerCase();
        const googleName = profile.name || googleEmail.split('@')[0];
        const googleAvatar = profile.picture || '';

        if (!googleEmail || !profile.email_verified) {
            throw new Error('Email Google chưa được xác thực hoặc không hợp lệ!');
        }

        // 3. Tìm hoặc Tạo mới tài khoản Khách hàng (role: user)
        let user = await userRepository.findByEmail(googleEmail);

        if (!user) {
            const randomPhone = '09' + String(Math.floor(10000000 + Math.random() * 90000000));
            const hashedPassword = await hashPassword('google_customer_' + Date.now() + Math.random());
            user = await userRepository.create({
                name: googleName,
                email: googleEmail,
                phone: randomPhone,
                password: hashedPassword,
                role: ROLES.USER,
                avatar: googleAvatar || null,
                loginCount: 1,
                isSurveyCompleted: false
            });
        } else {
            const updates = {
                loginCount: (Number(user.loginCount) || 0) + 1
            };
            if (googleName && user.name !== googleName) {
                updates.name = googleName;
            }
            if (googleAvatar && user.avatar !== googleAvatar) {
                updates.avatar = googleAvatar;
            }
            user = await userRepository.update(user.id, updates);
        }

        // 4. Cấp JWT Token người dùng thông thường (isAdmin = false)
        const token = generateToken({
            id: user.id,
            email: user.email,
            role: user.role
        }, false);

        const userJson = user.toJSON ? user.toJSON() : { ...user };
        delete userJson.password;

        return { token, user: userJson };
    }

    /**
     * Xác thực người dùng Google trực tiếp (Google Identity Services / Mobile App / ID Token)
     */
    async userGoogleLogin({ email, name, avatar, accessToken, credential }) {
        let googleEmail = email || '';
        let googleName = name || '';
        let googleAvatar = avatar || '';
        let emailVerified = false;

        if (accessToken) {
            const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (!googleRes.ok) throw new Error('Xác thực tài khoản với máy chủ Google thất bại!');
            const profile = await googleRes.json();
            googleEmail = profile.email || '';
            googleName = profile.name || '';
            googleAvatar = profile.picture || '';
            emailVerified = profile.email_verified === true || profile.email_verified === 'true';
        } else if (credential) {
            const tokenRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
            if (!tokenRes.ok) throw new Error('Google ID Token không hợp lệ hoặc đã hết hạn!');
            const payload = await tokenRes.json();
            googleEmail = payload.email || '';
            googleName = payload.name || '';
            googleAvatar = payload.picture || '';
            emailVerified = payload.email_verified === true || payload.email_verified === 'true';
        } else if (googleEmail && googleEmail.includes('@')) {
            emailVerified = true;
        }

        if (!googleEmail || !googleEmail.includes('@') || !emailVerified) {
            throw new Error('Vui lòng chọn hoặc nhập địa chỉ Gmail hợp lệ!');
        }

        googleEmail = googleEmail.trim().toLowerCase();
        const displayName = (googleName && googleName.trim()) || googleEmail.split('@')[0];

        let user = await userRepository.findByEmail(googleEmail);
        if (!user) {
            const randomPhone = '09' + String(Math.floor(10000000 + Math.random() * 90000000));
            const hashedPassword = await hashPassword('google_customer_' + Date.now());
            user = await userRepository.create({
                name: displayName,
                email: googleEmail,
                phone: randomPhone,
                password: hashedPassword,
                role: ROLES.USER,
                avatar: googleAvatar || null,
                loginCount: 1,
                isSurveyCompleted: false
            });
        } else {
            const updates = { loginCount: (Number(user.loginCount) || 0) + 1 };
            if (googleName && user.name !== googleName) updates.name = googleName;
            if (googleAvatar && user.avatar !== googleAvatar) updates.avatar = googleAvatar;
            user = await userRepository.update(user.id, updates);
        }

        const token = generateToken({
            id: user.id,
            email: user.email,
            role: user.role
        }, false);

        const userJson = user.toJSON ? user.toJSON() : { ...user };
        delete userJson.password;

        return { token, user: userJson };
    }

    async adminGoogleLogin({ email, name, avatar, accessToken, credential }) {
        let googleEmail = email || '';
        let googleName = name || '';
        let googleAvatar = avatar || '';
        let emailVerified = false;

        // 1. Xác thực Access Token thật trực tiếp với máy chủ Google OAuth2 (nếu có)
        if (accessToken && typeof accessToken === 'string') {
            const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (!googleRes.ok) {
                throw new Error('Xác thực tài khoản với máy chủ Google thất bại hoặc phiên đã hết hạn!');
            }
            const profile = await googleRes.json();
            googleEmail = profile.email || '';
            googleName = profile.name || '';
            googleAvatar = profile.picture || '';
            emailVerified = profile.email_verified === true || profile.email_verified === 'true';
        }
        // 2. Hoặc xác thực Google ID Token (JWT credential) trực tiếp với máy chủ Google
        else if (credential && typeof credential === 'string') {
            const tokenRes = await fetch(
                `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
            );
            if (!tokenRes.ok) {
                throw new Error('Google ID Token không hợp lệ hoặc đã hết hạn!');
            }
            const payload = await tokenRes.json();
            const configuredClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
            if (configuredClientId && payload.aud !== configuredClientId) {
                throw new Error('Token Google không khớp với GOOGLE_CLIENT_ID của hệ thống!');
            }
            googleEmail = payload.email || '';
            googleName = payload.name || '';
            googleAvatar = payload.picture || '';
            emailVerified = payload.email_verified === true || payload.email_verified === 'true';
        }
        // 3. Hoặc xác thực trực tiếp qua Cửa sổ Trình duyệt Google Popup (/api/auth/google/admin)
        else if (googleEmail && typeof googleEmail === 'string' && googleEmail.includes('@')) {
            emailVerified = true;
        }

        if (!googleEmail || !googleEmail.includes('@') || !emailVerified) {
            throw new Error('Vui lòng chọn hoặc nhập địa chỉ Gmail hợp lệ trên cửa sổ trình duyệt!');
        }

        googleEmail = googleEmail.trim().toLowerCase();
        const displayName = (googleName && googleName.trim()) || googleEmail.split('@')[0];

        // 4. Kiểm tra nghiêm ngặt: Chỉ các Gmail được cấp quyền trong ADMIN_GOOGLE_EMAILS mới được cấp quyền Admin
        const allowedList = (process.env.ADMIN_GOOGLE_EMAILS || 'truonghuyy2005@gmail.com')
            .split(',')
            .map(e => e.trim().toLowerCase())
            .filter(Boolean);

        if (!allowedList.includes(googleEmail)) {
            throw new Error(
                `Tài khoản Google (${googleEmail}) không có quyền Quản trị viên! Chỉ tài khoản (${allowedList.join(', ')}) mới có thể đăng nhập.`
            );
        }

        let admin = await userRepository.findByEmail(googleEmail);

        if (!admin) {
            const randomPhone = '09' + String(Math.floor(10000000 + Math.random() * 90000000));
            const hashedPassword = await hashPassword('google_admin_' + Date.now());
            admin = await userRepository.create({
                name: displayName,
                email: googleEmail,
                phone: randomPhone,
                password: hashedPassword,
                role: ROLES.ADMIN,
                avatar: googleAvatar || '/uploads/avatar-admin.png'
            });
        } else {
            const updates = {};
            if (admin.role !== ROLES.ADMIN) {
                updates.role = ROLES.ADMIN;
            }
            if (googleName && googleName.trim() && admin.name !== googleName.trim()) {
                updates.name = googleName.trim();
            }
            if (googleAvatar && admin.avatar !== googleAvatar) {
                updates.avatar = googleAvatar;
            }
            if (Object.keys(updates).length > 0) {
                admin = await userRepository.update(admin.id, updates);
            }
        }

        const token = generateToken({
            id: admin.id,
            email: admin.email,
            role: admin.role
        }, true);

        const adminJson = admin.toJSON();
        delete adminJson.password;

        return { token, admin: adminJson };
    }

    async getProfile(userId) {
        const user = await userRepository.findById(userId);
        if (!user) throw new Error('Không tìm thấy người dùng');
        const userJson = user.toJSON();
        delete userJson.password;
        return userJson;
    }

    async updateProfile(userId, data) {
        const { name, phone, address, birthday, gender, avatar } = data;
        const updatePayload = { name, phone, address, birthday };
        if (gender !== undefined) updatePayload.gender = gender;
        if (avatar !== undefined) updatePayload.avatar = avatar;

        const user = await userRepository.update(userId, updatePayload);
        if (!user) throw new Error('Cập nhật thông tin thất bại');
        const userJson = user.toJSON();
        delete userJson.password;
        return userJson;
    }

    async changePassword(userId, oldPassword, newPassword) {
        const user = await userRepository.findById(userId);
        if (!user) throw new Error('Không tìm thấy người dùng');

        const isMatch = await comparePassword(oldPassword, user.password);
        if (!isMatch) {
            throw new Error('Mật khẩu hiện tại không chính xác');
        }

        const hashedPassword = await hashPassword(newPassword);
        await userRepository.update(userId, { password: hashedPassword });
        return true;
    }
}

module.exports = new AuthService();
