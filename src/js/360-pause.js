  // ---------- Pause ----------
  let pausedFromState = 'playing';
  let pauseStartedAt = null;
  function stylePauseKeys(element, text, names) {
    const translated = tr(text);
    const candidates = [...new Set(names.map(name => tr(name)).filter(Boolean))].sort((a,b) => b.length-a.length);
    element.replaceChildren();
    let offset = 0;
    while (offset < translated.length) {
      let found = null, index = translated.length;
      for (const name of candidates) {
        let at = translated.indexOf(name, offset);
        while (at >= 0) {
          const before = translated[at-1] || '', after = translated[at+name.length] || '';
          if ((!/[A-Za-z0-9]/.test(before) || !/[A-Za-z0-9]/.test(name[0])) &&
              (!/[A-Za-z0-9]/.test(after) || !/[A-Za-z0-9]/.test(name[name.length-1]))) break;
          at = translated.indexOf(name, at+1);
        }
        if (at >= 0 && at < index) { found = name; index = at; }
      }
      element.appendChild(document.createTextNode(translated.slice(offset,index)));
      if (!found) break;
      const key = document.createElement('kbd'); key.textContent = found;
      element.appendChild(key); offset = index + found.length;
    }
  }
  function updatePauseControls() {
    if (holidayActive) renderWinterPause();
    const restartExplanation = document.getElementById('restartExplanation');
    restartExplanation.textContent = holidayActive
      ? (language === 'pl' ? 'Powtórzyć poziom? Wynik, pierniki i rozbite klocki z tej próby zostaną cofnięte.'
        : 'Restart this level? Score, gingerbread and bricks from this attempt will be rolled back.')
      : tr('Restart this level? Progress in this attempt (score, cores, bricks) will be rolled back.');
    // DESKTOP: pause hint reflects BOTH players' ACTUAL current keybinds (Desktop#1 made Green
    // rebindable too, same as Red always was), not hardcoded defaults — the fixed Q/I swap +
    // 1-4/6-9 select keys are never rebindable, so those stay literal.
    const redLeftDisp = `${keyDisplayName(keymap.left)}/${keyDisplayName(keymap.altLeft)}`;
    const redRightDisp = `${keyDisplayName(keymap.right)}/${keyDisplayName(keymap.altRight)}`;
    const redFireDisp = keyDisplayName(keymap.fire);
    const greenLeftDisp = keyDisplayName(keymap.greenLeft);
    const greenRightDisp = keyDisplayName(keymap.greenRight);
    const greenFireDisp = keyDisplayName(keymap.greenFire);
    pauseControlsEl.textContent = isTouchDevice
      ? tr('Drag the slider to steer, tap FIRE to shoot or launch, tap SWAP to switch weapon')
      : gameMode === 'single'
        ? `Paddle: ${redLeftDisp} / ${redRightDisp} or mouse\n${redFireDisp} or click to fire/launch · Q swap weapon, 1-4 select`
        : `RED: ${redLeftDisp} / ${redRightDisp}, ${redFireDisp} fire, Q swap weapon, 1-4 select\nGREEN: mouse or ${greenLeftDisp}/${greenRightDisp}, ${greenFireDisp}/click fire, I swap weapon, 6-9 select`;
    if (holidayActive && pausedFromState === 'spaceship') {
      pauseControlsEl.textContent = tr(isTouchDevice
        ? 'Drag left or right to catch falling gifts.'
        : 'Move left or right to catch falling gifts.');
    }
    if (isTouchDevice) {
      pauseHintEl.textContent = tr('Tap Resume to continue');
    } else {
      pauseHintEl.replaceChildren();
      const addText = text => pauseHintEl.appendChild(document.createTextNode(text));
      const addKey = name => {
        const key = document.createElement('kbd');
        key.textContent = name;
        pauseHintEl.appendChild(key);
      };
      addText(language === 'pl' ? 'Naciśnij ' : 'Press ');
      addKey('P');
      addText(language === 'pl' ? ' lub ' : ' or ');
      addKey('Esc');
      addText(language === 'pl' ? ', aby wznowić' : ' to resume');
    }
    if (!isTouchDevice && !(holidayActive && pausedFromState === 'spaceship')) {
      const current = pauseControlsEl.textContent;
      stylePauseKeys(pauseControlsEl, current, [
        keyDisplayName(keymap.left), keyDisplayName(keymap.altLeft),
        keyDisplayName(keymap.right), keyDisplayName(keymap.altRight),
        keyDisplayName(keymap.fire), keyDisplayName(keymap.greenLeft),
        keyDisplayName(keymap.greenRight), keyDisplayName(keymap.greenFire),
        'Q', 'I', '1–4', '6–9', '1-4', '6-9'
      ]);
    }
  }
  function pauseGame() {
    // A pause during the resume countdown (blur, P/Esc) cancels it and re-shows the pause screen;
    // pausedFromState is kept because state is still 'paused' then.
    const wasCounting = resumeCountdownTimer !== null;
    cancelResumeCountdown();
    if (state === 'paused' && !wasCounting) return; // already paused — guards against blur + visibilitychange both firing
    if (!wasCounting) {
      pausedFromState = state;
      pauseStartedAt = performance.now();
    }
    shake.time = 0;
    clearTouchControls();
    state = 'paused';
    updateHud();
    // Drop held-key state: a keyup that lands while paused/blurred may never reach us, which
    // would leave the paddle/ship sliding after resume.
    for (const k in keys) keys[k] = false;
    // Restart Level only makes sense mid-breakout; during the asteroid stage it would desync
    // sceneMode from state.
    restartLevelBtn.disabled = pausedFromState !== 'playing';
    updatePauseControls();
    pauseMainViewEl.classList.remove('hidden');
    pauseQuitConfirmEl.classList.add('hidden');
    pauseRestartConfirmEl.classList.add('hidden');
    pauseOverlay.classList.remove('hidden');
  }
  // Short 3-2-1 before play actually resumes, so alt-tabbing back (auto-pause) or clicking Resume
  // doesn't cost a ball. state stays 'paused' during the countdown so the sim is frozen.
  let resumeCountdownTimer = null;
  const RESUME_COUNT_STEP_MS = 600;
  function cancelResumeCountdown() {
    if (resumeCountdownTimer !== null) { clearTimeout(resumeCountdownTimer); resumeCountdownTimer = null; }
    resumeCountdownEl.classList.add('hidden');
  }
  function resumeGame() {
    if (resumeCountdownTimer !== null) return;
    pauseOverlay.classList.add('hidden');
    settingsOverlay.classList.add('hidden');
    brickLegendOverlay.classList.add('hidden');
    capsuleLegendOverlay.classList.add('hidden');
    collectionOverlay.classList.add('hidden');
    helpOverlay.classList.add('hidden');
    let n = 3;
    const tick = () => {
      if (n === 0) {
        const now = performance.now();
        if (pauseStartedAt !== null) {
          // A restart can create a new level clock while the game is paused.
          runStats.startTime += now - Math.max(pauseStartedAt, runStats.startTime);
          levelStats.startTime += now - Math.max(pauseStartedAt, levelStats.startTime);
          pauseStartedAt = null;
        }
        resumeCountdownTimer = null;
        resumeCountdownEl.classList.add('hidden');
        for (const k in keys) keys[k] = false; // drop anything pressed during the countdown
        state = pausedFromState;
        if (document.activeElement === onscreenPauseBtn) onscreenPauseBtn.blur();
        updateHud();
        return;
      }
      const bounds = canvas.getBoundingClientRect();
      Object.assign(resumeCountdownEl.style, {
        left: bounds.left + 'px', top: bounds.top + 'px',
        width: bounds.width + 'px', height: bounds.height + 'px'
      });
      const digit = document.createElement('span');
      digit.textContent = String(n);
      resumeCountdownEl.replaceChildren(digit);
      resumeCountdownEl.classList.remove('hidden');
      n--;
      resumeCountdownTimer = setTimeout(tick, RESUME_COUNT_STEP_MS);
    };
    tick();
  }
  resumeBtn.addEventListener('click', resumeGame);
  if (onscreenPauseBtn) onscreenPauseBtn.addEventListener('click', () => {
    if (state === 'playing' || state === 'spaceship') pauseGame();
  });
  restartLevelBtn.addEventListener('click', () => {
    if (pausedFromState !== 'playing') return;
    pauseMainViewEl.classList.add('hidden');
    pauseRestartConfirmEl.classList.remove('hidden');
  });
  cancelRestartBtn.addEventListener('click', () => {
    pauseRestartConfirmEl.classList.add('hidden');
    pauseMainViewEl.classList.remove('hidden');
  });
  confirmRestartBtn.addEventListener('click', () => {
    if (pausedFromState !== 'playing') return;
    pauseRestartConfirmEl.classList.add('hidden');
    pauseMainViewEl.classList.remove('hidden');
    // Roll back anything earned in this attempt so restarting can't be used to farm cores/score.
    clearTouchControls();
    if (levelStartSnapshot) {
      lives = levelStartSnapshot.lives;
      for (const key of ['red', 'green']) paddles[key].status = { ...levelStartSnapshot.paddleStatus[key] };
      holidayRunClean = levelStartSnapshot.holidayRunClean;
      score = levelStartSnapshot.score;
      cores = levelStartSnapshot.cores;
      specialMeter = levelStartSnapshot.specialMeter;
      weaponAmmo = { ...levelStartSnapshot.weaponAmmo };
      runStats.peakCombo = levelStartSnapshot.peakCombo;
      runStats.bricksBroken = levelStartSnapshot.bricksBroken;
      restoreCoopStats(levelStartSnapshot.coopStats);
    }
    combo = 0; comboTimer = 0;
    buildLevel(level);
    resumeGame();
    updateHud();
  });
  pauseSettingsBtn.addEventListener('click', openSettings);
  pauseHelpBtn.addEventListener('click', () => helpOverlay.classList.remove('hidden'));
  quitToMenuBtn.addEventListener('click', () => {
    pauseMainViewEl.classList.add('hidden');
    pauseQuitConfirmEl.classList.remove('hidden');
  });
  cancelQuitBtn.addEventListener('click', () => {
    pauseQuitConfirmEl.classList.add('hidden');
    pauseMainViewEl.classList.remove('hidden');
  });
  confirmQuitBtn.addEventListener('click', () => {
    pauseOverlay.classList.add('hidden');
    returnToMenu();
  });
  function returnToMenu() {
    for (const b of bricks) {
      if (!b.isBoss) continue;
      b.victoryLife = 0;
      b.showResults = null;
    }
    pauseStartedAt = null;
    clearTouchControls();
    document.getElementById('holidayStory').classList.add('hidden');
    restoreHolidayFinishCard();
    overlay.classList.remove('holidayFinish');
    overlay.querySelectorAll('.holidayFireworks').forEach(canvas => canvas.remove());
    // Restore the player's real difficulty if a Daily Challenge run had it pinned — otherwise
    // the difficulty selector would silently show 'medium' as active after any daily run,
    // even though the player never actually changed their preference.
    if (dailyChallengeSavedDifficulty !== null) {
      difficulty = dailyChallengeSavedDifficulty;
      dailyChallengeSavedDifficulty = null;
      applyDifficultyTheme();
      document.querySelectorAll('.diffBtn').forEach(b => b.classList.toggle('active', b.dataset.diff === difficulty));
    }
    stopAllRocketFlightSfx();
    holidayActive = false;
    document.body.classList.remove('winterUI');
    selectedCampaign = 'classic';
    sceneMode = 'breakout';
    pendingContinue = null;
    state = 'menu';
    updateHud();
    stageTimerEl.classList.add('hidden');
    shopOverlay.classList.add('hidden');
    leaderboardOverlay.classList.add('hidden');
    levelSelectOverlay.classList.add('hidden');
    settingsOverlay.classList.add('hidden');
    brickLegendOverlay.classList.add('hidden');
    capsuleLegendOverlay.classList.add('hidden');
    collectionOverlay.classList.add('hidden');
    overlay.querySelector('h1').textContent = 'GALAXY BREAKERS';
    introBlockEl.classList.remove('hidden');
    overlayMessageEl.classList.add('hidden');
    document.getElementById('holidayRunSummary').classList.add('hidden');
    levelClearPanelEl.classList.add('hidden');
    runSummaryEl.classList.add('hidden');
    scoreEntryEl.classList.add('hidden');
    menuConfigPanelEl.classList.remove('hidden');
    mainMenuBtn.classList.add('hidden');
    overlay.classList.remove('hidden');
    refreshLevelSelectButton();
    renderMenuStats();
    updateMenuStartCta();
  }

