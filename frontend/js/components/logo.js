/**
 * Logo Component
 * Thành phần hiển thị Logo thương hiệu Thế Giới Di Động
 */
function createLogo() {
    return `
        <!-- Logo -->
        <div class="logo d-flex align-items-center">
            <a href="index.html" class="text-decoration-none d-flex align-items-center">
                <img src="images/banners/08Oct Anis  Free Upload .png" alt="Thế Giới Di Động" class="logo-img me-2" style="height: 80px; width: auto;">
                <span class="fw-bold fs-4 text-white">Thế Giới Di Động</span>
            </a>
        </div>
    `;
}

// Tự động khởi tạo logo khi tải trang nếu có #logoContainer
document.addEventListener('DOMContentLoaded', function() {
    const logoContainer = document.getElementById('logoContainer');
    if (logoContainer && !logoContainer.innerHTML.trim()) {
        logoContainer.innerHTML = createLogo();
    }
});
