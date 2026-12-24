  //@include pure/streak.js
  // ---------- Daily Challenge streak ----------
  // Playing the Daily Challenge on consecutive calendar days builds a streak, shown on the
  // Daily button so returning tomorrow has a visible reason. Pure date math lives in
  // src/pure/streak.js (unit-tested); this file is only storage + label. Recorded when a
  // daily run STARTS (not on game over) so even a short attempt counts — starting twice in
  // one day is idempotent (see nextDailyStreak).
  const DAILY_STREAK_KEY = 'galaxyBreakersDailyStreak';
  let memoryDailyStreak = null;
  function loadDailyStreak() {
    try {
      const raw = readStoredValue(DAILY_STREAK_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return memoryDailyStreak || {}; }
  }
  function saveDailyStreak(s) {
    try { writeStoredValue(DAILY_STREAK_KEY, JSON.stringify(s)); } catch (e) { memoryDailyStreak = s; markStorageUnavailable(); }
  }
  function refreshDailyStreakLabel() {
    if (!dailyChallengeBtn) return;
    const s = loadDailyStreak();
    // Only a streak played today or yesterday is still alive — an older record would restart
    // at 1 on the next daily run, so advertising it here would be lying.
    const ageDays = s && s.last ? streakDayDiff(s.last, dailyDateKey()) : null;
    if (s && s.streak >= 1 && (ageDays === 0 || ageDays === 1)) {
      dailyChallengeBtn.textContent = s.streak >= 2 ? `Daily Challenge — ${s.streak} day streak` : 'Daily Challenge — Day 1';
    } else {
      dailyChallengeBtn.textContent = 'Daily Challenge';
    }
  }
  function touchDailyStreak() {
    const next = nextDailyStreak(loadDailyStreak(), dailyRunDateKey || dailyDateKey());
    saveDailyStreak(next);
    refreshDailyStreakLabel();
    return next;
  }
  if (dailyChallengeBtn) dailyChallengeBtn.addEventListener('click', touchDailyStreak);
  refreshDailyStreakLabel();
