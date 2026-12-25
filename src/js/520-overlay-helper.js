  // ---------- Overlay helper ----------
  let pendingContinue = null;
  function showOverlay(title, text, btnLabel, onContinue, showSelectors) {
    document.getElementById('holidayStory').classList.add('hidden');
    document.getElementById('holidayRunSummary').classList.add('hidden');
    restoreHolidayFinishCard();
    overlay.classList.remove('holidayFinish');
    overlay.querySelectorAll('.holidayFireworks').forEach(canvas => canvas.remove());
    overlay.querySelector('h1').textContent = title;
    introBlockEl.classList.add('hidden');
    overlayMessageEl.textContent = text;
    overlayMessageEl.classList.remove('hidden');
    levelClearPanelEl.classList.add('hidden');
    runSummaryEl.classList.add('hidden');
    startBtn.textContent = btnLabel;
    translateTree(overlay.querySelector('h1'));
    translateTree(overlayMessageEl);
    translateTree(startBtn);
    scoreEntryEl.classList.add('hidden');
    menuConfigPanelEl.classList.toggle('hidden', !showSelectors);
    mainMenuBtn.classList.add('hidden'); // only the game-over screen turns this back on
    overlay.classList.remove('hidden');
    pendingContinue = onContinue || startGame;
  }
  function showGameOver(title, text) {
    stopAllRocketFlightSfx();
    sfx.gameOver();
    announceSR(`${tr(title)}. ${tr(text)}`);
    // No mode/difficulty selectors here — this screen is already crowded with the run
    // summary and (often) a high-score entry form, and changing those mid-flow belongs on
    // the actual main menu, not bolted onto the death screen. "New Game" (not "Try Again")
    // because that's literally what it does — starts a fresh run at Sector 1, not a retry
    // of the level you just died on.
    const retryDaily = dailyChallengeActive, retryHoliday = holidayActive;
    showOverlay(title, text, 'New Game', () => startGame(1, retryDaily, retryHoliday), false);
    mainMenuBtn.classList.remove('hidden');
    rsTimeEl.textContent = formatTime((performance.now() - runStats.startTime) / 1000);
    rsLevelsEl.textContent = String(runStats.levelsCleared);
    rsComboEl.textContent = `${runStats.peakCombo}x`;
    rsBricksEl.textContent = String(runStats.bricksBroken);
    document.getElementById('rsCoopStats').classList.toggle('hidden', gameMode === 'single');
    for (const [player, id] of [['red', 'rsCoopRed'], ['green', 'rsCoopGreen']]) {
      const stats = coopStats[player];
      document.getElementById(id).textContent = `${stats.returns} / ${stats.assists}`;
    }
    runSummaryEl.classList.remove('hidden');
    if (dailyChallengeActive) {
      // The Daily Challenge leaderboard is small and resets every day, so every run's score
      // is worth recording — no top-10 gate like the main leaderboard.
      scoreEntryTextEl.textContent = `Daily Challenge complete! Enter your name for today's leaderboard:`;
      scoreEntryEl.classList.remove('hidden');
      initialsInput.value = '';
      setTimeout(() => initialsInput.focus(), 50);
    } else if (!holidayActive && qualifiesForLeaderboard(score)) {
      const rank = projectedRank(score);
      scoreEntryTextEl.textContent = `New high score — #${rank} on the leaderboard! Enter your name:`;
      scoreEntryEl.classList.remove('hidden');
      initialsInput.value = '';
      setTimeout(() => initialsInput.focus(), 50);
    }
    renderMenuStats();
    if (retryHoliday) showHolidayFinishCard('winterLoss');
  }

