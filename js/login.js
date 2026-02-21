// =============================================
// LOGIN PAGE
// =============================================
document.addEventListener('DOMContentLoaded', () => {
    if (getUser()) { window.location.href = 'home.html'; return; }

    const input = document.getElementById('username-input');
    if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });

    _spawnParticles();
});

function doLogin() {
    const username = document.getElementById('username-input').value.trim();
    if (!username) { _showToast('يا الحبيب، اكتب اسمك أول! 👋'); return; }
    setUser(username);
    window.location.href = 'home.html';
}
