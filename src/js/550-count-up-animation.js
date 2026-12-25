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
  // Scoring and gameplay already stopped. Only defer the panel and its count-up
  // while the bell is visible. The callback belongs to this board only.
  function showLevelClear(...args) {
    const boss = holidayActive && !reduceMotion && bricks.find(b => b.isBoss && b.victoryLife > 0);
    if (boss) boss.showResults = () => renderLevelClear(...args);
    else renderLevelClear(...args);
  }
  function renderLevelClear(elapsedSec, baseScore, comboInfo, dodgeBonus, dodgeLabel, lifeBonus, bestInfo, btnLabel, onContinue) {
    overlay.querySelector('h1').textContent = holidayActive
      ? (language === 'pl' ? 'ROZDZIAŁ UKOŃCZONY' : 'CHAPTER COMPLETE') : 'SECTOR CLEARED';
    if (holidayActive) {
      showHolidayStory(level);
      beginChapterClear(comboInfo, lifeBonus);
    }
    specialMeterWrapEl.classList.add('hidden');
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

    function countPoints(el, points) {
      if (holidayActive) chapterCounts.set(el, points);
      else animateCount(el, 0, points, 900);
    }
    const total = baseScore + dodgeBonus + lifeBonus;
    lcBaseEl.textContent = '0';
    countPoints(lcBaseEl, comboInfo.base);
    const accounted = comboInfo.base + comboInfo.bank +
      Object.values(comboInfo.tiers).reduce((sum, tier) => sum + tier.points, 0);
    const otherPoints = Math.max(0, baseScore - accounted);
    document.getElementById('lcOtherRow').classList.toggle('hidden', !otherPoints);
    if (otherPoints) countPoints(document.getElementById('lcOther'), otherPoints);
    document.getElementById('lcBankRow').classList.toggle('hidden', !comboInfo.bank);
    if (comboInfo.bank) countPoints(document.getElementById('lcBank'), comboInfo.bank);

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
        countPoints(valEl, data.points);
      }
    });

    lcDodgeEl.textContent = '0';
    countPoints(lcDodgeEl, dodgeBonus);
    lcLifeEl.textContent = '0';
    countPoints(lcLifeEl, lifeBonus);
    lcTotalEl.textContent = '0';
    // Keep the total in step with its components, which all use the same easing.
    countPoints(lcTotalEl, total);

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
    if (holidayActive) {
      showChapterPostcard();
      pendingContinue = () => {
        closeChapterClear();
        (onContinue || startGame)();
      };
    }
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
    if (pendingContinue) pendingContinue();
  }
  function updateCoopSetup() {
    const pl = language === 'pl';
    function render(el, parts) {
      el.replaceChildren();
      for (const part of parts) {
        if (typeof part === 'string') el.appendChild(document.createTextNode(part));
        else {
          const key = document.createElement('kbd'); key.textContent = tr(keyDisplayName(part.key));
          el.appendChild(key);
        }
      }
    }
    const key = value => ({ key:value });
    render(coopSetupRedSteerEl, [key(keymap.left), ' / ', key(keymap.right), pl ? ' lub ' : ' or ',
      key(keymap.altLeft), ' / ', key(keymap.altRight), pl ? ' — ruch' : ' to steer']);
    render(coopSetupRedFireEl, [key(keymap.fire), pl ? ' — strzał' : ' to fire']);
    render(coopSetupGreenSteerEl, [pl ? 'Mysz lub ' : 'Mouse or ', key(keymap.greenLeft), ' / ',
      key(keymap.greenRight), pl ? ' — ruch' : ' to steer']);
    render(coopSetupGreenFireEl, [key(keymap.greenFire), pl ? ' — strzał' : ' to fire']);
  }
  startBtn.addEventListener('click', () => {
    if (gameMode === 'coop' && !isTouchDevice && !seenCoopSetup) {
      // Reflects the CURRENT keymap (rebinds included), same as the Pause screen's
      // controls summary — not hardcoded to the default Arrow/A-D/Space/J-L/K keys.
      updateCoopSetup();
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
