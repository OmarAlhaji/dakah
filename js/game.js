// =============================================
// GAME PAGE
// =============================================
class GamePage {
    constructor() {
        if (!getUser()) { window.location.href = 'index.html'; return; }

        const saved = loadGameState();
        if (!saved.teams?.length) { window.location.href = 'setup.html'; return; }

        this.teams  = saved.teams;
        this.config = saved.config || { totalRounds: 10 };

        const gs = saved.gameState || {};
        this.state = {
            currentRound:     gs.currentRound     || 1,
            currentTeamIndex: gs.currentTeamIndex || 0,
            currentQuestion:  null,
            currentCategory:  null,
            isDoublePoints:   gs.isDoublePoints   || false,
            pendingNextDouble: gs.pendingNextDouble || false,
            streaks:          gs.streaks          || {},
            usedQuestions:    new Set(gs.usedQuestions || [])
        };

        // Merge localStorage used questions
        try {
            const savedQ = localStorage.getItem('dakahUsedQuestions');
            if (savedQ) JSON.parse(savedQ).forEach(q => this.state.usedQuestions.add(q));
        } catch(e) {}

        this.settings = getSettings();
        this.sfx = {}; // sounds handled by Web Audio API (_dakahSound)

        this.generateGameHeader();
        this.startTurn();
        _spawnParticles();
    }

    // ==========================================
    // HEADER
    // ==========================================
    generateGameHeader() {
        const header = document.getElementById('game-header-dynamic');
        if (!header) return;

        const scoresHTML = this.teams.map((t, i) => `
            <div class="team-score" id="score-box-${i+1}" style="--tc:${TEAM_COLORS[i]}">
                <div class="team-name"  id="name-display-${i+1}">${t.name}</div>
                <div class="score-value" id="score-display-${i+1}">0</div>
                <div class="team-timer hidden" id="timer-team-${i+1}">30</div>
                <div class="help-methods" id="help-methods-${i+1}">
                    <button class="btn-help" onclick="game.useHelp(${i},'double')"><span>🚀</span><span>دبل</span></button>
                    <button class="btn-help" onclick="game.useHelp(${i},'gift')"><span>🎁</span><span>هدية</span></button>
                    <button class="btn-help" onclick="game.useHelp(${i},'change')"><span>🔄</span><span>تغيير</span></button>
                </div>
            </div>`).join('');

        const isMuted = !this.settings.sfx;
        header.innerHTML = `
            <!-- زينة رمضانية -->
            <div class="rd-deco" aria-hidden="true">
                <span class="rd-item">🌙</span>
                <span class="rd-item">⭐</span>
                <span class="rd-item">🥙</span>
                <span class="rd-item">✨</span>
                <span class="rd-item">🏮</span>
                <span class="rd-item">🌟</span>
            </div>

            <!-- زر كتم الصوت -->
            <button class="btn-mute ${isMuted ? 'muted' : ''}" id="btn-mute-sfx"
                onclick="game.toggleMute()"
                title="${isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}">
                ${isMuted ? '🔇' : '🔊'}
            </button>

            ${scoresHTML}

            <div class="center-counters">
                <div class="round-indicator">
                    <span>جولة</span>
                    <span id="current-round">1</span>
                    <span>/</span>
                    <span id="total-rounds">${this.config.totalRounds}</span>
                </div>
            </div>`;
    }

    toggleMute() {
        this.settings.sfx = !this.settings.sfx;
        setSettings(this.settings);
        const btn = document.getElementById('btn-mute-sfx');
        if (btn) {
            const muted = !this.settings.sfx;
            btn.classList.toggle('muted', muted);
            btn.title     = muted ? 'تشغيل الصوت' : 'كتم الصوت';
            btn.innerHTML = muted ? '🔇' : '🔊';
        }
    }

