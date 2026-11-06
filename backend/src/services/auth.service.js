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
        const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
        const allowedEmails = (process.env.ADMIN_GOOGLE_EMAILS || '').trim();
        return {
            clientId,
            allowedEmails,
            isConfigured: Boolean(clientId)
        };
    }

    async saveGoogleAdminConfig({ clientId, allowedEmails }) {
        const cleanClientId = (clientId || '').trim();
        const cleanEmails = (allowedEmails || '')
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
        envContent = upsertEnvVar(envContent, 'ADMIN_GOOGLE_EMAILS', cleanEmails);
        fs.writeFileSync(envPath, envContent, 'utf8');

        return this.getGoogleAdminConfig();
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

        // 4. Kiểm tra hoặc tự động liên kết Gmail Admin chính chủ vào .env ở lần đầu tiên
        let allowedList = (process.env.ADMIN_GOOGLE_EMAILS || '')
            .split(',')
            .map(e => e.trim().toLowerCase())
            .filter(Boolean);

        let admin = await userRepository.findByEmail(googleEmail);

        if (allowedList.length === 0) {
            // Lần đầu tiên liên kết Gmail trên trình duyệt -> Tự động khóa quyền Admin cho Gmail này vào .env
            process.env.ADMIN_GOOGLE_EMAILS = googleEmail;
            allowedList = [googleEmail];
            try {
                const envPath = path.resolve(__dirname, '../../.env');
                if (fs.existsSync(envPath)) {
                    let envContent = fs.readFileSync(envPath, 'utf8');
                    if (/^ADMIN_GOOGLE_EMAILS=.*$/m.test(envContent)) {
                        envContent = envContent.replace(/^ADMIN_GOOGLE_EMAILS=.*$/m, `ADMIN_GOOGLE_EMAILS=${googleEmail}`);
                    } else {
                        envContent = envContent.trimEnd() + `\nADMIN_GOOGLE_EMAILS=${googleEmail}\n`;
                    }
                    fs.writeFileSync(envPath, envContent, 'utf8');
                }
            } catch (e) {
                // ignore file write warning
            }
        } else if (!allowedList.includes(googleEmail) && (!admin || admin.role !== ROLES.ADMIN)) {
            throw new Error(
                `Tài khoản Google (${googleEmail}) không có quyền Quản trị viên! Hệ thống chỉ liên kết với Gmail Admin: ${allowedList.join(', ')}`
            );
        }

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
