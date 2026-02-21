// =============================================
// DAKAH — SHARED CONSTANTS & UTILITIES
// =============================================

const TEAM_COLORS   = ['#6C63FF', '#00E676', '#FF6B6B', '#FFD700'];
const TEAM_DEFAULTS = ['الصقور ⚡', 'الذئاب 🐺', 'الأسود 🦁', 'النسور 🦅'];

const CATEGORY_IMAGES = {
    'دينية':          'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=420&h=560&fit=crop&q=80',
    'جغرافيا':        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=420&h=560&fit=crop&q=80',
    'تاريخ':          'https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?w=420&h=560&fit=crop&q=80',
    'أعلام ودول':     'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=420&h=560&fit=crop&q=80',
    'سيارات':         'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=420&h=560&fit=crop&q=80',
    'رياضة':          'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=420&h=560&fit=crop&q=80',
    'ذكاء وألغاز':    'https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?w=420&h=560&fit=crop&q=80',
    'أفلام ومسلسلات': 'https://images.unsplash.com/photo-1489599849927-9e592754f7d6?w=420&h=560&fit=crop&q=80',
    'شخصيات مشهورة': 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=420&h=560&fit=crop&q=80',
    'ثقافة عامة':     'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=420&h=560&fit=crop&q=80',
};

function _catParts(cat) {
    const arabic = cat.replace(/[^\u0600-\u06FF\s]/g, '').trim();
    const emoji  = cat.replace(/[\u0600-\u06FF\s]/g, '').trim();
    return { arabic, emoji };
}

const REWARDS = [
    { id: 'moon_blessing', icon: '🌙', rarity: 'common',    name: 'بركة القمر 🌙',    desc: 'نقاط إضافية بركة رمضانية!',           bonus: 150,              chance: 0.07, color: '#FFD700' },
    { id: 'lantern',       icon: '🏮', rarity: 'common',    name: 'فانوس الخير 🏮',   desc: '+٨٠ نقطة لجميع الفرق!',             bonus: 80,  type: 'all', chance: 0.05, color: '#FF8C42' },
    { id: 'iftar_joy',     icon: '🌅', rarity: 'common',    name: 'فرحة الإفطار 🌅',  desc: 'اللمة تجيب الفرحة! +١٠٠ نقطة',       bonus: 100,              chance: 0.06, color: '#FF8C42' },
    { id: 'sahur_gift',    icon: '🌠', rarity: 'common',    name: 'هدية السحور 🌠',   desc: 'نجوم الليل تكافئك! +٥٠ نقطة',        bonus: 50,               chance: 0.05, color: '#48CAE4' },
    { id: 'moon_star',     icon: '⭐', rarity: 'rare',      name: 'نجمة رمضان ⭐',    desc: 'أنت نجم هذه الليلة! +٢٠٠ نقطة',      bonus: 200,              chance: 0.03, color: '#FFB347' },
    { id: 'double_next',   icon: '🌕', rarity: 'rare',      name: 'قمر رمضان 🌕',    desc: 'الجولة القادمة نقاطها بالضعف ×٢', nextDouble: true,          chance: 0.03, color: '#9B59B6' },
    { id: 'lailat_alqadr', icon: '✨', rarity: 'legendary', name: '✨ ليلة القدر ✨', desc: 'خير من ألف شهر! النقاط × ٣',     multiplier: 3,             chance: 0.01, color: '#FFD700' },
];

// =============================================
// SHARED UI
// =============================================
let _toastTimer = null;
function _showToast(msg) {
    const toast = document.getElementById('game-toast');
    if (!toast) return;
    toast.innerText = msg;
    toast.classList.add('toast-show');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => toast.classList.remove('toast-show'), 2800);
}

function _spawnParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    for (let i = 0; i < 18; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.cssText = `
            left:${Math.random()*100}%; top:${Math.random()*100}%;
            width:${Math.random()*4+2}px; height:${Math.random()*4+2}px;
            animation-delay:${Math.random()*8}s;
            animation-duration:${Math.random()*10+8}s;
            opacity:${Math.random()*0.4+0.1};`;
        container.appendChild(p);
    }
}

function _initials(name) { return name ? name.charAt(0) : '؟'; }

// =============================================
// WEB AUDIO SOUND ENGINE 🔊
// =============================================
let _sfxCtx = null;

function _getSfxCtx() {
    if (!_sfxCtx) _sfxCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (_sfxCtx.state === 'suspended') _sfxCtx.resume();
    return _sfxCtx;
}

