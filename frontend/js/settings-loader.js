// Settings Loader - Tải cài đặt từ localStorage và cập nhật các phần tử trên trang

document.addEventListener('DOMContentLoaded', function() {
    loadAndApplySettings();
});

function resolveSiteAssetUrl(rawUrl) {
    const clean = String(rawUrl || '').trim();
    if (!clean) return '';
    if (/^(https?:|data:|blob:)/i.test(clean)) return clean;

    if (clean.startsWith('/uploads/')) {
        const apiBase = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
            ? API_CONFIG.BASE_URL
            : 'http://localhost:5000/api';
        const origin = apiBase.replace(/\/api\/?$/i, '');
        return `${origin}${clean}`;
    }

    const normalized = clean.replace(/^(\.\.\/|\.\/)+/, '');
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const isSubdir = pathname.includes('/pages/') || pathname.includes('\\pages\\') ||
        pathname.includes('/admin/') || pathname.includes('\\admin\\');
    return isSubdir ? `../${normalized}` : normalized;
}

function syncBrandTextVisibilityForLogo(img) {
    if (!img) return;
    const isWide = (img.naturalWidth > 0 && img.naturalHeight > 0 && (img.naturalWidth / img.naturalHeight) >= 1.8)
        || String(img.src || '').toLowerCase().includes('horizontal');

    const parentLink = img.closest('a, .logo, #logoContainer');
    const brandText = parentLink ? parentLink.querySelector('.logo-brand-text, span[data-setting="websiteName"]') : null;
    if (brandText) {
        brandText.classList.toggle('d-none', isWide);
    }

    if (img.classList.contains('logo-img')) {
        img.style.height = isWide ? '54px' : '52px';
        img.style.width = 'auto';
        img.style.maxWidth = isWide ? '240px' : '64px';
        img.style.objectFit = 'contain';
        img.classList.toggle('me-2', !isWide);
    }
}

function applyWebsiteLogoToDom(rawLogoUrl, websiteName = 'TH Tech') {
    const resolved = resolveSiteAssetUrl(rawLogoUrl);
    if (!resolved) return;

    document.querySelectorAll('img.logo-img, #adminSidebarLogo').forEach(img => {
        img.onload = () => syncBrandTextVisibilityForLogo(img);
        img.src = resolved;
        if (websiteName) img.alt = websiteName;
        if (img.complete && img.naturalWidth > 0) {
            syncBrandTextVisibilityForLogo(img);
        }
    });

    const faviconEl = document.querySelector('link[rel="icon"]');
    if (faviconEl) {
        faviconEl.href = resolved;
        if (resolved.toLowerCase().includes('.svg')) {
            faviconEl.type = 'image/svg+xml';
        } else if (resolved.toLowerCase().includes('.png')) {
            faviconEl.type = 'image/png';
        }
    }
}