    // ==========================================
    // GAMEPLAY
    // ==========================================
    startTurn() {
        const team = this.teams[this.state.currentTeamIndex];
        this.state.isDoublePoints  = false;
        this.state.currentQuestion = null;

        const roundEl = document.getElementById('current-round');
        if (roundEl) roundEl.innerText = this.state.currentRound;

        // Category image-cards
        const grid = document.getElementById('categories-container');
        grid.innerHTML = '';
        const teamColor = TEAM_COLORS[this.state.currentTeamIndex];
        team.categories.forEach(cat => {
            const { arabic, emoji } = _catParts(cat);
            const imgUrl = CATEGORY_IMAGES[arabic];
            const btn = document.createElement('button');
            btn.className = 'cat-card';
            btn.style.setProperty('--tc', teamColor);
            btn.innerHTML = `
                <figure class="cat-card-fig">
                    ${imgUrl ? `<img class="cat-card-img" src="${imgUrl}" alt="${arabic}" loading="lazy">` : ''}
                    <div class="cat-card-overlay"></div>
                    <div class="cat-card-footer">
                        ${emoji ? `<span class="cat-card-emoji">${emoji}</span>` : ''}
                        <span class="cat-card-name">${arabic}</span>
                    </div>
                </figure>`;
            const img = btn.querySelector('.cat-card-img');
            if (img) img.addEventListener('error', () => img.remove());
            btn.onclick = () => this.selectCategory(cat);
            grid.appendChild(btn);
        });

        // Turn label
        const turnText = document.getElementById('current-team-turn');
        if (turnText) { turnText.innerText = team.name; turnText.style.color = teamColor; }

        // Active team highlight
        this.teams.forEach((t, i) => { document.getElementById(`score-box-${i+1}`)?.classList.remove('active'); });
        document.getElementById(`score-box-${this.state.currentTeamIndex+1}`)?.classList.add('active');

        this.updateHelpButtons();

        // Turn overlay
        const overlay     = document.getElementById('turn-overlay');
        const overlayName = document.getElementById('overlay-team-name');
        if (overlay && overlayName) {
            overlayName.innerText    = team.name;
            overlayName.style.color  = teamColor;
            overlay.classList.remove('hidden');
            this.playSound('turnStart');
            setTimeout(() => { overlay.classList.add('hidden'); this.switchView('categories'); }, 1300);
        } else {
            this.switchView('categories');
        }
    }

    switchView(viewName) {
        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
        document.getElementById(`view-${viewName}`)?.classList.add('active');
    }

    selectCategory(cat) {
        this.playSound('select');
        this.state.currentCategory = cat;
        this.loadQuestion(cat);
    }

    loadQuestion(category) {
        const allQ = QUESTIONS_DB[category];
        if (!allQ) return;

        const available = allQ.filter(q => !this.state.usedQuestions.has(category + ':' + q.q));
        if (!available.length) { _showToast('خلصت أسئلة هذا القسم! اختاروا غيره 😅'); return; }

        const qData = available[Math.floor(Math.random() * available.length)];
        this.state.currentQuestion = qData;
        this.state.usedQuestions.add(category + ':' + qData.q);
        try { localStorage.setItem('dakahUsedQuestions', JSON.stringify([...this.state.usedQuestions])); } catch(e) {}

        document.getElementById('q-category').innerText = category;
        document.getElementById('q-text').innerText     = qData.q;
        document.getElementById('a-text').innerText     = qData.a;

        const card = document.getElementById('question-card');
        card.classList.remove('flipped');
        document.getElementById('answer-controls').classList.add('hidden');
        document.getElementById('who-answered-btns').innerHTML = '';

        this.switchView('question');
        this.runSequentialTimer();
    }

    // ---- Help Methods ----
    useHelp(teamIndex, type) {
        if (teamIndex !== this.state.currentTeamIndex) { _showToast('هذا مو دورك يا غالي! 🚫'); return; }
        const team = this.teams[teamIndex];
        if (!team.helpMethods[type]) { _showToast('استخدمتوا هذي الوسيلة من قبل!'); return; }
        switch (type) {
            case 'steal':  this.applySteal(teamIndex);  break;
            case 'double': this.applyDouble(teamIndex); break;
            case 'gift':   this.applyGift(teamIndex);   break;
            case 'change': this.applyChange(teamIndex); break;
        }
        team.helpMethods[type] = false;
        this.updateHelpButtons();
    }

