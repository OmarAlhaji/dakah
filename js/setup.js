// =============================================
// SETUP WIZARD PAGE
// =============================================
class SetupPage {
    constructor() {
        if (!getUser()) { window.location.href = 'index.html'; return; }

        this.players     = [];
        this.teamCount   = 2;
        this.setupTeams  = [];
        this.currentStep = 1;
        this._init();
    }

    _init() {
        document.getElementById('rounds-input')?.addEventListener('input', e => {
            const el = document.getElementById('rounds-value');
            if (el) el.innerText = e.target.value;
        });
        document.getElementById('player-name-input')?.addEventListener('keydown', e => {
            if (e.key === 'Enter') this.addPlayer();
        });
        this.renderPlayersPool();
        _spawnParticles();
    }

    goHome() { window.location.href = 'home.html'; }

    // ---- Step navigation ----
    goToStep(step) {
        if (step > this.currentStep) {
            if (this.currentStep === 1) {
                if (this.players.length < 2) { _showToast('أضف على الأقل ٢ لاعبين عشان تكمل! 👥'); return; }
                if (step === 2) {
                    if (!this.setupTeams.length) this.initSetupTeams();
                    this.renderTeamsAssignment();
                }
            }
            if (this.currentStep === 2 && step === 3) this.renderTeamsSummary();
        }

        const cur  = document.getElementById(`setup-step-${this.currentStep}`);
        const next = document.getElementById(`setup-step-${step}`);
        if (cur)  cur.classList.remove('active');
        if (next) next.classList.add('active');

        document.querySelectorAll('.wizard-step-dot').forEach(el => {
            const s = parseInt(el.dataset.step);
            el.classList.remove('active', 'completed');
            if (s === step)    el.classList.add('active');
            else if (s < step) el.classList.add('completed');
        });

        this.currentStep = step;
    }

    // ---- Step 1: Players ----
    addPlayer() {
        const input = document.getElementById('player-name-input');
        const name  = input.value.trim();
        if (!name) return;
        if (this.players.some(p => p.name === name)) { _showToast('هذا الاسم موجود! 😅'); return; }
        this.players.push({ name });
        input.value = '';
        input.focus();
        this.renderPlayersPool();
        if (this.currentStep === 2) this.renderTeamsAssignment();
    }

    removePlayer(idx) {
        this.setupTeams.forEach(t => {
            t.players = t.players.filter(p => p !== idx).map(p => p > idx ? p - 1 : p);
        });
        this.players.splice(idx, 1);
        this.renderPlayersPool();
        if (this.currentStep === 2) this.renderTeamsAssignment();
    }

    renderPlayersPool() {
        const pool = document.getElementById('players-pool');
        const hint = document.getElementById('pool-empty-hint');
        if (!pool) return;
        pool.querySelectorAll('.player-chip').forEach(el => el.remove());
        if (hint) hint.style.display = this.players.length === 0 ? 'flex' : 'none';
        this.players.forEach((p, i) => {
            const chip = document.createElement('div');
            chip.className = 'player-chip';
            chip.innerHTML = `
                <span class="chip-avatar">${_initials(p.name)}</span>
                <span class="chip-name">${p.name}</span>
                <button class="chip-remove" onclick="event.stopPropagation(); page.removePlayer(${i})">×</button>`;
            pool.appendChild(chip);
        });
    }

    // ---- Step 2: Teams ----
    initSetupTeams() {
        this.setupTeams = [];
        for (let i = 0; i < this.teamCount; i++) {
            this.setupTeams.push({ name: TEAM_DEFAULTS[i], players: [] });
        }
    }

