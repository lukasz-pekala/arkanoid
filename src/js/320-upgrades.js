  // ---------- Upgrades (persistent for the run, bought at the shop) ----------
  // Balance audit finding (base/growth tuned from the original values below): a rough core-
  // income model — ~35 bricks/level x 1 core each, plus an asteroid segment every
  // LEVELS_PER_CYCLE (3) levels worth roughly another ~140 cores — put a player on track to
  // fully max out every single upgrade by around level 9, using computeUpgradeCost() from
  // src/economy.js to sum each upgrade's full cost curve (was 651 cores total to max
  // everything, was reachable in ~3 shop cycles). That leaves most of a longer run with
  // nothing left to spend cores on except extra lives. Bumped base/growth here so full
  // completion lands closer to level 12-13 instead, while keeping first-purchase costs cheap
  // enough that the very first shop visit still feels immediately rewarding (all five
  // first-level purchases are still affordable on one cycle's income). This is a model-based
  // estimate, not measured telemetry — worth revisiting if real play feels off from it.
  // (Previous values: paddleWidth/fieldDuration/dropRate/shipSpeed base 20-25 growth 1.5,
  // cannonDamage base 30 growth 1.6.)
  const UPGRADES = [
    { key: 'paddleWidth',  name: 'Paddle Plating',   desc: '+8% paddle width',            base: 30, growth: 1.55, max: 4, icon: '↔', perLevel: 8,  unit: '%',  suffix: 'width' },
    { key: 'cannonDamage', name: 'Cannon Rounds',    desc: '+1 cannon/blaster damage',     base: 45, growth: 1.65, max: 3, icon: '▲', perLevel: 1,  unit: '',   suffix: 'damage' },
    { key: 'dropRate',     name: 'Salvage Scanner',  desc: '+6% capsule drop chance',      base: 38, growth: 1.55, max: 3, icon: '✦', perLevel: 6,  unit: '%',  suffix: 'drop chance' },
    { key: 'shipSpeed',    name: 'Thruster Boost',   desc: '+15% ship maneuvering speed',  base: 30, growth: 1.55, max: 3, icon: '➤', perLevel: 15, unit: '%',  suffix: 'speed' }
  ];
  // Weapon cards (Single Cannon/Double Cannon/Rocket Launcher/Force Field) render as their own
  // separate section in the shop — see renderShop() — since they're unlock-then-tier purchases
  // rather than a flat leveled stat like the UPGRADES above.
  const EXTRA_LIFE_BASE_COST = 35, EXTRA_LIFE_GROWTH = 1.6;

  let state = 'menu'; // menu | playing | levelclear | spaceship | shop | gameover
  let sceneMode = 'breakout'; // which scene draw() renders behind any overlay: 'breakout' | 'spaceship'
  let level = 1, score = 0, lives = 3, cores = 0;
  let bricks = [];
  let particles = [];
  let capsules = [];
  let projectiles = [];
  // A rocket's engine-whoosh (pr.flightSfx, see fireAction/startRocketFlightLoop) is a real
  // WebAudio node playing independently of the game loop — update()'s own per-frame cleanup
  // only ever runs while state === 'playing', so any exit from 'playing' that ISN'T "this
  // rocket hit something / left the screen" (quitting to menu, dying, the level clearing out
  // from under it) needs to explicitly stop whatever's still mid-flight, or it just keeps
  // looping with nothing left able to reach it. Called from buildLevel(), returnToMenu(), and
  // showGameOver() — the three places state can leave 'playing' without every projectile
  // having already been individually resolved.
  function stopAllRocketFlightSfx() {
    for (const pr of projectiles) { if (pr.flightSfx) { pr.flightSfx.stop(); pr.flightSfx = null; } }
  }
  let extraBalls = [];
  let zapArcs = []; // transient static-charge arcs drawn between a Conductor chain's bricks
  // VFX: zap-arc afterglow — zapArcs above already fade over their own short 0.3s life, but
  // that's barely enough time to register the zigzag before it and the brick it connected to
  // are both gone. A longer-lived, dimmer glow anchored at each zapped brick's own position
  // (not the connecting line) gives the eye more time to trace which bricks were actually
  // part of the chain, after the arcs themselves have already faded.
  let zapGlows = [];
  let explosionRings = []; // transient expanding shockwave rings marking a fireball's blast radius
  let ballTrail = []; // transient streak points behind a ball with an active fast/slow status
  let scoreFlyers = []; // transient dots that fly from a broken brick toward the score readout
  let levelClearFlash = null; // a brief light-sweep flash played over the last live frame of a cleared level
  let impactFlashes = []; // transient flash rings where a Cannon/Field projectile connects with a brick
  let lowLifeVignetteTime = 0; // seconds remaining on the red edge-vignette pulse triggered by dropping to 1 life — capped, NOT persistent for the whole time at 1 life
  const LOW_LIFE_VIGNETTE_DURATION = 5;
  // VFX: screen-edge pulse on big kills — a short gold edge-glow (distinct from the red
  // low-life vignette above, same rendering trick) triggered by a big Conductor chain or a big
  // Fireball/rocket-style blast, so a large simultaneous kill gets a payoff beyond the combo
  // popup text. Reuses the exact "big" thresholds those two systems already use for their own
  // bigger-sfx cue (zapChain's chain length, explodeAt's `caught >= 4`), so "big" means the
  // same thing here as it already does to the player's ears.
  let bigKillPulseTime = 0;
  const BIG_KILL_PULSE_DURATION = 0.5;
  // VFX: a brief red/cyan offset-and-screen-blend flash on the same "big blast" moments as
  // bigKillPulseTime above (same caught >= 4 threshold) — a stylized stand-in for chromatic
  // aberration. True per-channel RGB splitting isn't cheap on a plain 2D canvas (it needs a
  // full pixel read/write pass), so this fakes the same "impact jolt" read by screen-blending
  // two solid-color rectangles offset a few px in opposite directions over the already-drawn
  // frame — see the draw() call site for exactly how.
  let chromaticAberrationTime = 0;
  const CHROMATIC_ABERRATION_DURATION = 0.16;
  const METAL_GLINT_DURATION = 0.35;
  // PLAY: special-meter fill-rate feedback — a brief bright flash on the meter bar when it
  // just took a big instant jump from a Conductor chain, distinguishing "chain-fed" fills
  // from the meter's ordinary smooth per-kill trickle (which already animates via the bar's
  // own 0.15s CSS width transition and needs no extra cue).
  let meterChainFlashTime = 0;
  const METER_CHAIN_FLASH_DURATION = 0.6;
  // PLAY: paddle-assist on-screen callout — how many times this run has already shown the
  // "nice assist" toast (see the paddleAssist sfx call site below); capped so it teaches the
  // mechanic without pestering an experienced co-op pair on every rally.
  let paddleAssistCalloutCount = 0;
  const PADDLE_ASSIST_CALLOUT_MAX = 3;
  let lowLifePulseTimer = 0; // drives the periodic "heartbeat thump" sfx while at 1 life
  const LOW_LIFE_PULSE_PERIOD = 1.1; // seconds between heartbeat thumps — shared by the sfx timer reset and the synced visual pulse (A11y #5) below, so they can't drift apart
  let sectorCard = null; // { level, life, maxLife } — the brief "SECTOR n" banner shown as a level begins
  let specialMeter = 0; // 0..100, fills from combo kills; a full meter lets a paddle spend it on a screen-clearing burst
  let specialMeterWasReady = false; // edge-detects 0->100 so the one-time explainer toast fires once per transition, not every frame
  const SPECIAL_METER_MAX = 100;
  // Balance audit finding: a single Conductor chain zaps every kill through registerBrickKill()
  // in one synchronous loop, so combo (and therefore meter fill) climbs across the whole chain
  // in one instant — a chain of ~20 bricks maxes the meter from empty by itself, bypassing the
  // "reward for sustaining a combo over the level" pacing entirely. zapChain() clamps its own
  // total meter gain to this per-chain cap so a big chain still feels great without being a
  // free full V-burst.
  const ZAP_CHAIN_METER_CAP = 30;
  let lastScoreMilestone = 0; // highest 10,000-point milestone already chimed for, this run
  let lastPaddleHitKey = null; // which paddle (red/green) hit the ball last, for the co-op paddle-to-paddle assist cue
  let lastHeartbeatCycleIndex = -1; // last Extra Life heartbeat cycle a tick sfx was played for
  let dailyChallengeActive = false; // true while playing the fixed-seed Daily Challenge run
  // Balance audit finding: levelRng() already ignores difficulty for the Daily Challenge so
  // every player sees the same brick layout, but nothing forced the same PLAY difficulty —
  // ball speed (DIFFICULTY_PRESETS[x].ballSpeedMult), power-up/hazard drop rates, and the
  // ice-brick fraction are all still read from whatever the player last picked, while everyone
  // is ranked on one shared, undifferentiated Daily Challenge leaderboard. An Easy player and a
  // Very Hard player were never actually playing the same challenge. Fixed by pinning
  // difficulty to a single fixed value for the run's duration and restoring the player's real
  // preference afterward (see startGame() and returnToMenu()).
  const DAILY_CHALLENGE_DIFFICULTY = 'medium';
  // (declared up near saveSettings(), which must be able to read it)
  // Cosmetic unlocks — tied to achievements (Fun-8: "achievement rewards with teeth"). Everyone
  // starts with the default skin/trail; clearing the linked achievement unlocks a themed
  // alternate selectable in Settings. Computed on demand from loadAchievements() rather than
  // stored separately, so it's always in sync with actual unlock state.
  // COSMETIC_DEFS itself is generated (see src/achievements.js, up in the Achievements
  // section) — every COSMETIC_DEFS[...] call site below just reads that same binding.
  let selectedSkin = 'default', selectedTrail = 'default';
  function computeUnlockedCosmeticIds() {
    return computeCosmeticUnlockIds(loadAchievements(), COSMETIC_DEFS);
  }
  // GFX: paddle-skin/ball-trail pickers render as clickable color-swatch buttons (one per
  // unlocked cosmetic) instead of a <select> — each button IS the color preview, so there's no
  // separate swatch-next-to-dropdown element to keep in sync. "default" has no fixed
  // COSMETIC_DEFS color (it's just each paddle's/trail's own default look), so it falls back to
  // a representative preview color per row (Red's paddle color for skins, a neutral lavender
  // for trails).
  function renderSwatchRow(el, unlocked, current, defaultColor, onSelect) {
    if (!el) return;
    el.innerHTML = '';
    for (const id of unlocked) {
      const def = COSMETIC_DEFS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatchBtn' + (id === current ? ' active' : '');
      btn.style.background = (def && def.color) ? def.color : defaultColor;
      btn.dataset.cosmeticId = id;
      const label = tr(def ? def.label : id);
      btn.setAttribute('aria-label', label);
      btn.title = label;
      btn.addEventListener('click', () => onSelect(id));
      el.appendChild(btn);
    }
  }
  function refreshCosmeticOptions() {
    const unlocked = computeUnlockedCosmeticIds();
    if (!unlocked.includes(selectedSkin)) selectedSkin = 'default';
    if (!unlocked.includes(selectedTrail)) selectedTrail = 'default';
    renderSwatchRow(skinSwatchesEl, unlocked, selectedSkin, '#ff5c6c', (id) => {
      selectedSkin = id;
      saveSettings();
      refreshCosmeticOptions();
    });
    renderSwatchRow(trailSwatchesEl, unlocked, selectedTrail, '#e8e0ff', (id) => {
      selectedTrail = id;
      saveSettings();
      refreshCosmeticOptions();
    });
  }
  let asteroids = [];
  let shipShots = [];
  let spaceshipTimer = 0;
  let spaceshipSpawnTimer = 0;
  let upgrades = { paddleWidth: 0, cannonDamage: 0, dropRate: 0, shipSpeed: 0 };
  let extraLivesBought = 0;
  let ACTIVE_KEYS = ['red', 'green']; // which paddles/ships are in play — single mode drops 'green'
  let ballStatus = { big: 0, small: 0, slow: 0, fast: 0, phase: 0, explosiveCharges: 0 };
  let ballStatusTick2 = false, ballStatusTick1 = false; // expiry-tick state for ballStatus's own timers (see updateBallStatusExpiryTicks)
  let barrierTimeLeft = 0;

  function freshStatus() { return { wide: 0, quick: 0, freeze: 0, shrink: 0, slow: 0 }; }

  const paddles = {
    red: { x: W * 0.32 - PADDLE_W / 2, width: PADDLE_W, color: '#ff5c6c', glow: 'rgba(255,92,108,0.8)', equippedWeapon: 'cannon', fireCooldown: 0, recoilTimer: 0, status: freshStatus() },
    green: { x: W * 0.68 - PADDLE_W / 2, width: PADDLE_W, color: '#5cff9a', glow: 'rgba(92,255,154,0.8)', equippedWeapon: 'cannon', fireCooldown: 0, recoilTimer: 0, status: freshStatus() }
  };

  const ships = {
    red: { x: W * 0.32, y: H * 0.75, color: '#ff5c6c', glow: 'rgba(255,92,108,0.8)', invuln: 0, cooldown: 0 },
    green: { x: W * 0.68, y: H * 0.75, color: '#5cff9a', glow: 'rgba(92,255,154,0.8)', invuln: 0, cooldown: 0 }
  };

  let ball = { x: W / 2, y: PADDLE_Y - 20, vx: 0, vy: 0, launched: false, speed: 340, held: null, holdTimer: 0, holdOffset: 0 };

  // Before launch the ball rests on — and tracks 1:1 with — the red paddle (the primary
  // paddle in both modes). Averaging both paddles' positions used to make the ball drift
  // at half speed whenever only one paddle moved, so it looked like it wasn't "sticking."
  function centerBallX() {
    const p = paddles.red;
    return p.x + p.width / 2;
  }

  function computePaddleWidth(key) {
    const p = paddles[key];
    let w = PADDLE_W;
    if (gameMode === 'single') w *= SOLO_WIDTH_MULT;
    if (p.status.wide > 0) w *= 1.35;
    if (p.status.shrink > 0) w *= 0.65;
    w *= mutatorMult('paddle'); // Daily Challenge mutator (x1 otherwise)
    return w;
  }

  function ballRadius() {
    if (ballStatus.big > 0) return BALL_R * 1.8;
    if (ballStatus.small > 0) return BALL_R * 0.55;
    return BALL_R;
  }
  function ballSpeedMultiplier() {
    let m = 1;
    if (ballStatus.slow > 0) m *= 0.65;
    if (ballStatus.fast > 0) m *= 1.3; // lowered from 1.4 per user feedback — Hyper Ball was the sharpest speed spike
    return m;
  }

  function recomputeUpgradeEffects() {
    PADDLE_W = PADDLE_W_BASE * (1 + 0.08 * upgrades.paddleWidth);
    CANNON_DAMAGE = 1 + upgrades.cannonDamage;
    HOLD_TIME = WEAPON_DEFS.field.holdTime[weaponTierIndex('field')];
    const preset = DIFFICULTY_PRESETS[difficulty];
    CAPSULE_DROP_CHANCE = Math.min(0.9, preset.bonusChance + 0.06 * upgrades.dropRate);
    IMPEDIMENT_DROP_CHANCE = preset.impedimentChance;
    SHIP_SPEED = SHIP_SPEED_BASE * (1 + 0.15 * upgrades.shipSpeed);
  }

