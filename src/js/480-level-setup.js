  // ---------- Level setup ----------
  let levelTime = 0; // seconds elapsed in the current level, drives mover-brick motion
  let levelStartSnapshot = null; // score/cores/ammo/meter at level start, restored by Restart Level
  function freshLevelStats(startScore) {
    return {
      impedimentsSpawned: 0, impedimentsCaught: 0, startScore: startScore || 0, startTime: 0,
      basePoints: 0, bankPoints: 0, comboTiers: { 3: { count: 0, points: 0 }, 4: { count: 0, points: 0 }, 5: { count: 0, points: 0 } },
      lifeLostThisLevel: false
    };
  }
  let levelStats = freshLevelStats(0);
  // Whole-run stats (reset once per startGame(), not per level) — power the end-of-run summary.
  let runStats = { startTime: 0, bricksBroken: 0, peakCombo: 0, levelsCleared: 0 };

  // FUN: boss brick nicknames — flavor names for the recurring every-5th-level boss brick,
  // giving it a bit of personality beyond just "the elevated-HP Metal brick."
  const BOSS_NICKNAMES = [
    'Rustbucket', 'The Anvil', 'Iron Duke', 'Old Ironsides', 'The Crusher',
    'Warlord', 'The Bulwark', 'Ironclad', 'The Juggernaut', 'Steel Baron'
  ];
  function buildLevel(n) {
    grinchDarts.length = 0;
    clearSnowRain();
    bankEffects.length = 0;
    hullRipples.length = 0;
    resetSalvageBeacon();
    sceneMode = 'breakout';
    bricks = [];
    levelTime = 0;
    levelStats = freshLevelStats(score);
    levelStats.startTime = performance.now();
    levelStartSnapshot = {
      score, cores, lives, specialMeter, weaponAmmo: { ...weaponAmmo },
      paddleStatus: { red: { ...paddles.red.status }, green: { ...paddles.green.status } },
      holidayRunClean, peakCombo: runStats.peakCombo, bricksBroken: runStats.bricksBroken,
      coopStats: snapshotCoopStats()
    };
    const rng = levelRng(n);
    const rules = currentCampaignRules(n);
    const rows = rules.rows;
    const iceFraction = rules.ice;
    const isBossLevel = rules.boss;
    sectorCard = { level: n, life: 3, maxLife: 3, boss: isBossLevel };
    const grid = rules.grid === 'holiday' ? holidayGrid(rows, BRICK_COLS, n) : rules.grid === 'boss' ? bossBrickGrid() : brickGrid(rows, BRICK_COLS, n);
    // grid2d mirrors `bricks` by row/col (rather than pixel x/y) purely so repairBrickLayout
    // below can walk grid adjacency — it's discarded once repair finishes.
    const grid2d = Array.from({ length: rows }, () => new Array(BRICK_COLS).fill(null));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        if (!grid[r][c]) continue;
        const baseHp = 1 + Math.floor(r / 2) + (n > 3 ? Math.floor(rng() * 2) : 0);
        const type = pickBrickType(rng, n);
        let hp = baseHp;
        if (type === 'metal') hp = baseHp + 3;
        if (type === 'gold') hp = 1;
        if (type === 'wall') hp = Infinity;
        const isFrozen = type === 'normal' && rng() < iceFraction;
        const brick = {
          x: BRICK_LEFT + c * (BRICK_W + BRICK_GAP),
          y: BRICK_TOP + r * (BRICK_H + BRICK_GAP),
          w: BRICK_W, h: BRICK_H,
          hp, maxHp: hp,
          alive: true,
          type,
          baseHp, // the row-based hp a 'normal' brick here would have — kept around (unused by
                  // gameplay) so repairBrickLayout can recover/assign a tier-consistent hp for
                  // this cell even if its type gets overridden away from 'normal' above
          frozen: isFrozen,
          wasFrozen: isFrozen, // stays true even after the ice cracks off — keeps a themed edge (better odds of a freeze-hazard drop) for the rest of the brick's life
          hitCooldown: 0, // brief post-hit grace period so a single continuous overlap
                          // (e.g. a phase ball crossing the brick over several frames)
                          // can't register as several hits in one pass
          moveOrigin: 0, moveRange: 0, moveSpeed: 0, movePhase: 0,
          crackSeed: Math.floor(rng() * 10), // fixed at creation so a Mover brick's crack
                                             // pattern doesn't wobble every frame (it used
                                             // to be derived from the brick's live x, which
                                             // changes continuously while it's moving)
          // Level-start drop-in: staggered by row then column so the grid visibly builds
          // itself top-to-bottom rather than popping in all at once.
          spawnDelay: r * 0.05 + c * 0.015,
          spawnProgress: 0,
          isBoss: false, bossAttackTimer: 0,
          glintFlash: 0
        };
        bricks.push(brick);
        grid2d[r][c] = brick;
      }
    }
    // Placement repair (never touches rng — see repairBrickLayout above): de-sandwich bricks
    // boxed in by Wall on both sides, and grow any under-connected Conductor's same-tier
    // cluster so its chain zap is guaranteed to actually fire. Runs before the boss-anchor
    // override just below so a repaired cell there still loses to the fixed boss position.
    repairBrickLayout(grid2d, rows, BRICK_COLS);
    for (const b of bricks) {
      if (b._repaired) {
        b.hp = b.maxHp = b.baseHp;
        b.wasFrozen = false; // frozen was already cleared by the repair pass itself
        delete b._repaired;
      }
      delete b._zapTier; // internal-to-repair bookkeeping only, never read afterward
    }
    if (isBossLevel) {
      // Anchor the boss on the brick at the exact horizontal center of the full middle row
      // of the pictorial layout (row 3, col 4/5 — both always present in BOSS_PATTERN_ROWS).
      const anchor = bricks.find(b => b.y === BRICK_TOP + 3 * (BRICK_H + BRICK_GAP) && b.x === BRICK_LEFT + 4 * (BRICK_W + BRICK_GAP));
      if (anchor) {
        anchor.type = 'metal'; // reuses metal's tankiness, splash-immunity and rendering wholesale
        anchor.frozen = false;
        anchor.wasFrozen = false;
        anchor.hp = anchor.maxHp = rules.bossHp;
        anchor.isBoss = true;
        if (holidayActive) {
          // Reuse the damage and victory checks, with the target above column nine.
          anchor.x = BRICK_LEFT + 8 * (BRICK_W + BRICK_GAP);
          anchor.h = 56;
          anchor.y = BRICK_TOP + BRICK_H + BRICK_GAP - anchor.h;
          anchor.recovery = 0;
        }
        anchor.bossAttackTimer = rules.firstHazard;
        anchor.hazardMin = rules.hazardMin;
        anchor.hazardSpread = rules.hazardSpread;
        // FUN: boss brick nickname — picked off the level's own seeded rng, so replaying the
        // same level seed always surfaces the same name rather than a fresh random one.
        anchor.bossNickname = holidayActive ? 'Grinch' : BOSS_NICKNAMES[Math.floor(rng() * BOSS_NICKNAMES.length)];
        sectorCard.bossNickname = anchor.bossNickname;
      }
    }
    // Ensure the frozen yard offers two gift fountains before the boss.
    if (rules.minGold) {
      let goldCount = bricks.filter(b => b.type === 'gold').length;
      for (const b of bricks) {
        if (goldCount >= rules.minGold) break;
        if (b.type !== 'normal' || b.frozen) continue;
        b.type = 'gold';
        b.hp = b.maxHp = 1;
        goldCount++;
      }
    }
    // A couple of bricks drift back and forth once levels get busy enough to notice them
    if (n >= 5) {
      const candidates = bricks.filter(b => b.type === 'normal' && !b.frozen);
      const moverCount = Math.min(2, candidates.length);
      for (let i = 0; i < moverCount; i++) {
        const idx = Math.floor(rng() * candidates.length);
        const b = candidates.splice(idx, 1)[0];
        if (!b) continue;
        b.type = 'mover';
        b.moveOrigin = b.x;
        b.moveRange = 26;
        b.moveSpeed = 1.1 + rng() * 0.6;
        b.movePhase = rng() * Math.PI * 2;
      }
    }
    if (rules.snowContents) assignSnowContents(bricks);
    ball.speed = (BALL_SPEED_BASE + (n - 1) * BALL_SPEED_INCREMENT) * DIFFICULTY_PRESETS[difficulty].ballSpeedMult * mutatorMult('ball');
    capsules = [];
    // A rocket can still be mid-flight (engine-whoosh loop and all) when a level clears and
    // the next one builds — stop every in-flight loop here too, or it just keeps hissing into
    // the next level with nothing left holding a reference to end it.
    stopAllRocketFlightSfx();
    projectiles = [];
    extraBalls = [];
    ballStatus = { big: 0, small: 0, slow: 0, fast: 0, phase: 0, explosiveCharges: 0 };
    barrierTimeLeft = 0;
    resetBall();
    queueMechanicPreview();
  }

  function resetBall() {
    ball.lastCoopPaddle = null;
    ball.bankArmed = false;
    ball.bankSide = 0;
    ball.launched = false;
    ball.held = null;
    ball.holdTimer = 0;
    ball.x = centerBallX();
    ball.y = PADDLE_Y - BALL_R - 2;
    ball.vx = 0; ball.vy = 0;
    lastPaddleHitKey = null;
  }

  function startGame(startLevel, isDaily, holiday = false) {
    resetMechanicPreviews();
    holidayGiftsCaught = 0;
    holidayActive = holiday;
    document.body.classList.toggle('winterUI', holiday);
    if (holiday) preloadWinterSounds();
    holidayRunClean = true;
    if (holiday) winterStartingAwards = new Set(Object.keys(loadAchievements()).filter(k => loadAchievements()[k]));
    level = startLevel || 1; score = 0; cores = 0;
    dailyChallengeActive = !!isDaily;
    setDailyRunDate(dailyChallengeActive ? new Date() : null);
    activeMutator = dailyChallengeActive ? pickMutator(dailyRunSeed) : null;
    lives = mutatorLives();
    if (dailyChallengeActive) {
      // Pin to a fixed difficulty for a fair, identical-for-everyone Daily Challenge —
      // see the fairness note above dailyChallengeSavedDifficulty's declaration.
      if (dailyChallengeSavedDifficulty === null) dailyChallengeSavedDifficulty = difficulty;
      difficulty = DAILY_CHALLENGE_DIFFICULTY;
      applyDifficultyTheme();
    } else if (dailyChallengeSavedDifficulty !== null) {
      difficulty = dailyChallengeSavedDifficulty;
      dailyChallengeSavedDifficulty = null;
      applyDifficultyTheme();
    }
    upgrades = { paddleWidth: 0, cannonDamage: 0, dropRate: 0, shipSpeed: 0 };
    extraLivesBought = 0;
    lastScoreMilestone = 0;
    lowLifeVignetteTime = 0;
    bigKillPulseTime = 0;
    chromaticAberrationTime = 0;
    meterChainFlashTime = 0;
    paddleAssistCalloutCount = 0;
    lowLifePulseTimer = 0;
    clearSnowRain();
    specialMeter = 0;
    weaponsOwned = { cannon: true, doublecannon: false, rocket: false, field: false };
    weaponTiers = { cannon: 1, doublecannon: 0, rocket: 0, field: 0 };
    weaponAmmo = { gun: STARTING_GUN_AMMO, rocket: 0 };
    runStats = { startTime: performance.now(), bricksBroken: 0, peakCombo: 0, levelsCleared: 0 };
    restoreCoopStats();
    ACTIVE_KEYS = gameMode === 'single' ? ['red'] : ['red', 'green'];
    recomputeUpgradeEffects();

    paddles.red.equippedWeapon = 'cannon';
    paddles.green.equippedWeapon = 'cannon';
    paddles.red.fireCooldown = 0;
    paddles.green.fireCooldown = 0;
    paddles.red.recoilTimer = 0;
    paddles.green.recoilTimer = 0;
    paddles.red.status = freshStatus();
    paddles.green.status = freshStatus();

    if (gameMode === 'single') {
      paddles.red.color = '#bcd8ff';
      paddles.red.glow = 'rgba(188,216,255,0.85)';
      paddles.red.width = PADDLE_W * SOLO_WIDTH_MULT;
      paddles.red.x = W / 2 - paddles.red.width / 2;
    } else {
      paddles.red.color = '#ff5c6c';
      paddles.red.glow = 'rgba(255,92,108,0.8)';
      paddles.red.width = PADDLE_W;
      paddles.red.x = W * 0.32 - PADDLE_W / 2;
      paddles.green.width = PADDLE_W;
      paddles.green.x = W * 0.68 - PADDLE_W / 2;
    }

    buildLevel(level);
    const startAnnouncement = holidayActive
      ? `${language === 'pl' ? 'Poziom' : 'Level'} ${level}: ${holidayName(level)}`
      : `${language === 'pl' ? 'Sektor' : 'Sector'} ${level}`;
    const dailyAnnouncement = dailyChallengeActive
      ? '. ' + tr(`Today's mutator: ${activeMutator.label} — ${activeMutator.desc}`) : '';
    announceSR(startAnnouncement + dailyAnnouncement);
    if (activeMutator) showToast(`Today's mutator: ${activeMutator.label} — ${activeMutator.desc}`, false);
    state = 'playing';
    overlay.classList.add('hidden');
    shopOverlay.classList.add('hidden');
    leaderboardOverlay.classList.add('hidden');
    stageTimerEl.classList.add('hidden');
    combo = 0; comboTimer = 0; comboPopupTimer = 0;
    comboPopupEl.style.opacity = '0';
    comboPopupEl.style.transform = 'translate(-50%, -50%) scale(1)';
    comboTimerBarWrapEl.style.opacity = '0';
    shake.time = 0;

    if (isTouchDevice) fireGreenBtn.style.display = gameMode === 'single' ? 'none' : '';

    updateHud();
  }

  function updateHud() {
    document.body.classList.toggle('playStatusLayout', state === 'playing' || state === 'spaceship' || state === 'paused');
    updateCampaignProgress();
    document.body.classList.toggle('holidayFlight',
      holidayActive && (state === 'spaceship' || (state === 'paused' && pausedFromState === 'spaceship')));
    // Keep the playfield's normal layout reserved while paused and counting down.
    document.getElementById('wrap').classList.toggle('pausedPlayfield',
      state === 'paused' && pausedFromState === 'playing');
    lvlEl.textContent = level;
    scoreEl.textContent = fmtNum(score);
    coresEl.textContent = cores;
    document.getElementById('currencyLabel').textContent = tr(holidayActive ? 'Gingerbread:' : 'Cores:');
    document.getElementById('currencyLabel').classList.toggle('gingerbreadCurrency', holidayActive);
    document.getElementById('shopCurrencyLabel').textContent = tr(holidayActive ? 'Gingerbread available:' : 'Cores available:');
    heartsRowEl.textContent = '♥'.repeat(Math.max(0, lives));
    livesRowEl.setAttribute('aria-label', `${tr('Lives:')} ${Math.max(0, lives)}`);
    bombIndicatorEl.classList.toggle('hidden', ballStatus.explosiveCharges <= 0);
    bombCountEl.textContent = ballStatus.explosiveCharges;
    modeDiffBadgeEl.textContent = `${DIFFICULTY_PRESETS[difficulty].label} · ${gameMode === 'single' ? 'Single' : 'Co-op'}${activeMutator ? ' · ' + activeMutator.label : ''}`;
    // Keep the mobile weapon-swap button's icon in sync with whatever Red currently has
    // equipped, and dim it when there's nothing else owned yet to switch to — same
    // "nothing to cycle to" state the keyboard's Q key already denies with a sound cue.
    if (isTouchDevice) {
      weaponSwapIconEl.textContent = WEAPON_DEFS[paddles.red.equippedWeapon].icon;
      const ownedCount = WEAPON_ORDER.filter(w => weaponsOwned[w]).length;
      weaponSwapBtn.classList.toggle('onlyOne', ownedCount <= 1);
    }
    // UX: weapon HUD strip — every owned weapon's icon + remaining ammo, always on screen
    // during play (not just on touch, and not gated behind opening the shop). Mirrors the
    // special-meter's own state-gated hide/show just below rather than a separate visibility
    // rule, since both only make sense while actually playing a level.
    weaponStripEl.classList.toggle('hidden', state !== 'playing');
    if (state === 'playing') {
      weaponStripEl.innerHTML = '';
      for (const type of WEAPON_ORDER) {
        if (!weaponsOwned[type]) continue;
        const def = WEAPON_DEFS[type];
        const chip = document.createElement('span');
        chip.className = 'weaponChip';
        chip.dataset.weapon = type;
        if (paddles.red.equippedWeapon === type) chip.classList.add('eqRed');
        if (gameMode === 'coop' && paddles.green.equippedWeapon === type) chip.classList.add('eqGreen');
        if (weaponEquipFlash.red === type || (gameMode === 'coop' && weaponEquipFlash.green === type)) {
          chip.classList.add('justEquipped');
        }
        // MOBILE: icon and ammo count live in separate spans (rather than one textContent
        // string) so the landscape media query below can hide just the ammo span and keep
        // the strip readable as a compact icon-only row instead of hiding the whole strip.
        const iconSpan = document.createElement('span');
        iconSpan.className = 'wIcon';
        iconSpan.textContent = holidayCannonCount(type) ? '❄'.repeat(holidayCannonCount(type)) : def.icon;
        chip.appendChild(iconSpan);
        if (def.ammoPool) {
          const ammoSpan = document.createElement('span');
          ammoSpan.className = 'wAmmo';
          ammoSpan.textContent = ' ' + weaponAmmo[weaponAmmoPool(type)];
          chip.appendChild(ammoSpan);
        }
        chip.title = tr(weaponDisplayName(type));
        weaponStripEl.appendChild(chip);
      }
      weaponEquipFlash.red = null;
      weaponEquipFlash.green = null;
    }
    specialMeterWrapEl.classList.toggle('hidden', state !== 'playing');
    specialMeterBarEl.style.width = (specialMeter / SPECIAL_METER_MAX * 100) + '%';
    const specialReady = specialMeter >= SPECIAL_METER_MAX;
    specialMeterWrapEl.classList.toggle('ready', specialReady);
    const percent = Math.floor(specialMeter / SPECIAL_METER_MAX * 100);
    if (holidayActive) {
      specialMeterLabelEl.textContent = (language === 'pl' ? 'DESZCZ ŚNIEŻEK' : 'SNOWBALL RAIN') + (specialReady ? (language === 'pl' ? ' GOTOWY' : ' READY') : ' · ' + percent + '%');
    } else specialMeterLabelEl.textContent = specialReady ? 'SALVAGE BURST READY' : 'SALVAGE BURST · ' + percent + '%';
    updateSpecialMeterCopy(specialReady);
    if (specialReady && !specialMeterWasReady && !showSpecialMeterTipOnce()) {
      announceSR(tr('Salvage Burst ready. Press V or activate the burst panel to clear vulnerable bricks.'));
    }
    specialMeterWasReady = specialReady;
    // Every 10,000 points, a short ascending chime — checked here since this runs after
    // essentially every score change, rather than threading a hook through each += site.
    const milestone = Math.floor(score / 10000);
    if (milestone > lastScoreMilestone) {
      lastScoreMilestone = milestone;
      sfx.scoreMilestone();
      // A11y: visible/announced equivalent to the audio-only chime above — this was previously
      // sound-only, so a deaf/hard-of-hearing player (or anyone playing muted) never got any
      // signal that they'd crossed a milestone.
      showToast(`${(milestone * 10000).toLocaleString()} points!`, false);
    }
  }

  function updateSpecialMeterCopy(ready) {
    const help = document.getElementById('specialMeterHelp');
    if (ready && !isTouchDevice) {
      const key = document.createElement('kbd'); key.textContent = 'V';
      help.replaceChildren(document.createTextNode(language === 'pl' ? 'Naciśnij ' : 'Press '), key,
        document.createTextNode(language === 'pl' ? ' lub kliknij' : ' or click to activate'));
    } else {
      help.textContent = tr(ready ? 'Tap to activate' : 'Break bricks to charge · Combos boost charge');
    }
    document.getElementById('specialMeterEffect').textContent = tr(ready
      ? 'Clears vulnerable bricks; walls, metal and bosses resist'
      : 'Bank: paddle → side wall → brick · +50 pts / +4 charge');
    if (holidayActive) {
      document.getElementById('specialMeterEffect').textContent = language === 'pl' ? 'Śnieżki rozbijają podatne klocki' : 'Snowballs hit vulnerable bricks';
      specialMeterWrapEl.title = language === 'pl' ? 'Ładuj deszcz śnieżek, rozbijając klocki i tworząc combo.' : 'Break bricks and build combos to charge snowball rain.';
    } else specialMeterWrapEl.title = tr('Break bricks and build combos to charge. Bank shots add 4. A full burst clears vulnerable bricks; walls, metal and bosses resist.');
  }