async function loadAndApplySettings() {
    // Lấy cài đặt từ Backend Node.js qua SettingService
    let settings = {};
    if (typeof SettingService !== 'undefined') {
        try {
            const res = await SettingService.get();
            settings = (res && (res.data || res.settings || res)) || {};
        } catch (e) {
            console.warn('[SettingsLoader] Dùng cấu hình mặc định');
        }
    }
    
    // Giá trị mặc định
    const websiteName = settings.websiteName || 'TH Tech';
    const websiteLogo = settings.websiteLogo || '';
    const email = settings.email || 'info@thegioididong.com';
    const hotline = settings.hotline || '1800.6789';
    const address = settings.address || '123 Đường ABC, Quận 1, TP.HCM';
    const shippingFee = settings.shippingFee || 0;
    const freeShipMin = settings.freeShipMin || 0;
    const facebook = settings.facebook || '';
    const youtube = settings.youtube || '';
    const instagram = settings.instagram || '';
    const zalo = settings.zalo || '';
    
    // Cập nhật title
    const pageTitle = document.querySelector('title');
    if (pageTitle) {
        if (pageTitle.textContent.includes('Thế Giới Di Động')) {
            pageTitle.textContent = pageTitle.textContent.replace('Thế Giới Di Động', websiteName);
        } else if (pageTitle.textContent.includes('TH Tech')) {
            pageTitle.textContent = pageTitle.textContent.replace('TH Tech', websiteName);
        }
    }

    // Cập nhật logo website (Header, Logo component & Favicon) nếu Admin đã thiết lập
    if (websiteLogo) {
        applyWebsiteLogoToDom(websiteLogo, websiteName);
    }
    
    // Cập nhật tên website trong footer và các vị trí khác
    document.querySelectorAll('[data-setting="websiteName"], .website-name').forEach(el => {
        el.textContent = websiteName;
    });
    
    // Cập nhật hotline
    document.querySelectorAll('[data-setting="hotline"], .setting-hotline').forEach(el => {
        el.textContent = hotline;
        // Cập nhật href nếu là link
        if (el.tagName === 'A') {
            el.href = 'tel:' + hotline.replace(/\./g, '');
        }
    });
    
    // Cập nhật email
    document.querySelectorAll('[data-setting="email"], .setting-email').forEach(el => {
        el.textContent = email;
        // Cập nhật href nếu là link
        if (el.tagName === 'A') {
            el.href = 'mailto:' + email;
        }
    });
    
    // Cập nhật địa chỉ
    document.querySelectorAll('[data-setting="address"], .setting-address').forEach(el => {
        el.textContent = address;
    });
    
    // Cập nhật phí vận chuyển
    document.querySelectorAll('[data-setting="shippingFee"], .setting-shipping-fee').forEach(el => {
        el.textContent = formatCurrency(shippingFee);
    });
    
    // Cập nhật mạng xã hội
    updateSocialLinks(facebook, youtube, instagram, zalo);
    
    // Cập nhật đơn tối thiểu miễn phí ship
    document.querySelectorAll('[data-setting="freeShipMin"], .setting-free-ship-min').forEach(el => {
        el.textContent = formatCurrency(freeShipMin);
    });
    
    // Lưu settings vào window để các script khác có thể sử dụng
    window.siteSettings = {
        websiteName,
        websiteLogo,
        email,
        hotline,
        address,
        shippingFee,
        freeShipMin,
        facebook,
        youtube,
        instagram,
        zalo
    };
    
    console.log('Settings loaded:', window.siteSettings);
}

// Cập nhật các link mạng xã hội
function updateSocialLinks(facebook, youtube, instagram, zalo) {
    // Lấy tất cả các link social (cả footer và contact page)
    const fbLinks = document.querySelectorAll('[data-social="facebook"]');
    const ytLinks = document.querySelectorAll('[data-social="youtube"]');
    const igLinks = document.querySelectorAll('[data-social="instagram"]');
    const zaloLinks = document.querySelectorAll('[data-social="zalo"]');
    
    // Facebook
    fbLinks.forEach(fbLink => {
        if (facebook) {
            fbLink.href = facebook;
            fbLink.style.display = fbLink.classList.contains('btn') ? 'inline-block' : 'inline-block';
            fbLink.target = '_blank';
        } else {
            fbLink.style.display = 'none';
        }
    });
    
    // YouTube
    ytLinks.forEach(ytLink => {
        if (youtube) {
            ytLink.href = youtube;
            ytLink.style.display = ytLink.classList.contains('btn') ? 'inline-block' : 'inline-block';
            ytLink.target = '_blank';
        } else {
            ytLink.style.display = 'none';
        }
    });
    
    // Instagram
    igLinks.forEach(igLink => {
        if (instagram) {
            igLink.href = instagram;
            igLink.style.display = igLink.classList.contains('btn') ? 'inline-block' : 'inline-block';
            igLink.target = '_blank';
        } else {
            igLink.style.display = 'none';
        }
    });
    
    // Zalo
    zaloLinks.forEach(zaloLink => {
        if (zalo) {
            // Zalo link format: https://zalo.me/PHONE_NUMBER
            const zaloUrl = zalo.startsWith('http') ? zalo : `https://zalo.me/${zalo.replace(/\D/g, '')}`;
            zaloLink.href = zaloUrl;
            zaloLink.style.display = zaloLink.classList.contains('btn') ? 'inline-block' : 'inline-block';
            zaloLink.target = '_blank';
        } else {
            zaloLink.style.display = 'none';
        }
    });
}

// Helper function format tiền
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}

// Export để có thể gọi từ bên ngoài
window.loadAndApplySettings = loadAndApplySettings;
