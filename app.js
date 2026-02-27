// Constants
const STORAGE_COMPLAINTS = 'mc_complaints';
const STORAGE_HEROES = 'mc_heroes';

// Initialize default data if none exists
function initData() {
    if (!localStorage.getItem(STORAGE_COMPLAINTS)) {
        localStorage.setItem(STORAGE_COMPLAINTS, JSON.stringify([]));
    }

    if (!localStorage.getItem(STORAGE_HEROES)) {
        // Default workers for the leaderboard
        const heroes = [
            { id: 'w1', name: 'Muthu', ward: 'Ward 42', thanks: 145 },
            { id: 'w2', name: 'Lakshmi', ward: 'Ward 15', thanks: 132 },
            { id: 'w3', name: 'Selvam', ward: 'Ward 8', thanks: 110 }
        ];
        localStorage.setItem(STORAGE_HEROES, JSON.stringify(heroes));
    }
}

// Get all complaints
function getComplaints() {
    return JSON.parse(localStorage.getItem(STORAGE_COMPLAINTS)) || [];
}

// Get heroes data
function getHeroes() {
    return JSON.parse(localStorage.getItem(STORAGE_HEROES)) || [];
}

// Update Home Page statistics
function updateHomeStats() {
    const complaints = getComplaints();

    // Calculate today's stats
    const today = new Date().toDateString();

    let complaintsToday = 0;
    let resolvedToday = 0;

    complaints.forEach(c => {
        const cDate = new Date(c.timeFiled).toDateString();
        if (cDate === today) {
            complaintsToday++;
            if (c.status === 'Resolved') {
                resolvedToday++;
            }
        }
    });

    const cCounter = document.getElementById('counter-complaints');
    const rCounter = document.getElementById('counter-resolved');

    if (cCounter) cCounter.textContent = complaintsToday;
    if (rCounter) rCounter.textContent = resolvedToday;
}

// Render Leaders
function renderLeaderboard() {
    const leaderboardEl = document.getElementById('heroes-list');
    if (!leaderboardEl) return;

    const heroes = getHeroes();

    // Sort by thanks descending
    heroes.sort((a, b) => b.thanks - a.thanks);

    // Take top 3
    const topHeroes = heroes.slice(0, 3);

    leaderboardEl.innerHTML = topHeroes.map((h, i) => `
    <div class="leaderboard-item animate-slide-up" style="animation-delay: ${i * 0.1}s">
      <div class="hero-info">
        <div class="hero-avatar">
          ${i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}
        </div>
        <div>
          <div class="hero-name">${h.name}</div>
          <div class="hero-ward">${h.ward}</div>
        </div>
      </div>
      <div class="hero-thanks">🙏 ${h.thanks}</div>
    </div>
  `).join('');
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    initData();
    updateHomeStats();
    renderLeaderboard();

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('SW registered!', reg))
            .catch(err => console.log('SW registration failed:', err));
    }
});
