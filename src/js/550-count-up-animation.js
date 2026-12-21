  // ---------- Animated count-up (level-clear score breakdown) ----------
  function animateCount(el, from, to, duration, formatter) {
    const startTime = performance.now();
    const fmt = formatter || (v => fmtNum(v));
    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic — fast start, gentle settle
      el.textContent = fmt(from + (to - from) * eased);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // A dedicated level-clear screen: animated score breakdown (bricks, per-tier combo bonus,
  // hazard-dodge bonus, no-life-lost bonus), a summing progress bar, and this level's best
  // time/score so there's something to beat.
  function showLevelClear(elapsedSec, baseScore, comboInfo, dodgeBonus, dodgeLabel, lifeBonus, bestInfo, btnLabel, onContinue) {
    overlay.querySelector('h1').textContent = 'SECTOR CLEARED';
    introBlockEl.classList.add('hidden');
    overlayMessageEl.classList.add('hidden');
    scoreEntryEl.classList.add('hidden');
    menuConfigPanelEl.classList.add('hidden');
    runSummaryEl.classList.add('hidden');
    mainMenuBtn.classList.add('hidden');
    levelClearPanelEl.classList.remove('hidden');
    startBtn.textContent = btnLabel;

    lcTimeValEl.textContent = formatTime(elapsedSec);
    lcTimeBestEl.textContent = bestInfo.isNewBestTime
      ? 'NEW BEST!'
      : (bestInfo.bestTime != null ? `best ${formatTime(bestInfo.bestTime)}` : '');
    lcDodgeLabelEl.textContent = dodgeLabel ? `Hazard Dodge Bonus (${dodgeLabel})` : 'Hazard Dodge Bonus';
    lcBestBadgeEl.classList.toggle('hidden', !(bestInfo.isNewBestScore || bestInfo.isNewBestTime));

    const total = baseScore + dodgeBonus + lifeBonus;
    lcBaseEl.textContent = '0';
    animateCount(lcBaseEl, 0, comboInfo.base, 900);

    // Combo tiers: 3x and 4x are exact hit counts; 5 is "5x or higher" since combo can climb
    // past that (the per-kill score multiplier itself caps at combo 10, i.e. 2.5x — see
    // `1 + Math.min(combo, 10) * 0.15` — not 10x; the 10 there is the combo-count cap the
    // multiplier is derived from, not the multiplier's own value). Rows only show for tiers
    // actually hit this level.
    [3, 4, 5].forEach(t => {
      const data = comboInfo.tiers[t];
      const rowEl = document.getElementById(`lcCombo${t}Row`);
      rowEl.classList.toggle('hidden', data.count === 0);
      if (data.count > 0) {
        const avgMult = data.points / (data.count * COMBO_BASE_POINTS);
        document.getElementById(`lcCombo${t}Formula`).textContent =
          `${data.count} × ${avgMult.toFixed(2)}× × ${COMBO_BASE_POINTS}`;
        const valEl = document.getElementById(`lcCombo${t}`);
        valEl.textContent = '0';
        animateCount(valEl, 0, data.points, 900);
      }
    });

    lcDodgeEl.textContent = '0';
    animateCount(lcDodgeEl, 0, dodgeBonus, 900);
    lcLifeEl.textContent = '0';
    animateCount(lcLifeEl, 0, lifeBonus, 900);
    lcTotalEl.textContent = '0';
    animateCount(lcTotalEl, 0, total, 1200);

    lcBarBaseEl.style.width = '0%';
    lcBarDodgeEl.style.width = '0%';
    lcBarLifeEl.style.width = '0%';
    requestAnimationFrame(() => {
      const basePct = total > 0 ? (baseScore / total) * 100 : 100;
      const dodgePct = total > 0 ? (dodgeBonus / total) * 100 : 0;
      const lifePct = total > 0 ? (lifeBonus / total) * 100 : 0;
      lcBarBaseEl.style.width = basePct + '%';
      lcBarDodgeEl.style.width = dodgePct + '%';
      lcBarLifeEl.style.width = lifePct + '%';
    });

    overlay.classList.remove('hidden');
    pendingContinue = onContinue || startGame;
  }
  // Onboarding #4: a brief one-time "who plays what" confirmation the first time a player
  // launches Co-op, instead of relying entirely on the always-visible-but-easy-to-ignore
  // RED/GREEN legend text in the HUD. Single mode and touch devices (already forced into
  // Single) never need it — there's only one set of controls to explain there.
  function proceedFromMenu() {
    overlay.classList.add('hidden');
    if (!firstRunHintEl.classList.contains('hidden')) {
      firstRunHintEl.classList.add('hidden');
      seenIntro = true;
      saveSettings();
    }
    maybeShowRotateHint();
    if (pendingContinue) pendingContinue();
  }
  // Mobile fullscreen/landscape nudge: shown at most once ever (persisted like seenCoopSetup
  // above), only for touch devices, and only if the player is actually in portrait right now —
  // someone who already rotated (or is on a tablet that opened landscape) has nothing to act on,
  // so nagging them would just be noise. Tapping it reuses the real fullscreen button's own
  // click handler, which already best-effort locks the orientation once fullscreen succeeds.
  function maybeShowRotateHint() {
    if (!isTouchDevice || seenRotateHint) return;
    if (window.matchMedia && window.matchMedia('(orientation: landscape)').matches) return;
    seenRotateHint = true;
    saveSettings();
    rotateHintBannerEl.classList.remove('hidden');
    requestAnimationFrame(() => rotateHintBannerEl.classList.add('show'));
    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      rotateHintBannerEl.classList.remove('show');
      setTimeout(() => rotateHintBannerEl.classList.add('hidden'), 300);
    };
    rotateHintBannerEl.addEventListener('click', () => { dismiss(); fullscreenBtn.click(); }, { once: true });
    setTimeout(dismiss, 6000);
  }
  startBtn.addEventListener('click', () => {
    if (gameMode === 'coop' && !isTouchDevice && !seenCoopSetup) {
      // Reflects the CURRENT keymap (rebinds included), same as the Pause screen's
      // controls summary — not hardcoded to the default Arrow/A-D/Space/J-L/K keys.
      coopSetupRedSteerEl.textContent = `${keyDisplayName(keymap.left)}/${keyDisplayName(keymap.right)} or ${keyDisplayName(keymap.altLeft)}/${keyDisplayName(keymap.altRight)} to steer`;
      coopSetupRedFireEl.textContent = `${keyDisplayName(keymap.fire)} to fire`;
      coopSetupGreenSteerEl.textContent = `Mouse, or ${keyDisplayName(keymap.greenLeft)}/${keyDisplayName(keymap.greenRight)} to steer`;
      coopSetupGreenFireEl.textContent = `${keyDisplayName(keymap.greenFire)} to fire`;
      menuHeroEl.classList.add('hidden');
      menuConfigPanelEl.classList.add('hidden');
      menuButtonsEl.classList.add('hidden');
      coopSetupPromptEl.classList.remove('hidden');
      return;
    }
    proceedFromMenu();
  });
  coopSetupContinueBtn.addEventListener('click', () => {
    seenCoopSetup = true;
    saveSettings();
    coopSetupPromptEl.classList.add('hidden');
    menuHeroEl.classList.remove('hidden');
    menuConfigPanelEl.classList.remove('hidden');
    menuButtonsEl.classList.remove('hidden');
    proceedFromMenu();
  });

