  // ---------- Leaderboard (localStorage, falls back to in-memory if unavailable) ----------
  const LEADERBOARD_KEY = 'galaxyBreakersScores';
  let memoryScores = [];
  function loadScores() {
    try {
      const raw = readStoredValue(LEADERBOARD_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return memoryScores; }
  }
  function saveScoresList(list) {
    try { writeStoredValue(LEADERBOARD_KEY, JSON.stringify(list)); } catch (e) { memoryScores = list; markStorageUnavailable(); }
  }
  function qualifiesForLeaderboard(s) {
    if (s <= 0) return false;
    const list = loadScores();
    if (list.length < 10) return true;
    return s > list[list.length - 1].score;
  }
  function projectedRank(s) {
    const list = loadScores();
    let rank = 1;
    for (const e of list) if (e.score >= s) rank++;
    return rank;
  }
  // DESKTOP: peak-combo leaderboard column — `combo` is optional (older saved entries made
  // before this existed simply won't have it; the render functions below handle that with a
  // "—" placeholder rather than assuming every entry has one).
  function addScoreToLeaderboard(name, s, lvl, combo) {
    const list = loadScores();
    list.push({ name: (name || '').trim().slice(0, 16) || 'Player', score: s, level: lvl, combo: combo || 0 });
    list.sort((a, b) => b.score - a.score);
    list.length = Math.min(list.length, 10);
    saveScoresList(list);
    return list;
  }

  // ---------- Daily Challenge — its own fixed-seed run and its own small leaderboard,
  // keyed by today's date so it naturally resets tomorrow. dailyDateKey()/dailySeedNumber()
  // are defined down in the Seeded RNG section (generated from src/pure/rng.js) since they're pure
  // date math shared by both the seed and the leaderboard key — function hoisting means it's
  // fine to call them here even though their definition appears later in the file. ----------
  const DAILY_LEADERBOARD_PREFIX = 'galaxyBreakersDailyScores_';
  let memoryDailyScores = {};
  function loadDailyScores(dateKey = dailyDateKey()) {
    const key = DAILY_LEADERBOARD_PREFIX + dateKey;
    try {
      const raw = readStoredValue(key);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return memoryDailyScores[key] || []; }
  }
  function addScoreToDailyLeaderboard(name, s, lvl, combo) {
    const dateKey = dailyRunDateKey || dailyDateKey();
    const key = DAILY_LEADERBOARD_PREFIX + dateKey;
    const list = loadDailyScores(dateKey);
    list.push({ name: (name || '').trim().slice(0, 16) || 'Player', score: s, level: lvl, combo: combo || 0 });
    list.sort((a, b) => b.score - a.score);
    list.length = Math.min(list.length, 10);
    try { writeStoredValue(key, JSON.stringify(list)); } catch (e) { memoryDailyScores[key] = list; markStorageUnavailable(); }
    return list;
  }
  function renderDailyLeaderboard(dateKey = dailyDateKey()) {
    const list = loadDailyScores(dateKey);
    leaderboardListEl.innerHTML = '';
    if (list.length === 0) {
      const li = document.createElement('li');
      li.textContent = "No Daily Challenge scores yet today — be the first!";
      leaderboardListEl.appendChild(li);
      return;
    }
    list.forEach((e, i) => {
      const li = document.createElement('li');
      const left = document.createElement('span'); left.textContent = `${i + 1}. ${e.name}`;
      // DESKTOP: peak-combo column — "—" for older entries saved before this existed
      // (e.combo is undefined there), rather than a misleading "0x".
      const comboText = e.combo ? ` · ${e.combo}x combo` : '';
      const right = document.createElement('span'); right.textContent = `${e.score} (Lv ${e.level}${comboText})`;
      li.appendChild(left); li.appendChild(right);
      leaderboardListEl.appendChild(li);
    });
  }
  function startDailyChallenge() {
    overlay.classList.add('hidden');
    startGame(1, true);
  }
  function renderLeaderboard() {
    const list = loadScores();
    leaderboardListEl.innerHTML = '';
    if (list.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'No scores yet — be the first!';
      leaderboardListEl.appendChild(li);
      return;
    }
    list.forEach((e, i) => {
      const li = document.createElement('li');
      const left = document.createElement('span'); left.textContent = `${i + 1}. ${e.name}`;
      // DESKTOP: peak-combo column — "—" for older entries saved before this existed
      // (e.combo is undefined there), rather than a misleading "0x".
      const comboText = e.combo ? ` · ${e.combo}x combo` : '';
      const right = document.createElement('span'); right.textContent = `${e.score} (Lv ${e.level}${comboText})`;
      li.appendChild(left); li.appendChild(right);
      leaderboardListEl.appendChild(li);
    });
  }
  highScoresBtn.addEventListener('click', () => {
    leaderboardTitleEl.textContent = 'HIGH SCORES';
    renderLeaderboard();
    leaderboardOverlay.classList.remove('hidden');
  });
  if (dailyChallengeBtn) dailyChallengeBtn.addEventListener('click', () => startDailyChallenge());
  // Only ever visible on the game-over screen — a direct way back to the real main menu
  // (where mode/difficulty can actually be changed) without it also being the "start a new
  // run" button. No confirmation needed here: unlike the pause-menu Quit, the run is already
  // over by the time this button is visible, so there's nothing in-progress to lose.
  mainMenuBtn.addEventListener('click', () => returnToMenu());
  leaderboardCloseBtn.addEventListener('click', () => leaderboardOverlay.classList.add('hidden'));
  saveScoreBtn.addEventListener('click', () => {
    if (dailyChallengeActive) {
      addScoreToDailyLeaderboard(initialsInput.value, score, level, runStats.peakCombo);
      leaderboardTitleEl.textContent = `DAILY CHALLENGE — ${dailyRunDateKey || dailyDateKey()}`;
      renderDailyLeaderboard(dailyRunDateKey || dailyDateKey());
      leaderboardOverlay.classList.remove('hidden');
    } else {
      addScoreToLeaderboard(initialsInput.value, score, level, runStats.peakCombo);
    }
    scoreEntryEl.classList.add('hidden');
  });

