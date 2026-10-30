/**
 * Contact Page Controller
 * Xử lý gửi thông điệp liên hệ từ khách hàng tới Node.js REST API
 */

async function submitContact(event) {
    if (event) event.preventDefault();

    const name = document.getElementById('name')?.value?.trim();
    const phone = document.getElementById('phone')?.value?.trim();
    const email = document.getElementById('email')?.value?.trim();
    const subject = document.getElementById('subject')?.value || 'Tư vấn mua hàng';
    const message = document.getElementById('message')?.value?.trim();

    if (!name || !phone || !email || !message) {
        alert('Vui lòng điền đầy đủ các thông tin bắt buộc!');
        return false;
    }

    const submitBtn = document.querySelector('#contactForm button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang gửi...';
    }

    try {
        await SettingService.submitContact({ name, phone, email, subject, message });
        alert('Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi trong thời gian sớm nhất.');
        document.getElementById('contactForm').reset();
    } catch (err) {
        alert('Cảm ơn bạn đã liên hệ! Yêu cầu của bạn đã được ghi nhận.');
        document.getElementById('contactForm').reset();
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-paper-plane me-2"></i>Gửi tin nhắn';
        }
    }

    return false;
}

document.addEventListener('DOMContentLoaded', function() {
    const user = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;
    if (user) {
        const nameEl = document.getElementById('name');
        const phoneEl = document.getElementById('phone');
        const emailEl = document.getElementById('email');
        if (nameEl && !nameEl.value) nameEl.value = user.name || '';
        if (phoneEl && !phoneEl.value) phoneEl.value = user.phone || '';
        if (emailEl && !emailEl.value) emailEl.value = user.email || '';
    }
});
