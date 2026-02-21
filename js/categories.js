// =============================================
// CATEGORY SELECTION PAGE
// =============================================
class CategoriesPage {
    constructor() {
        if (!getUser()) { window.location.href = 'index.html'; return; }

        const state = loadGameState();
        this.teams  = state.teams  || [];
        this.config = state.config || { totalRounds: 10 };

        if (!this.teams.length) { window.location.href = 'setup.html'; return; }

        this._render();
        _spawnParticles();
    }

    _render() {
        const cats = Object.keys(QUESTIONS_DB);
        const area = document.getElementById('team-selection-area');
        if (!area) return;
        area.innerHTML = '';

        this.teams.forEach((team, teamIdx) => {
            const box = document.createElement('div');
            box.className = 'team-select-box';
            box.style.setProperty('--tc', TEAM_COLORS[teamIdx]);
            box.innerHTML = `
                <h3 style="color:${TEAM_COLORS[teamIdx]}">${team.name}</h3>
                <div class="cat-checkboxes" id="cat-options-team${teamIdx + 1}"></div>`;
            area.appendChild(box);

            const container = box.querySelector(`#cat-options-team${teamIdx + 1}`);
            cats.forEach(cat => {
                const { arabic, emoji } = _catParts(cat);
                const imgUrl = CATEGORY_IMAGES[arabic];
                const label  = document.createElement('label');
                label.className = 'cat-option-label';
                label.innerHTML = `
                    <input type="checkbox" class="cat-option-input" value="${cat}" data-team="${teamIdx}">
                    <span class="cat-img-card">
                        ${imgUrl ? `<img class="cat-card-img" src="${imgUrl}" alt="${arabic}" loading="lazy">` : ''}
                        <div class="cat-card-overlay"></div>
                        <div class="cat-card-footer">
                            ${emoji ? `<span class="cat-card-emoji">${emoji}</span>` : ''}
                            <span class="cat-card-name">${arabic}</span>
                        </div>
                        <div class="cat-selected-check">✓</div>
                    </span>`;
                const img = label.querySelector('.cat-card-img');
                if (img) img.addEventListener('error', () => img.remove());
                container.appendChild(label);
            });
        });
    }

    submit() {
        let valid = true;
        this.teams.forEach((team, teamIdx) => {
            const opts = Array.from(document.querySelectorAll(`input[data-team="${teamIdx}"]:checked`)).map(el => el.value);
            if (opts.length < 2) valid = false;
            team.categories = opts;
        });

        if (!valid) { alert('كل فريق لازم يختار على الأقل قسمين! ⚠️'); return; }

        saveGameState({ teams: this.teams });
        window.location.href = 'game.html';
    }
}

const page = new CategoriesPage();
