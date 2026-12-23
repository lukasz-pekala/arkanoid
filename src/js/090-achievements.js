  // ---------- Achievements — one-time-ever milestone toasts ----------
  const ACHIEVEMENTS_KEY = 'galaxyBreakersAchievements';
  let memoryAchievements = null;
  let achievementsCache = null; // lazy in-memory mirror — a ball bouncing repeatedly off e.g.
                                 // a wall brick would otherwise hit localStorage on every bounce
  function loadAchievements() {
    if (achievementsCache) return achievementsCache;
    try {
      const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
      achievementsCache = raw ? JSON.parse(raw) : {};
    } catch (e) { achievementsCache = memoryAchievements || {}; }
    return achievementsCache;
  }
  //@include pure/achievements.js
  function unlockAchievement(key, label, major, opts) {
    const all = loadAchievements();
    if (all[key]) return;
    all[key] = true;
    try { localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(all)); } catch (e) { memoryAchievements = all; markStorageUnavailable(); }
    // silent: true skips the toast/sfx here because the call site is already firing its own
    // (e.g. the boss-kill fanfare below, which celebrates every kill, not just the first) —
    // the achievement bookkeeping (badge/cosmetic unlock) still always happens either way.
    if (!(opts && opts.silent)) {
      showToast(label, true, ACHIEVEMENT_BADGES[key]);
      if (major) sfx.achievementMajor(); else sfx.achievementMinor();
    }
    refreshCosmeticOptions();
  }

  // UX3: Collection screen display text — the exact same label strings each unlockAchievement()
  // call site already passes at the moment it fires (see the call sites further down), reused
  // here rather than invented fresh copy, so the Collection screen can never describe an
  // achievement in a way that contradicts what actually unlocked it.
  const ACHIEVEMENT_INFO = {
    flawlessHoliday: 'Flawless rescue',
    combo10: '10x Combo!',
    combo20: '20x Combo — on fire!',
    firstWall: 'First Wall Brick spotted',
    firstGold: 'First Gold Brick broken',
    firstMetal: 'First Metal Brick broken',
    firstConductor: 'First Conductor Brick discharged',
    firstExplosive: 'First TNT Brick detonated',
    chainThroughIce: 'Chain shattered ice in its path!',
    clusterBombs: 'Cluster Bombs! (Fireball + Multiball)',
    bossDefeated: 'Boss Brick defeated!'
  };