    applySteal(teamIndex) {
        const otherIdx  = (teamIndex + 1) % this.teams.length;
        const otherTeam = this.teams[otherIdx];
        const amount    = Math.min(200, otherTeam.score);
        if (amount <= 0) { _showToast('الخصم مفلس! ما يمديك تسرق شي 😂'); return; }
        otherTeam.score -= amount;
        this.teams[teamIndex].score += amount;
        this.updateScoreboard();
        _showToast(`تمت السرقة! 🦹 سرقت ${amount} نقطة من ${otherTeam.name}`);
        this.playSound('correct');
    }

    applyDouble(teamIndex) {
        this.state.isDoublePoints = true;
        _showToast('تم تفعيل الدبل! 🚀 النقاط × 2 لهذه الجولة');
    }

    applyGift(teamIndex) {
        this.teams[teamIndex].score += 100;
        this.updateScoreboard();
        _showToast('مبروك! 🎁 +100 نقطة هدية');
        this.playSound('correct');
    }

    applyChange(teamIndex) {
        if (!document.getElementById('view-question')?.classList.contains('active')) {
            _showToast('لازم تختار سؤال أول! 🤔'); return;
        }
        this.stopTimer();
        _showToast('جاري تغيير السؤال... 🔄');
        setTimeout(() => this.loadQuestion(this.state.currentCategory), 300);
    }

    updateHelpButtons() {
        this.teams.forEach((team, tIdx) => {
            const div = document.getElementById(`help-methods-${tIdx+1}`);
            if (!div) return;
            ['steal','double','gift','change'].forEach(type => {
                const btn = div.querySelector(`button[onclick*="useHelp(${tIdx},'${type}')"]`);
                if (btn) btn.disabled = !team.helpMethods[type];
            });
            div.querySelectorAll('button').forEach(b => {
                b.classList.toggle('not-my-turn', tIdx !== this.state.currentTeamIndex);
            });
        });
    }

    // ---- Timer ----
    runSequentialTimer() { this.stopTimer(); this.timerPhase = 1; this.startTeamTimer(this.state.currentTeamIndex); }

