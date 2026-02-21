// =============================================
// END / WINNER PAGE
// =============================================
document.addEventListener('DOMContentLoaded', () => {
    if (!getUser()) { window.location.href = 'index.html'; return; }

    const state = loadGameState();
    if (!state.teams?.length) { window.location.href = 'home.html'; return; }

    const teams    = state.teams;
    const maxScore = Math.max(...teams.map(t => t.score));
    const winners  = teams.filter(t => t.score === maxScore);
    const isTie    = winners.length > 1;
    const winner   = winners[0];

    document.getElementById('winner-name').innerText = isTie ? '🤝 تعادل!' : winner.name;

    // Winner players
    const playersDiv = document.getElementById('winner-players');
    if (playersDiv) {
        if (!isTie && winner.players?.length) {
            playersDiv.innerHTML = `
                <div class="winner-players-label">⚡ أبطال الفريق الفائز:</div>
                <div class="winner-players-list">
                    ${winner.players.map(p => `<span class="winner-player-chip">${p}</span>`).join('')}
                </div>`;
        }
    }

    // All team scores
    const container = document.getElementById('final-scores-container');
    if (container) {
        const sorted = [...teams].sort((a, b) => b.score - a.score);
        container.innerHTML = sorted.map((t, rank) => {
            const origIdx    = teams.indexOf(t);
            const isWinner   = t.score === maxScore && !isTie;
            const medals     = ['🥇','🥈','🥉'];
            const medal      = medals[rank] || `${rank + 1}`;
            const playersStr = t.players?.length ? t.players.join(' ، ') : '';
            return `
                <div class="final-score ${isWinner ? 'winner-score' : ''}" style="--tc:${TEAM_COLORS[origIdx]}">
                    <span class="fs-medal">${medal}</span>
                    <div class="fs-team-info">
                        <span class="fs-name">${t.name}</span>
                        ${playersStr ? `<span class="fs-players">${playersStr}</span>` : ''}
                    </div>
                    <span class="fs-score">${t.score}</span>
                </div>`;
        }).join('');
    }

    // Win sound
    const settings = getSettings();
    if (settings.sfx) _dakahSound('win');

    _launchConfetti();
    _spawnParticles();
});

function playAgain() {
    clearGameState();
    window.location.href = 'setup.html';
}

function goHome() {
    clearGameState();
    window.location.href = 'home.html';
}
