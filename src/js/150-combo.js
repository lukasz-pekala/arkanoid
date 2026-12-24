  // ---------- Combo ----------
  const COMBO_WINDOW = 1.4;
  let combo = 0, comboTimer = 0;
  let comboPopupTimer = 0;
  const COMBO_BASE_POINTS = 20; // flat points per brick before any combo multiplier
  // GFX: three-stop color ramp backing the combo popup's color (gold -> orange -> red),
  // interpolated smoothly rather than snapping at fixed thresholds.
  function comboRampColor(combo) {
    const gold = { r: 255, g: 232, b: 168 }, orange = { r: 255, g: 156, b: 92 }, red = { r: 255, g: 92, b: 108 };
    const p = Math.max(0, Math.min(1, (combo - 3) / 17)); // 0 at combo 3, 1 at combo 20
    const mix = (a, b, t) => Math.round(a + (b - a) * t);
    if (p <= 0.5) {
      const t = p / 0.5;
      return { r: mix(gold.r, orange.r, t), g: mix(gold.g, orange.g, t), b: mix(gold.b, orange.b, t) };
    }
    const t = (p - 0.5) / 0.5;
    return { r: mix(orange.r, red.r, t), g: mix(orange.g, red.g, t), b: mix(orange.b, red.b, t) };
  }
  function registerBrickKill() {
    combo += 1;
    comboTimer = COMBO_WINDOW;
    if (combo >= 3) {
      // FUN: escalating combo-tier titles — the popup earns a bit of a callout at each
      // tier instead of always reading as a flat "Nx COMBO", giving a bigger streak a
      // stronger sense of "this is getting good" beyond just the growing scale/color ramp.
      const tierTitle = combo >= 20 ? tr(' — ON FIRE!') : combo >= 15 ? tr(' — AWESOME!') : combo >= 10 ? tr(' — GREAT!') : combo >= 5 ? tr(' — NICE!') : '';
      comboPopupEl.textContent = `${combo}x COMBO${tierTitle}`;
      // Bigger word for a bigger combo — makes sustaining a streak feel more exciting instead
      // of every "Nx COMBO" popup reading identically regardless of how big N actually is.
      // Growth stops at combo 20 (the "on fire" achievement threshold) so it stays readable
      // and on-screen rather than growing without bound on a long streak.
      const comboScale = 1 + Math.min(combo - 3, 17) * 0.045;
      comboPopupEl.style.transform = `translate(-50%, -50%) scale(${comboScale.toFixed(3)})`;
      comboPopupEl.style.opacity = '1';
      // GFX: combo popup color ramp — gold at the low end, shifting through orange and into
      // hot red as the streak climbs, so the popup's own color communicates "how big" at a
      // glance instead of relying on the number/scale alone. Ramps across the same 3→20
      // window the scale growth already uses, landing on red right at the "on fire" threshold.
      const { r: cr, g: cg, b: cb } = comboRampColor(combo);
      comboPopupEl.style.color = `rgb(${cr},${cg},${cb})`;
      comboPopupEl.style.textShadow = `0 0 16px rgba(${cr},${cg},${cb},0.9)`;
      comboPopupTimer = 0.7;
      playComboMilestoneFeedback(combo, cr, cg, cb);
      // PLAY: combo-window countdown bar — shown alongside the popup, sharing its color ramp,
      // reset to full width immediately since a fresh kill just reset comboTimer to COMBO_WINDOW.
      comboTimerBarEl.style.background = `rgb(${cr},${cg},${cb})`;
      comboTimerBarEl.style.width = '100%';
      comboTimerBarWrapEl.style.opacity = '1';
    }
    runStats.peakCombo = Math.max(runStats.peakCombo, combo);
    maybeUpdateBestCombo(combo);
    if (combo === 10) unlockAchievement('combo10', '10x Combo!');
    else if (combo === 20) unlockAchievement('combo20', '20x Combo — on fire!', true);
    // FUN: multiball chaos score multiplier — while more than one ball is actually in
    // flight, every kill scores a little extra on top of the combo multiplier, capped at 5
    // extra balls' worth so it can't run away. Multiplier is exactly 1 (a complete no-op)
    // whenever only the main ball is in play, so ordinary single-ball scoring is untouched.
    const chaosBallCount = 1 + extraBalls.length;
    const chaosMult = chaosBallCount > 1 ? 1 + Math.min(chaosBallCount - 1, 5) * 0.1 : 1;
    const points = Math.round(COMBO_BASE_POINTS * (1 + Math.min(combo, 10) * 0.15) * chaosMult);
    // Feed the sector-clear score breakdown: bricks broken at 3x/4x/5x-or-higher combo
    // get their own line; anything below that (combo 1-2) counts as plain "Bricks Broken".
    if (combo >= 3) {
      const tier = levelStats.comboTiers[Math.min(combo, 5)];
      tier.count += 1;
      tier.points += points;
    } else {
      levelStats.basePoints += points;
    }
    // Special-move meter: every kill fills it a little, combo kills fill it faster — a
    // building reward for sustaining a combo rather than just points, spendable on a
    // screen-clearing burst once full (see the fire-key handler).
    if (specialMeter < SPECIAL_METER_MAX) {
      specialMeter = Math.min(SPECIAL_METER_MAX, specialMeter + 2 + Math.min(combo, 10) * 0.6);
      updateHud();
    }
    return points;
  }

