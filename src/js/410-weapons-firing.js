  // ---------- Weapons: firing / force-field release ----------
  function snowballVolleyVelocities(tierIndex) {
    const tier = Math.max(0, Math.min(2, tierIndex));
    const count = 3 + tier * 2;
    return Array.from({length:count}, (_, i) => {
      const direction = i - (count - 1) / 2;
      return Math.sign(direction) * Math.round(Math.abs(direction) * 210 / (count - 1));
    });
  }
  function fireAction(playerKey) {
    if (state !== 'playing') return;
    if (ball.held === playerKey) { releaseHeldBall(); return; }
    const p = paddles[playerKey];
    const type = p.equippedWeapon;
    const def = WEAPON_DEFS[type];
    if (def.isField) return; // Force Field doesn't fire on command — it catches on paddle contact instead
    if (p.fireCooldown > 0) return;
    // Single and Double Cannon share the 'gun' pool — there's no more infinite-ammo default to
    // fall back to, so running dry on a weapon just blocks it (denial cue) until more ammo is
    // caught or bought, rather than silently auto-switching to something that might be just as
    // empty.
    const tierIdx = weaponTierIndex(type);
    const cx = p.x + p.width / 2;
    const snowCount = holidayCannonCount(type);
    const ammoCost = snowCount || (holidayActive && def.isRocket ? snowballFanCount() : def.ammoPerShot);
    const ammoPool = weaponAmmoPool(type);
    if (weaponAmmo[ammoPool] < ammoCost) { sfx.weaponDenied(); flashWeaponDenied(playerKey); return; }
    if (snowCount) {
      for (let i = 0; i < snowCount; i++) {
        const offset = (i - (snowCount - 1) / 2) * 14;
        projectiles.push({ x: cx + offset, y: PADDLE_Y - 6, vx: 0, vy: -PROJECTILE_SPEED,
          owner: playerKey, weapon: type, snowball: true });
      }
      spawnSnow(cx, PADDLE_Y - 8, 4);
    } else if (def.isRocket && holidayActive) {
      for (const vx of snowballVolleyVelocities(tierIdx)) {
        projectiles.push({ x: cx, y: PADDLE_Y - 6, vx, vy: -410,
          owner: playerKey, weapon: type, snowball: true, snowCentre: vx === 0 });
      }
      spawnSnow(cx, PADDLE_Y - 8, 8);
    } else if (def.projectiles === 2) {
      projectiles.push({ x: cx - 14, y: PADDLE_Y - 6, vy: -PROJECTILE_SPEED, owner: playerKey, weapon: type });
      projectiles.push({ x: cx + 14, y: PADDLE_Y - 6, vy: -PROJECTILE_SPEED, owner: playerKey, weapon: type });
    } else if (def.isRocket) {
      // Rockets don't launch at full speed instantly — see updateProjectiles()/drawProjectiles
      // for the accelerating-flight curve. birthT tracks flight time for that ramp.
      // flightSfx holds the sustained engine-whoosh handle (see sfx.rocketFlightStart /
      // startRocketFlightLoop) for as long as THIS rocket is airborne — null if audio is
      // muted/unavailable, in which case there's simply nothing to stop later. Stopped in
      // update()'s projectile cleanup below, whichever way this rocket ends: a brick impact,
      // drifting off the top of the screen, or a hard game reset.
      projectiles.push({ x: cx, y: PADDLE_Y - 6, vy: -ROCKET_LAUNCH_SPEED, owner: playerKey, weapon: type, birthT: 0, flightSfx: sfx.rocketFlightStart() });
      // A burst of ground-scorch dust kicked up by the launch, distinct from the smaller
      // muzzle-smoke puff every weapon gets below — a rocket kicks up a lot more than a bolt.
      spawnParticles(cx, PADDLE_Y - 2, '#a89878', { count: 10, life: 0.35, speedMin: 40, speedMax: 130, gravity: 40, size: 3 });
      spawnParticles(cx, PADDLE_Y - 2, '#5c5850', { kind: 'spark', count: 6, life: 0.4, speedMin: 20, speedMax: 80, gravity: 30 });
    } else {
      projectiles.push({ x: cx, y: PADDLE_Y - 6, vy: -PROJECTILE_SPEED, owner: playerKey, weapon: type });
    }
    p.fireCooldown = def.cooldown[tierIdx];
    // Drives the turret's recoil kick + muzzle flash (drawTurret) — bigger/longer for the
    // Rocket Launcher so it reads as heavier than a cannon bolt.
    p.recoilTimer = def.isRocket ? 0.16 : 0.12;
    weaponAmmo[ammoPool] -= ammoCost;
    updateHud();
    if (holidayActive && (def.isRocket || snowCount)) sfx.snowLaunch();
    else sfx[def.isRocket ? 'rocketLaunch' : 'fire']();
  }

  function releaseHeldBall() {
    const key = ball.held;
    if (!key) return;
    const p = paddles[key];
    const halfW = p.width / 2;
    const aim = clamp(ball.holdOffset / halfW, -1, 1); // -1..1 based on where it's held
    const angle = aim * (Math.PI / 3.2);
    const spd = ball.speed * FIELD_RELEASE_BOOST;
    ball.vx = Math.sin(angle) * spd;
    ball.vy = -Math.cos(angle) * spd;
    armBankReturn(ball);
    ball.held = null;
    ball.holdTimer = 0;
    spawnParticles(ball.x, ball.y, p.color);
  }

  // biasFreeze: true for bricks that were (or still are) icy — gives their impediment
  // drop, if any, a strong lean toward the Frozen Paddle hazard instead of a flat uniform
  // pick across IMPEDIMENT_TYPES.
  function pickImpedimentType(biasFreeze) {
    if (holidayActive && Math.random() < 0.25) return 'naughtyCoal';
    if (biasFreeze && Math.random() < 0.5) return 'freezepaddle';
    return IMPEDIMENT_TYPES[Math.floor(Math.random() * IMPEDIMENT_TYPES.length)];
  }
  // Extra Life isn't part of the uniform BONUS_TYPES roll — it's deliberately rare (a small
  // slice of an already-conditional bonus drop), so it stays a genuine "oh nice!" moment
  // instead of showing up as often as a Wide Paddle would.
  const EXTRA_LIFE_CHANCE = 0.04;
  // Ammo for a weapon nobody on the team can use yet would be a wasted drop, so it's excluded
  // from the roll entirely rather than dropping and just sitting there uncatchable-in-spirit.
  // ammoGun is never excluded — Single Cannon is always owned, so gun ammo is always useful.
  // Rocket ammo only makes sense once the Rocket Launcher itself has been bought.
  function eligibleBonusTypes() {
    return BONUS_TYPES.filter(t => {
      if (t === 'ammoRocket') return !holidayActive && weaponsOwned.rocket;
      return true;
    });
  }
  function pickBonusType() {
    if (holidayActive && Math.random() < 0.18) return 'christmasStar';
    if (Math.random() < EXTRA_LIFE_CHANCE) return 'extralife';
    const pool = eligibleBonusTypes();
    if (!pool.length) return 'widepaddle'; // degenerate fallback — should be unreachable since non-ammo types are always eligible
    return pool[Math.floor(Math.random() * pool.length)];
  }
  // Playability#10: several bricks can die in the same instant (a chain zap, an explosive
  // blast, a Special Burst clearing the board) and each roll its own capsule — without any
  // spacing rule those land stacked directly on top of each other, unreadable and impossible
  // to selectively catch or dodge. CAPSULE_MAX_FALLING + capsuleSpawnCooldown throttle how
  // fast new RNG-rolled capsules can pile onto an already-busy screen; findClearCapsuleX
  // nudges a spawn sideways when it would otherwise overlap something already falling.
  const CAPSULE_MIN_SPAWN_GAP = 0.4;  // seconds between RNG-rolled capsule spawns
  const CAPSULE_MAX_FALLING = 5;      // RNG-rolled drops pause once this many capsules are live
  let capsuleSpawnCooldown = 0;
  function findClearCapsuleX(x, y) {
    let clearX = x;
    let attempts = 0;
    while (attempts < 6 && capsules.some(c => Math.abs(c.x - clearX) < CAPSULE_W + 4 && Math.abs(c.y - y) < CAPSULE_H * 3)) {
      attempts++;
      clearX = x + (attempts % 2 === 0 ? -1 : 1) * (CAPSULE_W + 6) * Math.ceil(attempts / 2);
    }
    return Math.max(CAPSULE_W, Math.min(W - CAPSULE_W, clearX));
  }
  function spawnCapsule(x, y, biasFreeze) {
    if (capsuleSpawnCooldown > 0 || capsules.length >= CAPSULE_MAX_FALLING) return;
    const roll = Math.random();
    if (roll < CAPSULE_DROP_CHANCE) {
      capsules.push({ x: findClearCapsuleX(x, y), y, vy: CAPSULE_FALL_SPEED, type: pickBonusType() });
      capsuleSpawnCooldown = CAPSULE_MIN_SPAWN_GAP;
    } else if (roll < CAPSULE_DROP_CHANCE + IMPEDIMENT_DROP_CHANCE) {
      const type = pickImpedimentType(biasFreeze);
      capsules.push({ x: findClearCapsuleX(x, y), y, vy: CAPSULE_FALL_SPEED, type });
      levelStats.impedimentsSpawned++;
      capsuleSpawnCooldown = CAPSULE_MIN_SPAWN_GAP;
    }
  }
  // Gold bricks guarantee a bonus (never a hazard) — a small reward for hunting them down.
  // Guaranteed drops always spawn (they're deliberately rare, so they never get throttled by
  // the RNG-path cooldown/cap above) but still get nudged clear of anything already falling.
  function spawnGuaranteedCapsule(x, y) {
    capsules.push({ x: findClearCapsuleX(x, y), y, vy: CAPSULE_FALL_SPEED, type: pickBonusType() });
  }
  // A boss brick's periodic "attack" — guarantees a hazard drop (never a bonus), so a boss
  // encounter reads as actively fighting back rather than just sitting there absorbing hits.
  // Paddle special-move meter payoff: once full (built entirely from combo kills), spending
  // it (press V) clears every vulnerable brick on screen in one go — Wall bricks, the Boss
  // brick, and (consistent with every other splash-style effect) Metal bricks all resist it.
  function triggerSpecialBurst() {
    if (specialMeter < SPECIAL_METER_MAX) return;
    if (holidayActive && snowRain.length) return;
    if (holidayActive && state === 'playing') {
      specialMeter = 0;
      startSnowRain();
      sfx.iceCrack();
      updateHud();
      return;
    }
    triggerShake(16, 0.5);
    sfx.explosionBig();
    for (const b of bricks) {
      if (!b.alive || b.type === 'wall' || b.isBoss) continue;
      damageBrick(b, b.hp, { isSplash: true, fire: true });
    }
    spawnParticles(W / 2, H * 0.5, '#ffe8a8', { count: 40, life: 0.7, speedMin: 60, speedMax: 320, size: 3 });
    explosionRings.push({ x: W / 2, y: H * 0.45, maxR: Math.max(W, H) * 0.6, life: 0.5, maxLife: 0.5 });
    // Every kill above just refilled the meter via registerBrickKill (same path any other
    // brick kill takes) — force it back to empty. Spending the meter shouldn't hand itself
    // right back for free just because destroying bricks is, definitionally, breaking bricks.
    specialMeter = 0;
    updateHud();
    // Mobile#1: the special burst is a deliberate, player-triggered "ultimate" moment (not
    // just an incidentally big kill), so it gets its own strongest, longest pattern rather
    // than being routed through hapticForKill's kill-count scaling.
    vibrate([30, 60, 30, 60, 50]);
  }
  function spawnGuaranteedImpediment(x, y) {
    const hazard = { x: findClearCapsuleX(x, y), y, vy: CAPSULE_FALL_SPEED * 1.2, type: pickImpedimentType(false) };
    if (holidayActive) hazard.frostOrigin = { x, y };
    capsules.push(hazard);
    levelStats.impedimentsSpawned++;
  }