    startTeamTimer(teamIndex) {
        let timeLeft = 30;
        const timerEl = document.getElementById(`timer-team-${teamIndex+1}`);
        document.querySelectorAll('.team-timer').forEach(el => el.classList.add('hidden'));
        if (timerEl) { timerEl.classList.remove('hidden','warning'); timerEl.innerText = timeLeft; }

        this.timerInterval = setInterval(() => {
            timeLeft--;
            if (timerEl) timerEl.innerText = timeLeft;
            if (timeLeft <= 10 && timerEl) { timerEl.classList.add('warning'); this.playSound('tick'); }
            if (timeLeft <= 0) {
                clearInterval(this.timerInterval);
                if (this.timerPhase === 1) {
                    this.timerPhase = 2;
                    this.playSound('wrong');
                    this.startTeamTimer((teamIndex + 1) % this.teams.length);
                } else {
                    this.stopTimer();
                    this.playSound('wrong');
                    this.flipCard();
                }
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) { clearInterval(this.timerInterval); this.timerInterval = null; }
        document.querySelectorAll('.team-timer').forEach(el => el.classList.add('hidden'));
    }

    flipCard() {
        this.stopTimer();
        const card = document.getElementById('question-card');
        if (!card.classList.contains('flipped')) {
            this.playSound('flip');
            card.classList.add('flipped');
            this._renderAnswerButtons();
            document.getElementById('answer-controls').classList.remove('hidden');
        }
    }

    _renderAnswerButtons() {
        const container = document.getElementById('who-answered-btns');
        if (!container) return;
        container.innerHTML = this.teams.map((t, i) => `
            <button class="btn-answer" style="--tc:${TEAM_COLORS[i]}" onclick="game.handleWin(${i})">${t.name}</button>
        `).join('') + `<button class="btn-answer btn-answer-none" onclick="game.handleWin(-1)">ما أحد 🌚</button>`;
    }

    handleWin(winnerIndex) {
        // Lock buttons immediately to prevent double-triggering
        document.querySelectorAll('.btn-answer').forEach(b => {
            b.disabled = true; b.style.pointerEvents = 'none'; b.style.opacity = '0.45';
        });

        if (winnerIndex !== -1) {
            const team = this.teams[winnerIndex];
            let points = 100;
            if (this.state.isDoublePoints)    points *= 2;
            if (this.state.pendingNextDouble) { points *= 2; this.state.pendingNextDouble = false; }

            team.score += points;
            this.playSound('correct');

            // Streak tracking
            Object.keys(this.state.streaks).forEach(k => {
                if (parseInt(k) !== winnerIndex) this.state.streaks[k] = 0;
            });
            this.state.streaks[winnerIndex] = (this.state.streaks[winnerIndex] || 0) + 1;

            const streak = this.state.streaks[winnerIndex];
            if (streak === 3) { team.score += 150; this.playSound('streak'); this._showStreakBanner(`🔥 ثلاثية ${team.name}! +١٥٠ نقطة إضافية`); }
            else if (streak > 3 && streak % 2 === 1) { team.score += 100; this._showStreakBanner(`⚡ سلسلة ${team.name} متواصلة! +١٠٠ نقطة`); }

            this.updateScoreboard();

            const reward = this._rollReward();
            if (reward) {
                this._applyAndShowReward(reward, winnerIndex, points);
            } else {
                _showToast(`✅ +${points} نقطة لـ ${team.name}`);
                setTimeout(() => this.endTurn(), 1600);
            }
        } else {
            this.playSound('wrong');
            if (this.state.streaks) this.state.streaks[this.state.currentTeamIndex] = 0;
            _showToast('لا أحد أجاب صح 😅');
            this.updateScoreboard();
            setTimeout(() => this.endTurn(), 1600);
        }
    }

    // ==========================================
    // REWARDS
    // ==========================================
    _rollReward() {
        const rand = Math.random();
        let cumulative = 0;
        for (const reward of REWARDS) {
            cumulative += reward.chance;
            if (rand < cumulative) return reward;
        }
        return null;
    }

    _applyAndShowReward(reward, winnerIndex, basePoints) {
        const team = this.teams[winnerIndex];
        let bonusDesc = '';

        if (reward.type === 'all') {
            this.teams.forEach(t => t.score += reward.bonus);
            bonusDesc = `+${reward.bonus} نقطة لجميع الفرق!`;
        } else if (reward.multiplier) {
            team.score += basePoints * (reward.multiplier - 1);
            bonusDesc = `إجمالي ${basePoints * reward.multiplier} نقطة هذه الجولة!`;
        } else if (reward.bonus) {
            team.score += reward.bonus;
            bonusDesc = `+${reward.bonus} نقطة إضافية!`;
        } else if (reward.nextDouble) {
            this.state.pendingNextDouble = true;
            bonusDesc = 'الجولة القادمة نقاطها بالضعف ×٢!';
        }

        this.updateScoreboard();
        this._showRewardOverlay(reward, team, bonusDesc);

        const overlay = document.getElementById('reward-overlay');
        if (overlay) {
            overlay._autoClose = setTimeout(() => {
                overlay.removeEventListener('click', overlay._clickDismiss);
                this._hideRewardOverlay();
                this.endTurn();
            }, 4400);
        } else {
            setTimeout(() => this.endTurn(), 500);
        }
    }

    _showRewardOverlay(reward, team, bonusDesc) {
        const overlay  = document.getElementById('reward-overlay');
        const card     = document.getElementById('reward-card');
        const iconEl   = document.getElementById('reward-icon');
        const badgeEl  = document.getElementById('reward-badge');
        const nameEl   = document.getElementById('reward-name');
        const descEl   = document.getElementById('reward-desc');
        const teamEl   = document.getElementById('reward-team-tag');
        if (!overlay || !card || !iconEl || !badgeEl || !nameEl || !descEl || !teamEl) return;

        const isLegendary = reward.rarity === 'legendary';
        const isRare      = reward.rarity === 'rare';
        const teamColor   = TEAM_COLORS[this.teams.indexOf(team)] || '#FFD700';

        iconEl.innerText   = reward.icon;
        nameEl.innerText   = reward.name;
        descEl.innerText   = bonusDesc || reward.desc;
        teamEl.innerText   = `🏆 ${team.name}`;
        teamEl.style.color = teamColor;
        badgeEl.innerText  = isLegendary ? '✨ أسطوري ✨' : isRare ? '⭐ نادر' : '🎁 مكافأة';
        badgeEl.className  = `reward-badge${isLegendary ? ' legendary-badge' : ''}`;
        card.className     = `reward-card${isLegendary ? ' legendary-card' : ''}`;

        card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';

        const sparklesDiv = document.getElementById('reward-sparkles');
        if (sparklesDiv) {
            sparklesDiv.innerHTML = '';
            const chars = ['✨','⭐','🌟','💫','🌙','✦','🌠'];
            const count = isLegendary ? 18 : isRare ? 12 : 7;
            for (let i = 0; i < count; i++) {
                const s = document.createElement('div');
                s.className = 'reward-sparkle';
                const dx  = (Math.random() - 0.5) * 260;
                const dy  = (Math.random() - 0.5) * 260;
                const dur = (Math.random() * 0.8 + 1.2).toFixed(2);
                const del = (Math.random() * 0.6).toFixed(2);
                s.style.cssText = `left:50%;top:50%;animation-delay:${del}s;animation-duration:${dur}s`;
                s.style.setProperty('--dx', `${dx}px`);
                s.style.setProperty('--dy', `${dy}px`);
                s.innerText = chars[Math.floor(Math.random() * chars.length)];
                sparklesDiv.appendChild(s);
            }
        }

        overlay.classList.remove('hidden');
        overlay.style.display = 'flex';
        overlay.style.animation = 'none'; void overlay.offsetWidth; overlay.style.animation = 'fadeIn 0.3s ease';
        this.playSound('reward');

        overlay._clickDismiss = () => {
            overlay.removeEventListener('click', overlay._clickDismiss);
            clearTimeout(overlay._autoClose);
            this._hideRewardOverlay();
            this.endTurn();
        };
        overlay.addEventListener('click', overlay._clickDismiss);
    }

    _hideRewardOverlay() {
        const overlay = document.getElementById('reward-overlay');
        if (!overlay) return;
        overlay.classList.add('hidden');
        overlay.style.display = '';
        overlay.removeEventListener('click', overlay._clickDismiss);
    }

    _showStreakBanner(msg) {
        const banner = document.getElementById('streak-banner');
        if (!banner) return;
        banner.innerText = msg;
        banner.classList.add('show');
        clearTimeout(this._streakTimer);
        this._streakTimer = setTimeout(() => banner.classList.remove('show'), 2800);
    }

    // ==========================================
    // TURN / ROUND END
    // ==========================================
    endTurn() {
        const lastIdx = this.teams.length - 1;
        if (this.state.currentRound >= this.config.totalRounds && this.state.currentTeamIndex === lastIdx) {
            this.endGame(); return;
        }
        if (this.state.currentTeamIndex === lastIdx) {
            this.state.currentRound++;
            this.state.currentTeamIndex = 0;
        } else {
            this.state.currentTeamIndex++;
        }
        this.startTurn();
    }

    endGame() {
        const maxScore = Math.max(...this.teams.map(t => t.score));
        const winner   = this.teams.filter(t => t.score === maxScore)[0];

        // Save leaderboard
        const scores = getScores();
        scores.push({ user: getUser(), team: winner.name, score: winner.score, date: new Date().toISOString() });
        saveScores(scores);
        localStorage.removeItem('dakahUsedQuestions');

        // Pass final teams to end page
        saveGameState({ teams: this.teams });
        window.location.href = 'end.html';
    }

    // ==========================================
    // UTILITIES
    // ==========================================
    updateScoreboard() {
        this.teams.forEach((t, i) => {
            const nameEl  = document.getElementById(`name-display-${i+1}`);
            const scoreEl = document.getElementById(`score-display-${i+1}`);
            if (nameEl) nameEl.innerText = t.name;
            if (scoreEl && scoreEl.innerText != t.score) {
                scoreEl.innerText = t.score;
                scoreEl.classList.remove('score-bump');
                void scoreEl.offsetWidth; // reflow
                scoreEl.classList.add('score-bump');
            }
        });
    }

    resolveEvent() { this.switchView('categories'); }

    playSound(type) {
        if (!this.settings.sfx) return;
        _dakahSound(type);
    }
}

const game = new GamePage();
window.game = game;
