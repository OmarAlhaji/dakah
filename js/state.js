// =============================================
// DAKAH — STATE MANAGEMENT
// sessionStorage  → game state (lost on tab close)
// localStorage    → user data, scores, settings (persists)
// =============================================

const STATE_KEY = 'dakah_game_state';

function saveGameState(data) {
    try {
        const existing = loadGameState();
        const merged   = { ...existing, ...data };
        // Flatten nested gameState if present
        if (data.gameState) merged.gameState = { ...(existing.gameState || {}), ...data.gameState };
        // Convert Set → Array
        if (merged.gameState?.usedQuestions instanceof Set) {
            merged.gameState.usedQuestions = [...merged.gameState.usedQuestions];
        }
        sessionStorage.setItem(STATE_KEY, JSON.stringify(merged));
    } catch(e) { console.error('State save failed:', e); }
}

function loadGameState() {
    try { return JSON.parse(sessionStorage.getItem(STATE_KEY)) || {}; }
    catch(e) { return {}; }
}

function clearGameState() { sessionStorage.removeItem(STATE_KEY); }

// ---- User ----
function getUser()          { return localStorage.getItem('saudiGameUser'); }
function setUser(name)      { localStorage.setItem('saudiGameUser', name); }
function removeUser()       { localStorage.removeItem('saudiGameUser'); }

// ---- Settings ----
function getSettings() {
    try { return JSON.parse(localStorage.getItem('saudiGameSettings')) || { sfx: true }; }
    catch(e) { return { sfx: true }; }
}
function setSettings(s) { localStorage.setItem('saudiGameSettings', JSON.stringify(s)); }

// ---- Scores (leaderboard) ----
function getScores() {
    try { return JSON.parse(localStorage.getItem('saudiGameScores')) || []; }
    catch(e) { return []; }
}
function saveScores(scores) { localStorage.setItem('saudiGameScores', JSON.stringify(scores)); }
