// =============================================
// HOME PAGE
// =============================================
document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    if (!user) { window.location.href = 'index.html'; return; }

    const welcomeEl = document.getElementById('welcome-msg');
    if (welcomeEl) welcomeEl.innerText = `هلا والله، ${user}!`;

    document.getElementById('main-nav')?.classList.remove('hidden');
    _showSection('home');

    const sfxToggle = document.getElementById('toggle-sfx');
    if (sfxToggle) sfxToggle.checked = getSettings().sfx;

    _spawnParticles();
});

function _showSection(name) {
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    const target = document.getElementById(`screen-${name}`);
    if (target) target.classList.add('active');
}

function goHome()    { _showSection('home'); }
function goToSetup() { window.location.href = 'setup.html'; }

function showLeaderboard() {
    const list   = document.getElementById('leaderboard-list');
    const scores = getScores();
    let html = '<div class="lb-item header"><span>#</span><span>الفريق</span><span>نقاط</span></div>';
    if (!scores.length) {
        html += '<div style="text-align:center;padding:30px;color:#aaa">ما فيه أحد فاز للحين! 🌚</div>';
    } else {
        scores.sort((a, b) => b.score - a.score).slice(0, 10).forEach((s, i) => {
            const badge = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`;
            html += `<div class="lb-item"><span>${badge}</span><span>${s.team} (${s.user})</span><span>${s.score}</span></div>`;
        });
    }
    list.innerHTML = html;
    _showSection('leaderboard');
}

function doLogout() {
    removeUser();
    window.location.href = 'index.html';
}

function toggleSfx() {
    const s = getSettings();
    s.sfx = document.getElementById('toggle-sfx').checked;
    setSettings(s);
}

function exportData() {
    const data    = { user: getUser(), settings: getSettings(), scores: getScores() };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', 'dakah_data.json');
    document.body.appendChild(a); a.click(); a.remove();
}

function importData(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (data.user)     setUser(data.user);
            if (data.settings) setSettings(data.settings);
            if (data.scores)   saveScores(data.scores);
            alert('تم استرجاع البيانات بنجاح! 🎉');
            location.reload();
        } catch(err) { alert('الملف خربان أو مو صحيح! ❌'); }
    };
    reader.readAsText(file);
}

function clearData() {
    if (confirm('متأكد تبي تمسح كل شي؟ (بنسوي تسجيل خروج)')) {
        localStorage.clear();
        clearGameState();
        window.location.href = 'index.html';
    }
}
