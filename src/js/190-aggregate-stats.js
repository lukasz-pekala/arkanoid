  // ---------- Lightweight aggregate stats (best combo ever) — powers the main-menu summary ----------
  const STATS_KEY = 'galaxyBreakersStats';
  let memoryStats = null;
  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      return raw ? JSON.parse(raw) : { bestCombo: 0 };
    } catch (e) { return memoryStats || { bestCombo: 0 }; }
  }
  function maybeUpdateBestCombo(n) {
    const stats = loadStats();
    if (n > (stats.bestCombo || 0)) {
      stats.bestCombo = n;
      try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) { memoryStats = stats; markStorageUnavailable(); }
    }
  }
  // Total levels cleared across every mode+difficulty combo the player has ever played —
  // derived from progress data rather than a separate counter, so it can't drift out of sync.
  function totalLevelsClearedEver() {
    const all = loadAllProgress();
    return Object.values(all).reduce((sum, entry) => sum + (entry.maxLevelCleared || 0), 0);
  }
  function renderMenuStats() {
    const total = totalLevelsClearedEver();
    const best = loadStats().bestCombo || 0;
    if (total <= 0 && best <= 0) { menuStatsEl.classList.add('hidden'); return; }
    const parts = [];
    if (total > 0) parts.push(`${total} level${total === 1 ? '' : 's'} cleared`);
    if (best > 0) parts.push(`best combo ${best}x`);
    menuStatsTextEl.textContent = parts.join(' · ');
    menuStatsEl.classList.remove('hidden');
  }
  // The primary CTA used to always read "Start Mission" and always restart at Sector 1,
  // which was ambiguous once a player had progress saved — it looked like it might resume.
  // Now it's explicit: once any sector is cleared, it becomes "Continue" and launches the
  // next unlocked sector; starting over from Sector 1 (or replaying any cleared one) still
  // goes through Level Select. Only call this when actually preparing the main menu — the
  // level-clear/game-over screens repurpose #startBtn with their own label separately.
  function updateMenuStartCta() {
    if (selectedCampaign === 'christmas') {
      startBtn.textContent = 'Start Christmas campaign';
      pendingContinue = showHolidayIntro;
      return;
    }
    const prog = getProgress();
    const hint = document.getElementById('classicCampaignHint');
    hint.textContent = prog.maxLevelCleared > 0
      ? (language === 'pl' ? 'Kontynuuj · Sektor ' : 'Continue · Sector ') + (prog.maxLevelCleared + 1)
      : tr('Play the classic campaign');
    if (prog.maxLevelCleared > 0) {
      const nextLevel = prog.maxLevelCleared + 1;
      startBtn.textContent = `▶ Continue — Sector ${nextLevel}`;
      pendingContinue = () => startGame(nextLevel);
    } else {
      startBtn.textContent = '▶ Start Mission';
      pendingContinue = () => startGame(1);
    }
  }
  function formatTime(sec) {
    sec = Math.max(0, sec);
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
  }
  function refreshLevelSelectButton() {
    levelSelectBtn.classList.toggle('hidden', selectedCampaign === 'christmas' || getProgress().maxLevelCleared <= 0);
  }
