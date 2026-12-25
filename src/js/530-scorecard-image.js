  // ---------- Desktop#9: shareable scorecard image ----------
  // Renders the just-finished run's stats onto an offscreen canvas (completely separate from
  // the game's own #game canvas — this needs its own layout, fonts, and aspect ratio, not a
  // snapshot of gameplay) and triggers a PNG download via a throwaway <a download> link. Reads
  // the same runStats/score/difficulty/gameMode the on-screen run-summary panel already shows,
  // so the image always matches whatever's currently displayed.
  function buildScorecardCanvas() {
    const cw = 800, ch = 450;
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const cx = c.getContext('2d');
    const theme = DIFFICULTY_THEME[difficulty] || DIFFICULTY_THEME.medium;
    const accent = hexToRgb(theme.accent), accent2 = hexToRgb(theme.accent2);

    // Background — a dark vertical gradient tinted toward the run's difficulty color, matching
    // the same per-difficulty theming used live in the game rather than a flat generic panel.
    const bg = cx.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, '#150f26');
    bg.addColorStop(1, `rgba(${accent2.r},${accent2.g},${accent2.b},0.35)`);
    cx.fillStyle = bg;
    cx.fillRect(0, 0, cw, ch);
    cx.strokeStyle = `rgba(${accent.r},${accent.g},${accent.b},0.6)`;
    cx.lineWidth = 3;
    cx.strokeRect(1.5, 1.5, cw - 3, ch - 3);

    cx.textAlign = 'center';
    cx.fillStyle = '#e8e0ff';
    cx.font = '700 22px Segoe UI, Arial';
    cx.fillText('GALAXY BREAKERS', cw / 2, 52);

    cx.fillStyle = `rgb(${accent.r},${accent.g},${accent.b})`;
    cx.font = '800 84px Segoe UI, Arial';
    cx.fillText(String(score), cw / 2, 160);
    cx.fillStyle = '#a89cd8';
    cx.font = '600 15px Segoe UI, Arial';
    cx.fillText('SCORE', cw / 2, 188);

    const modeLabel = gameMode === 'single' ? 'Single' : 'Co-op';
    const diffLabel = (DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.medium).label;
    cx.fillStyle = '#cfc7ea';
    cx.font = '600 16px Segoe UI, Arial';
    cx.fillText(`${modeLabel} · ${diffLabel} · Sector ${level}`, cw / 2, 222);

    // Stat cards row — same four numbers as the on-screen run-summary panel.
    const stats = [
      { label: 'TIME PLAYED', value: formatTime((performance.now() - runStats.startTime) / 1000) },
      { label: 'LEVELS CLEARED', value: String(runStats.levelsCleared) },
      { label: 'PEAK COMBO', value: `${runStats.peakCombo}x` },
      { label: 'BRICKS BROKEN', value: String(runStats.bricksBroken) }
    ];
    const cardW = 170, cardGap = 18, totalW = stats.length * cardW + (stats.length - 1) * cardGap;
    const startX = (cw - totalW) / 2, cardY = 270, cardH = 100;
    for (let i = 0; i < stats.length; i++) {
      const x = startX + i * (cardW + cardGap);
      cx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(cx, x, cardY, cardW, cardH, 10);
      cx.fill();
      cx.strokeStyle = 'rgba(139,110,255,0.35)';
      cx.lineWidth = 1;
      roundRect(cx, x, cardY, cardW, cardH, 10);
      cx.stroke();
      cx.fillStyle = '#fff';
      cx.font = '700 26px Segoe UI, Arial';
      cx.fillText(stats[i].value, x + cardW / 2, cardY + 46);
      cx.fillStyle = '#9a90c0';
      cx.font = '600 11px Segoe UI, Arial';
      cx.fillText(stats[i].label, x + cardW / 2, cardY + 72);
    }

    cx.fillStyle = '#756a94';
    cx.font = '13px Segoe UI, Arial';
    cx.fillText('Co-op galaxy Arkanoid — break bricks, dodge asteroids, upgrade your fleet.', cw / 2, ch - 22);
    return c;
  }
  function shareScorecard() {
    const c = holidayActive && holidayFinishCard ? winterSouvenir() : buildScorecardCanvas();
    const dataUrl = c.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `galaxy-breakers-score-${score}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  if (shareScorecardBtn) shareScorecardBtn.addEventListener('click', shareScorecard);

