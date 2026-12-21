  // ---------- Storage availability ----------
  // Private/incognito windows (and some locked-down browsers) let localStorage exist but throw
  // on write. Everything below already falls back to in-memory storage so the game still works —
  // this just tells the player up front that nothing will be remembered next time.
  let storageAvailable = true;
  (function detectStorage() {
    try {
      const k = '__galaxyBreakersStorageTest__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
    } catch (e) { storageAvailable = false; }
  })();
  // This one-time probe above only catches storage being unavailable from the start (private
  // browsing, a locked-down environment). A later failure — e.g. quota exceeded once
  // achievements/progress/leaderboard data has accumulated over a long session — used to be
  // swallowed silently by each save site's own try/catch with no further warning, so the
  // player would keep thinking their progress was being saved when it quietly wasn't anymore.
  // Every localStorage.setItem catch block below now also calls this, so the banner (and the
  // `storageAvailable` flag other code already checks) reflects the real current state, not
  // just the state at page load.
  function markStorageUnavailable() {
    if (!storageAvailable) return;
    storageAvailable = false;
    if (storageWarningEl) storageWarningEl.classList.remove('hidden');
  }