function _dakahSound(type) {
    try {
        const ctx = _getSfxCtx();
        const now = ctx.currentTime;
        const V   = 0.28; // medium volume — not too loud

        // ── helpers ──
        const tone = (freq, t, dur, shape = 'sine', v = V) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.type = shape;
            o.frequency.value = freq;
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(v, t + 0.012);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            o.start(t); o.stop(t + dur + 0.06);
        };

        const noise = (t, dur, v = V * 0.45) => {
            const buf  = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            const src = ctx.createBufferSource();
            const g   = ctx.createGain();
            src.buffer = buf; src.connect(g); g.connect(ctx.destination);
            g.gain.setValueAtTime(v, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            src.start(t); src.stop(t + dur + 0.05);
        };

        const sweep = (f0, f1, t, dur, shape = 'sine', v = V) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.type = shape;
            o.frequency.setValueAtTime(f0, t);
            o.frequency.exponentialRampToValueAtTime(f1, t + dur);
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(v, t + 0.012);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            o.start(t); o.stop(t + dur + 0.06);
        };

        switch (type) {

            case 'correct':
                // دقات صاعدة دافئة — C5 E5 G5 C6
                tone(523,  now,        0.28);
                tone(659,  now + 0.11, 0.28);
                tone(784,  now + 0.22, 0.28);
                tone(1047, now + 0.33, 0.45);
                break;

            case 'wrong':
                // هبوط ناعم بدون قسوة
                tone(320, now,        0.22, 'sine', V * 0.55);
                tone(220, now + 0.18, 0.38, 'sine', V * 0.38);
                break;

            case 'win':
                // نشيد نصر — 5 نغمات + وتر ختامي
                [523, 659, 784, 1047, 1319].forEach((f, i) =>
                    tone(f, now + i * 0.13, 0.28 + i * 0.04));
                tone(523,  now + 0.80, 0.90, 'sine', V * 0.9);
                tone(659,  now + 0.80, 0.90, 'sine', V * 0.7);
                tone(784,  now + 0.80, 0.90, 'sine', V * 0.55);
                break;

            case 'flip':
                // قلب بطاقة — خشخشة قصيرة
                noise(now, 0.10, V * 0.35);
                sweep(500, 220, now, 0.12, 'sine', V * 0.18);
                break;

            case 'select':
                // ضغطة ناعمة
                tone(880, now,        0.07, 'sine', V * 0.38);
                tone(440, now + 0.05, 0.09, 'sine', V * 0.22);
                break;

            case 'streak':
                // طاقة متصاعدة
                sweep(200, 1400, now,        0.55, 'sawtooth', V * 0.42);
                sweep(300, 1800, now + 0.08, 0.50, 'sine',     V * 0.28);
                tone(1568, now + 0.55, 0.40, 'sine', V * 0.55);
                break;

            case 'reward':
                // بريق سحري
                [1047, 1319, 1568, 2093, 2637].forEach((f, i) =>
                    tone(f, now + i * 0.09, 0.30, 'sine', V * 0.45));
                break;

            case 'turnStart':
                // إعلان دور — طبلة + انطلاق
                tone(80,  now,        0.30, 'sine',  V * 0.55);
                noise(now, 0.20, V * 0.18);
                sweep(300, 700, now + 0.15, 0.35, 'sine', V * 0.32);
                break;

            case 'tick':
                // دقة ساعة هادئة
                tone(900, now, 0.035, 'sine', V * 0.12);
                break;
        }
    } catch (e) { /* AudioContext not supported */ }
}

function _launchConfetti() {
    const wrap = document.getElementById('confetti-wrap');
    if (!wrap) return;
    const colors = ['#6C63FF','#00E676','#FF6B6B','#FFD700','#00B4DB','#FF8C00'];
    for (let i = 0; i < 60; i++) {
        const c = document.createElement('div');
        c.className = 'confetti-piece';
        c.style.cssText = `
            left:${Math.random()*100}%;
            background:${colors[Math.floor(Math.random()*colors.length)]};
            width:${Math.random()*8+5}px; height:${Math.random()*14+8}px;
            animation-delay:${Math.random()*2}s; animation-duration:${Math.random()*1.5+1.5}s;
            border-radius:${Math.random()>0.5?'50%':'2px'};
            transform:rotate(${Math.random()*360}deg);`;
        wrap.appendChild(c);
    }
    setTimeout(() => { wrap.innerHTML = ''; }, 5000);
}
