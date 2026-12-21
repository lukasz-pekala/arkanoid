  // ---------- Level progress (per mode+difficulty) — powers "Level Select" / resume ----------
  const PROGRESS_KEY = 'galaxyBreakersProgress';
  let memoryProgress = null;
  function loadAllProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return memoryProgress || {}; }
  }
  function saveAllProgress(all) {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(all)); } catch (e) { memoryProgress = all; markStorageUnavailable(); }
  }
  function progressKey() { return gameMode + ':' + difficulty; }
  function getProgress() {
    const all = loadAllProgress();
    return all[progressKey()] || { maxLevelCleared: 0, levels: {} };
  }
  // Call when a level is cleared — records the new max-cleared level and updates bests.
  // Returns whether this run set a new best, so the clear screen can show "NEW BEST!".
  function recordLevelClear(levelNum, timeSec, scoreGained) {
    const all = loadAllProgress();
    const key = progressKey();
    const entry = all[key] || { maxLevelCleared: 0, levels: {} };
    entry.maxLevelCleared = Math.max(entry.maxLevelCleared, levelNum);
    const prior = entry.levels[levelNum] || {};
    const isNewBestTime = prior.bestTime === undefined || timeSec < prior.bestTime;
    const isNewBestScore = prior.bestScore === undefined || scoreGained > prior.bestScore;
    entry.levels[levelNum] = {
      bestTime: isNewBestTime ? timeSec : prior.bestTime,
      bestScore: isNewBestScore ? scoreGained : prior.bestScore
    };
    all[key] = entry;
    saveAllProgress(all);
    return {
      isNewBestTime, isNewBestScore,
      bestTime: entry.levels[levelNum].bestTime,
      bestScore: entry.levels[levelNum].bestScore
    };
  }
