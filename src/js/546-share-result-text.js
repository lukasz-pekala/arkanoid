  // ---------- Shareable result text ----------
  // The scorecard PNG (530-scorecard-image.js) is the visual share; this is the plain-text
  // twin for chat/social posts where an image upload is awkward and a copyable one-liner
  // ("Daily Challenge 2026-12-21 · Sector 5 · Score 12,340 · …") is what actually spreads.
  // Reads the same run state as the scorecard so text and image can never disagree.
  function buildResultText() {
    const diffLabel = (DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.medium).label;
    const kind = dailyChallengeActive
      ? `Daily Challenge ${dailyRunDateKey || dailyDateKey()}${activeMutator ? ' (' + activeMutator.label + ')' : ''}`
      : `${gameMode === 'single' ? 'Single' : 'Co-op'} · ${diffLabel}`;
    let streakNote = '';
    if (dailyChallengeActive && typeof loadDailyStreak === 'function') {
      const ds = loadDailyStreak();
      if (ds && ds.last === (dailyRunDateKey || dailyDateKey()) && ds.streak >= 2) streakNote = ` · ${ds.streak} day streak`;
    }
    return `Galaxy Breakers — ${kind}${streakNote} · Sector ${level} · Score ${fmtNum(score)} · Peak combo ${runStats.peakCombo || 0}x · ${runStats.bricksBroken || 0} bricks broken`;
  }
  function copyResultText() {
    const text = holidayActive && holidayFinishCard ? winterResultText() : buildResultText();
    const done = () => showToast('Result copied — paste it anywhere', false);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:absolute;left:-9999px;top:0;';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    if (ok) done(); else showToast(text, false);
  }
  const shareResultBtn = document.getElementById('shareResultBtn');
  if (shareResultBtn) shareResultBtn.addEventListener('click', copyResultText);