    setTeamCount(n) {
        this.teamCount  = n;
        this.setupTeams = [];
        this.initSetupTeams();
        document.querySelectorAll('.tc-btn').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.count) === n);
        });
        this.renderTeamsAssignment();
    }

    randomizeTeams() {
        if (!this.setupTeams.length) this.initSetupTeams();
        this.setupTeams.forEach(t => t.players = []);
        const indices = [...Array(this.players.length).keys()];
        for (let i = indices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        indices.forEach((pIdx, i) => this.setupTeams[i % this.teamCount].players.push(pIdx));
        this.renderTeamsAssignment();
        _showToast('تم التوزيع العشوائي! 🎲');
    }

    assignPlayerToTeam(playerIdx, teamIdx) {
        this.setupTeams.forEach(t => { t.players = t.players.filter(p => p !== playerIdx); });
        if (teamIdx >= 0) this.setupTeams[teamIdx].players.push(playerIdx);
        this.renderTeamsAssignment();
        document.querySelectorAll('.team-selector-popup').forEach(el => el.remove());
    }

    renderTeamsAssignment() {
        if (!this.setupTeams.length) this.initSetupTeams();
        const grid       = document.getElementById('teams-assignment-grid');
        const unassigned = document.getElementById('unassigned-players');
        if (!grid || !unassigned) return;

        // ── Unassigned pool ──
        const assignedSet = new Set(this.setupTeams.flatMap(t => t.players));
        unassigned.innerHTML = '';
        this.players.forEach((p, i) => {
            if (!assignedSet.has(i)) unassigned.appendChild(this._makeAssignChip(i));
        });
        if (!unassigned.children.length) {
            unassigned.innerHTML = '<span class="all-assigned-msg">جميع اللاعبين مقسمين ✅</span>';
        }

        // Make unassigned pool a drop target (once only)
        if (!unassigned.dataset.dropReady) {
            unassigned.dataset.dropReady = '1';
            unassigned.addEventListener('dragover',  (e) => { e.preventDefault(); unassigned.classList.add('drag-over'); });
            unassigned.addEventListener('dragleave', (e) => { if (!unassigned.contains(e.relatedTarget)) unassigned.classList.remove('drag-over'); });
            unassigned.addEventListener('drop', (e) => {
                e.preventDefault();
                unassigned.classList.remove('drag-over');
                const idx = parseInt(e.dataTransfer.getData('text/plain'));
                if (!isNaN(idx)) this.assignPlayerToTeam(idx, -1);
            });
        }

        // ── Team cards ──
        grid.innerHTML = '';
        this.setupTeams.forEach((team, teamIdx) => {
            const color = TEAM_COLORS[teamIdx];
            const card  = document.createElement('div');
            card.className = 'team-assign-card';
            card.style.cssText = `border-color:${color}; --tc:${color}`;

            // Header (innerHTML fine here – no drag handlers needed)
            const header = document.createElement('div');
            header.className = 'tac-header';
            header.style.cssText = `background:${color}18; border-bottom:1px solid ${color}30`;
            header.innerHTML = `
                <input type="text" class="team-name-inline"
                    id="team-name-card-${teamIdx}" value="${team.name}" style="color:${color}"
                    oninput="page.setupTeams[${teamIdx}].name=this.value; page.renderTeamsSummary()"
                    placeholder="اسم الفريق" onclick="event.stopPropagation()">
                <span class="tac-badge" style="background:${color}">${team.players.length}</span>`;
            card.appendChild(header);

            // Players (DOM elements so we can attach drag listeners)
            const playersDiv = document.createElement('div');
            playersDiv.className = 'tac-players';
            if (team.players.length === 0) {
                playersDiv.innerHTML = '<p class="tac-empty">اسحب أو اضغط على لاعب 👆</p>';
            } else {
                team.players.forEach(pIdx => {
                    const pChip = this._makeTeamChip(pIdx, teamIdx, color);
                    playersDiv.appendChild(pChip);
                });
            }
            card.appendChild(playersDiv);

            // Drop zone on the whole card
            card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('drag-over'); });
            card.addEventListener('dragleave', (e) => { if (!card.contains(e.relatedTarget)) card.classList.remove('drag-over'); });
            card.addEventListener('drop', (e) => {
                e.preventDefault();
                card.classList.remove('drag-over');
                const idx = parseInt(e.dataTransfer.getData('text/plain'));
                if (!isNaN(idx)) this.assignPlayerToTeam(idx, teamIdx);
            });

            grid.appendChild(card);
        });
    }

    // Chip for a player already inside a team (draggable + click-to-remove)
    _makeTeamChip(pIdx, teamIdx, color) {
        const chip = document.createElement('div');
        chip.className = 'player-chip small removable';
        chip.draggable = true;
        chip.innerHTML = `
            <span class="chip-avatar" style="background:${color}55">${_initials(this.players[pIdx]?.name)}</span>
            <span class="chip-name">${this.players[pIdx]?.name || ''}</span>
            <span class="chip-x">×</span>`;
        chip.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', pIdx.toString());
            e.stopPropagation();
            setTimeout(() => chip.classList.add('dragging'), 0);
        });
        chip.addEventListener('dragend', () => chip.classList.remove('dragging'));
        chip.addEventListener('click',   () => this.assignPlayerToTeam(pIdx, -1));
        return chip;
    }

    // Chip for an unassigned player (draggable + click popup)
    _makeAssignChip(playerIdx) {
        const chip = document.createElement('div');
        chip.className = 'player-chip assignable';
        chip.draggable = true;
        chip.innerHTML = `
            <span class="chip-avatar">${_initials(this.players[playerIdx].name)}</span>
            <span class="chip-name">${this.players[playerIdx].name}</span>
            <span class="chip-arrow">▾</span>`;
        chip.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', playerIdx.toString());
            e.stopPropagation();
            setTimeout(() => chip.classList.add('dragging'), 0);
        });
        chip.addEventListener('dragend', () => chip.classList.remove('dragging'));
        chip.addEventListener('click',   (e) => { e.stopPropagation(); this._showTeamPopup(playerIdx, chip); });
        return chip;
    }

    _showTeamPopup(playerIdx, anchorEl) {
        document.querySelectorAll('.team-selector-popup').forEach(el => el.remove());
        const popup = document.createElement('div');
        popup.className = 'team-selector-popup';
        popup.innerHTML = this.setupTeams.map((t, i) => `
            <button class="tsp-option" onclick="page.assignPlayerToTeam(${playerIdx}, ${i})">
                <span class="tsp-dot" style="background:${TEAM_COLORS[i]}"></span>${t.name}
            </button>`).join('') +
            `<button class="tsp-option tsp-unassign" onclick="page.assignPlayerToTeam(${playerIdx}, -1)"><span>✕</span> بدون فريق</button>`;
        anchorEl.style.position = 'relative';
        anchorEl.appendChild(popup);
        setTimeout(() => {
            const handler = (e) => {
                if (!anchorEl.contains(e.target)) { popup.remove(); document.removeEventListener('click', handler); }
            };
            document.addEventListener('click', handler);
        }, 50);
    }

    // ---- Step 3 ----
    renderTeamsSummary() {
        const container = document.getElementById('teams-summary');
        if (!container) return;
        container.innerHTML = this.setupTeams.map((team, i) => `
            <div class="ts-card" style="border-color:${TEAM_COLORS[i]}50">
                <div class="ts-name" style="color:${TEAM_COLORS[i]}">${team.name || `الفريق ${i+1}`}</div>
                <div class="ts-players">
                    ${team.players.map(pIdx => `<span class="ts-chip">${this.players[pIdx]?.name||''}</span>`).join('')
                      || '<span class="ts-empty">لا يوجد لاعبين</span>'}
                </div>
            </div>`).join('');
    }

    // ---- Launch → save state → go to categories ----
    start() {
        const teams = this.setupTeams.map((st, i) => ({
            id:          i + 1,
            name:        st.name.trim() || `الفريق ${i + 1}`,
            players:     st.players.map(pIdx => this.players[pIdx]?.name || '').filter(Boolean),
            score:       0,
            categories:  [],
            helpMethods: { steal: true, double: true, gift: true, change: true }
        }));

        if (teams.length < 2) { alert('يلزم على الأقل فريقين!'); return; }

        saveGameState({
            teams,
            config: { totalRounds: parseInt(document.getElementById('rounds-input')?.value) || 10 },
            gameState: {
                currentRound: 1, currentTeamIndex: 0,
                isDoublePoints: false, pendingNextDouble: false,
                streaks: {}, usedQuestions: []
            }
        });

        window.location.href = 'categories.html';
    }
}

const page = new SetupPage();
