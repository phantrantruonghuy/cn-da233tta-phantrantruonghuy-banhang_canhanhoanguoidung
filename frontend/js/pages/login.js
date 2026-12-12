function switchTab(tabName) {
    // Update tabs
    document.querySelectorAll('.auth-tabs button').forEach(btn => {
        btn.classList.remove('active');
    });
    const activeTabBtn = document.getElementById(tabName + '-tab');
    if (activeTabBtn) activeTabBtn.classList.add('active');

    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    const activeContent = document.getElementById(tabName);
    if (activeContent) activeContent.classList.add('active');
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof getRecentRegisteredAccount === 'function' && typeof renderRecentRegisteredAccount === 'function') {
        const recentAccount = getRecentRegisteredAccount();
        if (recentAccount) {
            renderRecentRegisteredAccount(recentAccount, {
                prefill: false,
                clearPassword: false,
                focusPassword: true
            });
        }
    }
});
