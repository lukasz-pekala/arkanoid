  // ---------- Update ----------
  let lastTime = performance.now();
  function update(dt) {
    updateSoundscape();
    for (const effect of bankEffects) effect.life -= dt;
    for (let i = bankEffects.length - 1; i >= 0; i--) if (bankEffects[i].life <= 0) bankEffects.splice(i, 1);
    for (const ripple of hullRipples) ripple.life -= dt;
    for (let i = hullRipples.length - 1; i >= 0; i--) if (hullRipples[i].life <= 0) hullRipples.splice(i, 1);
    pollGamepadFire(); // Desktop#2 — checked every frame regardless of state, same as it's a no-op when nothing's connected
    if (state === 'playing') updateBreakout(dt);
    else if (state === 'spaceship') updateSpaceship(dt);


    // Particles fade regardless of state so effects finish playing out
    for (const p of particles) {
      if (p.gravity) p.vy += p.gravity * dt;
      if (p.drift) { p.driftPhase += dt * 3; p.vx += Math.sin(p.driftPhase) * p.drift * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vrot) p.rot += p.vrot * dt;
      p.life -= dt;
    }
    particles = particles.filter(p => p.life > 0);

    for (const a of zapArcs) a.life -= dt;
    zapArcs = zapArcs.filter(a => a.life > 0);
    for (const g of zapGlows) g.life -= dt;
    zapGlows = zapGlows.filter(g => g.life > 0);
    for (const r of explosionRings) r.life -= dt;
    explosionRings = explosionRings.filter(r => r.life > 0);
    for (const t of ballTrail) t.life -= dt;
    ballTrail = ballTrail.filter(t => t.life > 0);
    for (const f of scoreFlyers) {
      f.life -= dt;
      const p = Math.min(1, 1 - f.life / f.maxLife);
      const ease = p * p * (3 - 2 * p); // smoothstep — quick start, gentle arrival
      f.x = f.sx + (f.tx - f.sx) * ease;
      f.y = f.sy + (f.ty - f.sy) * ease;
    }
    scoreFlyers = scoreFlyers.filter(f => f.life > 0);
    if (levelClearFlash) {
      levelClearFlash.life -= dt;
      if (levelClearFlash.life <= 0) levelClearFlash = null;
    }

    if (shake.time > 0) shake.time = Math.max(0, shake.time - dt);
    if (capsuleSpawnCooldown > 0) capsuleSpawnCooldown = Math.max(0, capsuleSpawnCooldown - dt);

    // Weapon impact flashes (VFX-6) and the level-start sector card (Graphics-4) decay
    // regardless of state, same as the other transient VFX above.
    for (const f of impactFlashes) f.life -= dt;
    impactFlashes = impactFlashes.filter(f => f.life > 0);
    if (sectorCard && state !== 'mechanicPreview' && state !== 'paused') {
      sectorCard.life -= dt;
      if (sectorCard.life <= 0) sectorCard = null;
    }
    // Low-life vignette (VFX-8) — hard-capped at LOW_LIFE_VIGNETTE_DURATION seconds, not
    // persistent for the whole time spent at 1 life, per the explicit "only for 5 sec" ask.
    if (lowLifeVignetteTime > 0) lowLifeVignetteTime = Math.max(0, lowLifeVignetteTime - dt);
    if (bigKillPulseTime > 0) bigKillPulseTime = Math.max(0, bigKillPulseTime - dt);
    if (chromaticAberrationTime > 0) chromaticAberrationTime = Math.max(0, chromaticAberrationTime - dt);
    if (meterChainFlashTime > 0) {
      meterChainFlashTime = Math.max(0, meterChainFlashTime - dt);
      specialMeterBarEl.classList.toggle('chainFill', meterChainFlashTime > 0);
    }
    // Low-life tension pulse (SFX-1) — a soft heartbeat thump, only while actually at 1 life
    // and mid-run (this one IS persistent for as long as the danger persists, unlike the VFX).
    if (state === 'playing' && lives === 1) {
      lowLifePulseTimer -= dt;
      if (lowLifePulseTimer <= 0) { sfx.lowLifePulse(); lowLifePulseTimer = LOW_LIFE_PULSE_PERIOD; }
    } else {
      lowLifePulseTimer = 0;
    }

    if (isTouchDevice) {
      const inRun = state === 'playing' || state === 'spaceship';
      touchControlsEl.classList.toggle('active', inRun);
      fireRedBtn.style.display = holidayActive && state === 'spaceship' ? 'none' : '';
      // The paddle slider (and its matching hint text) only applies to the breakout stage —
      // the spaceship stage still flies via canvas drag, and the slider would have nothing
      // meaningful to steer there. Tracks the same condition, so the hint only ever appears
      // exactly while the slider itself is actually on screen.
      const showSlider = state === 'playing';
      touchHintEl.classList.toggle('hidden', !showSlider);
      paddleSliderEl.classList.toggle('active', showSlider);
      weaponSwapBtn.classList.toggle('stageHidden', !showSlider);
      if (showSlider) {
        const pct = Math.max(0, Math.min(100, ((paddles.red.x + paddles.red.width / 2) / W) * 100));
        paddleSliderThumbEl.style.left = pct + '%';
      }
    }
    const launchHint = document.getElementById('holidayLaunchHint');
    const showLaunchHint = holidayActive && state === 'playing' && level === 1 && !ball.launched;
    launchHint.classList.toggle('hidden', !showLaunchHint);
    if (showLaunchHint) {
      const hint = isTouchDevice
        ? (language === 'pl' ? 'Przesuń suwak i dotknij STRZAŁ, aby odbić piłkę.' : 'Drag the slider and tap FIRE to launch the ball.')
        : (language === 'pl' ? `Ustaw paletkę i naciśnij ${keyDisplayName(keymap.fire)}, aby odbić piłkę.` : `Aim with the paddle and press ${keyDisplayName(keymap.fire)} to launch the ball.`);
      if (launchHint.textContent !== hint) launchHint.textContent = hint;
    }
    if (onscreenPauseBtn) {
      onscreenPauseBtn.classList.toggle('hidden', !(state === 'playing' || state === 'spaceship'));
    }
  }

  function updateSpaceship(dt) {
    const seconds = Math.max(0, Math.ceil(spaceshipTimer));
    const localizedTimer = holidayActive
      ? `${tr('Gift catch')} · ${tr('Gifts')}: ${holidayGiftsCaught} · ${seconds}s`
      : tr(`ASTEROID FIELD — ${seconds}s`);
    if (stageTimerEl.textContent !== localizedTimer) stageTimerEl.textContent = localizedTimer;

    // Ship movement
    // Pointer steering benefits from the sleigh upgrade too.
    const flightResponse = holidayActive ? 14 * (1 + 0.15 * upgrades.shipSpeed) : 14;
    const rs = ships.red;
    const gamepadAxisX = readGamepadAxis(), gamepadAxisY = readGamepadAxisY(); // Desktop#2
    const redHasKeys = keys[keymap.left] || keys[keymap.altLeft] || keys[keymap.right] || keys[keymap.altRight] ||
      gamepadAxisX !== 0 || (!holidayActive && (keys['arrowup'] || keys['w'] || keys['arrowdown'] || keys['s'] || gamepadAxisY !== 0));
    if (redTouchX !== null) {
      rs.x += (redTouchX - rs.x) * Math.min(1, dt * flightResponse);
      rs.y += (redTouchY - rs.y) * Math.min(1, dt * flightResponse);
    } else if (gameMode === 'single' && !redHasKeys && !isTouchDevice) {
      // solo mode: mouse also flies the ship when no keys are held (skipped on touch screens,
      // where mouseX/mouseY never leave their startup default and the ship would drift to it
      // every time the finger lifts)
      rs.x += (mouseX - rs.x) * Math.min(1, dt * flightResponse);
      rs.y += (mouseY - rs.y) * Math.min(1, dt * flightResponse);
    } else {
      if (keys[keymap.left] || keys[keymap.altLeft]) rs.x -= SHIP_SPEED * dt;
      if (keys[keymap.right] || keys[keymap.altRight]) rs.x += SHIP_SPEED * dt;
      if (keys['arrowup'] || keys['w']) rs.y -= SHIP_SPEED * dt;
      if (keys['arrowdown'] || keys['s']) rs.y += SHIP_SPEED * dt;
      if (gamepadAxisX !== 0) rs.x += gamepadAxisX * SHIP_SPEED * dt;
      if (gamepadAxisY !== 0) rs.y += gamepadAxisY * SHIP_SPEED * dt;
    }
    rs.x = holidayActive ? clamp(rs.x, 46, W - 74) : clamp(rs.x, FLIGHT_LEFT, FLIGHT_RIGHT);
    rs.y = clamp(rs.y, FLIGHT_TOP, FLIGHT_BOTTOM);

    if (gameMode !== 'single') {
      const gs = ships.green;
      const greenHasKeys = keys[keymap.greenLeft] || keys[keymap.greenRight];
      if (greenHasKeys) {
        if (keys[keymap.greenLeft]) gs.x -= SHIP_SPEED * dt;
        if (keys[keymap.greenRight]) gs.x += SHIP_SPEED * dt;
      } else {
        gs.x += (mouseX - gs.x) * Math.min(1, dt * flightResponse);
      }
      gs.y += (mouseY - gs.y) * Math.min(1, dt * flightResponse);
      gs.x = holidayActive ? clamp(gs.x, 46, W - 74) : clamp(gs.x, FLIGHT_LEFT, FLIGHT_RIGHT);
      gs.y = clamp(gs.y, FLIGHT_TOP, FLIGHT_BOTTOM);
    }

    if (holidayActive) {
      for (const key of ACTIVE_KEYS) ships[key].y = H * .75;
      updateHolidayFlight(dt); return;
    }

    for (const key of ACTIVE_KEYS) {
      const s = ships[key];
      s.invuln = Math.max(0, s.invuln - dt);
      s.cooldown = Math.max(0, s.cooldown - dt);
      // A faint engine trail behind each ship — small, short-lived embers drifting off the
      // tail, so the spaceship stage has its own bit of ambient motion instead of only
      // showing activity when something gets shot or hit.
      if (!reduceMotion && (s.invuln <= 0 || Math.floor(s.invuln * 12) % 2 !== 0)) {
        spawnParticles(s.x, s.y + 12, s.glow, {
          kind: 'circle', count: 1, angleMin: Math.PI / 2 - 0.3, angleMax: Math.PI / 2 + 0.3,
          speedMin: 20, speedMax: 50, life: 0.18 + Math.random() * 0.1, size: 1.6
        });
      }
    }

    // Spawn asteroids, ramping up as the stage progresses
    spaceshipSpawnTimer -= dt;
    if (spaceshipSpawnTimer <= 0) {
      spawnAsteroid();
      const progress = 1 - clamp(spaceshipTimer / SPACESHIP_DURATION, 0, 1);
      spaceshipSpawnTimer = Math.max(0.28, 0.9 - progress * 0.6);
    }

    // Move asteroids
    for (const a of asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.rotSpeed * dt;
      if (a.x - a.r < 0 || a.x + a.r > W) a.vx *= -1;
    }

    // Ship shots vs asteroids
    for (const pr of shipShots) {
      pr.y += pr.vy * dt;
      if (pr.dead) continue;
      for (const a of asteroids) {
        if (a.dead) continue;
        if (Math.hypot(pr.x - a.x, pr.y - a.y) < a.r) {
          a.hp -= CANNON_DAMAGE;
          pr.dead = true;
          if (a.hp <= 0) {
            a.dead = true;
            cores += a.value;
            score += a.value * 10;
            spawnAsteroidDebris(a);
            sfx.asteroidBreak();
          }
          updateHud();
          break;
        }
      }
    }
    shipShots = shipShots.filter(pr => !pr.dead && pr.y > -20);

    // Ships vs asteroids
    for (const key of ACTIVE_KEYS) {
      const s = ships[key];
      if (s.invuln > 0) continue;
      for (const a of asteroids) {
        if (a.dead) continue;
        if (Math.hypot(s.x - a.x, s.y - a.y) < SHIP_R + a.r) {
          a.dead = true;
          spawnAsteroidDebris(a);
          spawnParticles(s.x, s.y, s.color);
          s.invuln = 1.4;
          sfx.shipHit();
          sfx.fleetLifeLost();
          triggerShake(10, 0.3);
          lives -= 1;
          if (holidayActive) holidayRunClean = false;
          levelStats.lifeLostThisLevel = true;
          if (lives === 1) lowLifeVignetteTime = LOW_LIFE_VIGNETTE_DURATION;
          // A11y: a visible (and screen-reader-announced, via the toast container's aria-live
          // region) equivalent to the audio-only lifeLost/fleetLifeLost cue — skipped when this
          // is the killing blow since the Game Over screen itself covers that.
          if (lives > 0) showToast(`Life lost — ${lives} remaining`, false);
          updateHud();
          if (lives <= 0) {
            state = 'gameover';
            stageTimerEl.classList.add('hidden');
            // Re-run updateHud() now that state is 'gameover' — the call just above ran while
            // state was still 'playing', so it left the special-move meter bar showing; without
            // this second call it stays stuck on top of the Game Over screen indefinitely.
            updateHud();
            showGameOver('FLEET LOST', `The asteroid field claimed your ships. Final score: ${score}`);
          }
          break;
        }
      }
    }
    asteroids = asteroids.filter(a => !a.dead && a.y - a.r < H + 40);

    if (state !== 'spaceship') return; // may have just ended in game over above

    spaceshipTimer -= dt;
    if (spaceshipTimer <= 0) {
      openShop();
    }
  }

  //@include pure/final-bonuses.js
  function collectingFinalBonuses() {
    return hasPendingFinalBonuses(bricks, capsules, CAPSULE_INFO);
  }
  function updateBreakout(dt) {
    if (state !== 'playing') return;
    updateSalvageBeacon(dt);

    // Recompute effective widths first so movement/clamp/collision all use fresh values
    for (const key of ACTIVE_KEYS) paddles[key].width = computePaddleWidth(key);

    levelTime += dt;
    for (const b of bricks) {
      if (b.hitCooldown > 0) b.hitCooldown = Math.max(0, b.hitCooldown - dt);
      if (b.glintFlash > 0) b.glintFlash = Math.max(0, b.glintFlash - dt);
      if (b.type === 'mover' && b.alive) {
        b.x = b.moveOrigin + Math.sin(levelTime * b.moveSpeed + b.movePhase) * b.moveRange;
      }
      if (b.spawnProgress != null && b.spawnProgress < 1 && levelTime >= b.spawnDelay) {
        b.spawnProgress = Math.min(1, b.spawnProgress + dt * 3.5);
      }
      if (b.isBoss && b.alive) {
        b.bossAttackTimer -= dt;
        if (b.bossAttackTimer <= 0) {
          spawnGuaranteedImpediment(b.x + b.w / 2, b.y + b.h / 2);
          triggerShake(5, 0.15);
          // Balance audit finding: a boss fight typically runs 30-50s+ (the boss brick alone
          // has 18+n HP), and this guaranteed hazard drop stacks on top of the normal
          // per-brick-kill impediment rolls from the rest of the level. At the original 3-5s
          // cadence (avg 4s) that's ~8-12 guaranteed hazards over one fight — 3x-plus a normal
          // level's typical hazard count (~35 kills x a 3-17% impediment chance depending on
          // difficulty) — on top of an already-demanding fight. Slowed to 5-8s (avg 6.5s) so
          // the boss still visibly "fights back" without burying the player in capsules to dodge.
          b.bossAttackTimer = b.hazardMin + Math.random() * b.hazardSpread;
        }
      }
    }

    // Paddle movement
    const previousPaddleX = holidayActive ? Object.fromEntries(ACTIVE_KEYS.map(key => [key, paddles[key].x])) : null;
    const redSpeedMult = paddles.red.status.quick > 0 ? 1.5 : (paddles.red.status.slow > 0 ? 0.5 : 1);
    if (paddles.red.status.freeze <= 0) {
      const gamepadAxis = readGamepadAxis(); // Desktop#2 — 0 when nothing's connected/centered
      const redHasKeys = keys[keymap.left] || keys[keymap.altLeft] || keys[keymap.right] || keys[keymap.altRight] || gamepadAxis !== 0;
      if (redTouchX !== null) {
        paddles.red.x += (redTouchX - paddles.red.width / 2 - paddles.red.x) * Math.min(1, dt * 14) * redSpeedMult;
      } else if (gameMode === 'single' && !redHasKeys && !isTouchDevice) {
        // Mouse-follow only applies where a mouse actually exists — on a touchscreen, mouseX
        // never moves from its startup default, so this used to silently drag the paddle
        // toward a meaningless fixed point whenever the slider wasn't being touched.
        paddles.red.x += (mouseX - paddles.red.width / 2 - paddles.red.x) * Math.min(1, dt * 14) * redSpeedMult;
      } else {
        // Keyboard branch — harmless no-op on a touch device with no keys pressed, but still
        // works if a physical keyboard happens to be attached (e.g. a tablet with a keyboard case).
        const speed = 620 * redSpeedMult;
        if (keys[keymap.left] || keys[keymap.altLeft]) paddles.red.x -= speed * dt;
        if (keys[keymap.right] || keys[keymap.altRight]) paddles.red.x += speed * dt;
        // Gamepad axis scales smoothly with stick deflection rather than snapping to full speed
        // the instant the deadzone is cleared, so light stick pressure reads as light steering.
        if (gamepadAxis !== 0) paddles.red.x += gamepadAxis * speed * dt;
      }
    }
    paddles.red.x = clamp(paddles.red.x, 0, W - paddles.red.width);

    if (gameMode !== 'single') {
      const greenSpeedMult = paddles.green.status.quick > 0 ? 1.5 : (paddles.green.status.slow > 0 ? 0.5 : 1);
      if (paddles.green.status.freeze <= 0) {
        const greenHasKeys = keys[keymap.greenLeft] || keys[keymap.greenRight];
        if (greenHasKeys) {
          const speed = 620 * greenSpeedMult;
          if (keys[keymap.greenLeft]) paddles.green.x -= speed * dt;
          if (keys[keymap.greenRight]) paddles.green.x += speed * dt;
        } else {
          paddles.green.x += (mouseX - paddles.green.width / 2 - paddles.green.x) * Math.min(1, dt * 14) * greenSpeedMult;
        }
      }
      paddles.green.x = clamp(paddles.green.x, 0, W - paddles.green.width);
    }
    if (holidayActive) {
      for (const key of ACTIVE_KEYS) {
        const p = paddles[key];
        const velocity = dt > 0 ? (p.x - previousPaddleX[key]) / dt : 0;
        const target = reduceMotion ? 0 : clamp(-velocity / 620 * 0.22, -0.24, 0.24);
        p.holidayLean = (p.holidayLean || 0) + (target - (p.holidayLean || 0)) * Math.min(1, dt * 9);
      }
    }

    // Weapon fire cooldown / status effect timers
    for (const key of ACTIVE_KEYS) {
      const p = paddles[key];
      if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
      if (p.recoilTimer > 0) p.recoilTimer = Math.max(0, p.recoilTimer - dt);
      for (const sk of ['wide', 'quick', 'freeze', 'shrink', 'slow']) {
        if (p.status[sk] > 0) p.status[sk] = Math.max(0, p.status[sk] - dt);
      }
      updatePaddleExpiryTicks(p);
    }
    for (const bk of ['big', 'small', 'slow', 'fast', 'phase']) {
      if (ballStatus[bk] > 0) ballStatus[bk] = Math.max(0, ballStatus[bk] - dt);
    }
    updateBallStatusExpiryTicks();
    if (barrierTimeLeft > 0) barrierTimeLeft = Math.max(0, barrierTimeLeft - dt);

    // Combo decay
    if (comboTimer > 0) {
      comboTimer -= dt;
      // PLAY: combo-window countdown bar tracks comboTimer directly (not comboPopupTimer,
      // which only governs the separate "Nx COMBO" popup text's own shorter pop-in life) —
      // it needs to keep shrinking for the bar's whole COMBO_WINDOW, not just the popup's brief flash.
      comboTimerBarEl.style.width = Math.max(0, (comboTimer / COMBO_WINDOW) * 100) + '%';
      if (comboTimer <= 0) {
        combo = 0;
        comboTimerBarWrapEl.style.opacity = '0';
      }
    }
    if (comboPopupTimer > 0) {
      comboPopupTimer -= dt;
      if (comboPopupTimer <= 0) comboPopupEl.style.opacity = '0';
    }

    // Capsules falling
    let anyHeartFalling = false;
    for (const c of capsules) {
      if (c.delay > 0) { c.delay = Math.max(0, c.delay-dt); continue; }
      if (c.gravity) {
        c.vy += c.gravity * dt;
        c.x += c.vx * dt;
        const margin = CAPSULE_W / 2;
        if (c.x < margin || c.x > W-margin) {
          c.x = clamp(c.x, margin, W-margin);
          c.vx *= -1;
        }
      }
      c.y += c.vy * dt;
      if (c.type === 'extralife') anyHeartFalling = true;
      for (const key of ACTIVE_KEYS) {
        if (c.caught) continue;
        const p = paddles[key];
        if (c.x + CAPSULE_W / 2 > p.x && c.x - CAPSULE_W / 2 < p.x + p.width &&
            c.y + CAPSULE_H / 2 > PADDLE_Y && c.y - CAPSULE_H / 2 < PADDLE_Y + PADDLE_H) {
          c.caught = true;
          if (holidayActive && CAPSULE_INFO[c.type].kind !== 'impediment') holidayGiftSparkles(c.x,c.y);
          applyCapsule(c.type, key);
          updateHud();
        }
      }
    }
    capsules = capsules.filter(c => !c.caught && c.y - CAPSULE_H / 2 < H);
    // Heartbeat tick synced to the Extra Life capsule's own heartbeat pulse cycle (see the
    // matching cyc math in draw()) — one soft tick per "lub", not per frame.
    if (anyHeartFalling) {
      const cycleIndex = Math.floor(levelTime / 1.1);
      if (cycleIndex !== lastHeartbeatCycleIndex) { lastHeartbeatCycleIndex = cycleIndex; sfx.heartbeatTick(); }
      // PLAY: Extra Life heartbeat visual sync — the Lives readout in the HUD pulses on the
      // exact same "lub-dub, then a rest" rhythm as the falling capsule itself (same cycle
      // math as the capsule's own pulse in draw()), so the connection between "that falling
      // heart" and "your actual life count" reads as one linked system rather than two
      // separate heartbeat-themed effects that happen to coincide.
      const cyc = levelTime % 1.1;
      let heartsPulse;
      if (cyc < 0.12) heartsPulse = 1 + 0.16 * Math.sin((cyc / 0.12) * Math.PI);
      else if (cyc >= 0.18 && cyc < 0.30) heartsPulse = 1 + 0.09 * Math.sin(((cyc - 0.18) / 0.12) * Math.PI);
      else heartsPulse = 1;
      heartsRowEl.style.transform = `scale(${heartsPulse.toFixed(3)})`;
    } else {
      lastHeartbeatCycleIndex = -1;
      if (heartsRowEl.style.transform !== '') heartsRowEl.style.transform = '';
    }

    // Projectiles
    for (const pr of projectiles) {
      const previousX = pr.x, previousY = pr.y;
      if (pr.birthT !== undefined) {
        // Rocket: quadratic ease-in from launch to cruise speed, mimicking the real
        // Tsiolkovsky-equation shape (thrust ~constant while propellant mass burns off,
        // so acceleration — and thus the speed curve — rises superlinearly, not linearly).
        pr.birthT += dt;
        const t = Math.min(1, pr.birthT / ROCKET_RAMP_TIME);
        pr.vy = -(ROCKET_LAUNCH_SPEED + (ROCKET_MAX_SPEED - ROCKET_LAUNCH_SPEED) * t * t);
        // VFX: engine trail — density/brightness scales with `t`, the same launch->cruise
        // ramp driving both the rocket's own speed curve and its flight-whoosh SFX filter
        // sweep (see startRocketFlightLoop), so the trail visibly "spools up" in sync with
        // what the player hears rather than being a flat sparse sputter for the whole flight.
        if (Math.random() < 0.55 + t * 0.4) {
          spawnParticles(pr.x, pr.y + 6, '#ffb35c', { count: 1, life: 0.28, speedMin: 4, speedMax: 18, gravity: -6, size: 2 + t * 1.5 });
          spawnParticles(pr.x, pr.y + 8, '#888', { kind: 'spark', count: 1, life: 0.4, speedMin: 2, speedMax: 12, gravity: -4, size: 3 });
        }
        // A dimmer, longer-lived smoke wisp layered in behind the bright embers above — the
        // embers alone read as sparse sputtering dots; this is what turns it into an actual
        // continuous trail hanging in the rocket's wake.
        if (Math.random() < 0.3 + t * 0.3) {
          spawnParticles(pr.x, pr.y + 8, 'rgba(180,180,190,0.35)', { count: 1, life: 0.5 + t * 0.3, speedMin: 3, speedMax: 14, gravity: -8, size: 3 + t * 2, drift: 12 });
        }
      }
      pr.y += pr.vy * dt;
      if (pr.snowball) {
        pr.x += pr.vx * dt;

        if (!reduceMotion && Math.random() < .18)
          spawnParticles(pr.x,pr.y+7,'#e5f7ff',{kind:'snow',count:1,life:.35,size:2,speedMin:2,speedMax:8});
      }
      if (pr.dead) continue;
      let hitBrick = null, hitTime = Infinity;
      for (const candidate of bricks) {
        if (!candidate.alive) continue;
        const t = projectileIntersectionTime(previousX, previousY, pr.x, pr.y, candidate);
        if (t !== null && t < hitTime) { hitTime = t; hitBrick = candidate; }
      }
      if (hitBrick) {
          const b = hitBrick;
          pr.x = previousX + (pr.x - previousX)*hitTime;
          pr.y = previousY + (pr.y - previousY)*hitTime;
          const wdef = WEAPON_DEFS[pr.weapon] || WEAPON_DEFS.cannon;
          if (pr.snowball && wdef.isRocket && !pr.snowCentre) {
            damageBrick(b, 1, {});
            spawnSnow(pr.x, pr.y, 4);
          } else if (wdef.isRocket) {
            // A rocket one-shots whatever it directly hits (no isSplash flag here — this IS
            // the direct hit, same as the TNT brick's own self-detonation) and then blasts
            // everything else in radius, same TNT-style area clear (see explodeAt), scaled by
            // the weapon's current tier.
            damageBrick(b, b.hp, { fire: !pr.snowball });
            if (pr.snowball) spawnSnow(pr.x, pr.y, 8);
            // Snowball upgrades add projectiles; their central burst keeps the base radius.
            const radiusIndex = pr.snowball ? 0 : weaponTierIndex(pr.weapon);
            explodeAt(b.x + b.w / 2, b.y + b.h / 2, wdef.blastRadius[radiusIndex], { snow: !!pr.snowball });
          } else {
            damageBrick(b, CANNON_DAMAGE, {});
          }
          impactFlashes.push({ x: pr.x, y: pr.y, life: 0.22, maxLife: 0.22, color: paddles[pr.owner].color });
          pr.dead = true;
      }
      if (pr.snowball && (pr.x < 0 || pr.x > W)) pr.dead = true;
    }
    // Stop any rocket's engine-whoosh loop before it's actually removed from the array below —
    // this is the ONE place every rocket's exit path funnels through (brick impact sets
    // pr.dead above; drifting off the top of the screen just fails the y > -20 filter without
    // ever setting pr.dead), so it's the one place that's guaranteed to catch all of them.
    for (const pr of projectiles) {
      if ((pr.dead || pr.y <= -20) && pr.flightSfx) { pr.flightSfx.stop(); pr.flightSfx = null; }
    }
    projectiles = projectiles.filter(pr => !pr.dead && pr.y > -20);

    // Let remaining bonuses fall before the results screen appears.
    // The ball is parked so waiting for a reward cannot cost a life.
    if (collectingFinalBonuses()) {
      if (ball.launched || ball.held) resetBall();
      return;
    }
    updateExtraBalls(dt);

    if (!ball.launched) {
      ball.x = centerBallX();
      ball.y = PADDLE_Y - BALL_R - 2;
    } else if (ball.held) {
      const p = paddles[ball.held];
      ball.x = p.x + p.width / 2 + ball.holdOffset;
      ball.y = PADDLE_Y - BALL_R - 6;
      ball.holdTimer += dt;
      if (ball.holdTimer >= HOLD_TIME) releaseHeldBall();
    } else {
      const br = ballRadius();
      const spdMult = ballSpeedMultiplier();
      stepBallThroughBricks(ball, ball.vx * dt * spdMult, ball.vy * dt * spdMult, br);
      pushBallTrail(ball.x, ball.y);

      // Walls
      if (ball.x - br < 0) { ball.x = br; ball.vx *= -1; markBankWall(ball, -1); spawnParticles(ball.x, ball.y, '#ffffff', { kind: 'spark', count: 3, life: 0.14, speedMin: 60, speedMax: 140 }); }
      if (ball.x + br > W) { ball.x = W - br; ball.vx *= -1; markBankWall(ball, 1); spawnParticles(ball.x, ball.y, '#ffffff', { kind: 'spark', count: 3, life: 0.14, speedMin: 60, speedMax: 140 }); }
      if (ball.y - br < 0) {
        ball.y = br;
        const v = rallyCeilingVelocity(ball.vx, ball.vy, ball.x, W);
        ball.vx = v.vx; ball.vy = v.vy;
        spawnParticles(ball.x, ball.y, '#ffffff', { kind: 'spark', count: 3, life: 0.14, speedMin: 60, speedMax: 140 });
      }

      // Paddles (either can hit it, anywhere along bottom)
      for (const key of ACTIVE_KEYS) {
        const p = paddles[key];
        if (ball.vy > 0 &&
            ball.y + br >= PADDLE_Y && ball.y + br <= PADDLE_Y + PADDLE_H + 10 &&
            ball.x >= p.x - br && ball.x <= p.x + p.width + br) {
          if (p.equippedWeapon === 'field' && weaponsOwned.field) {
            ball.held = key;
            ball.holdOffset = clamp(ball.x - (p.x + p.width / 2), -p.width / 2, p.width / 2);
            ball.holdTimer = 0;
            ball.vx = 0; ball.vy = 0;
            spawnParticles(ball.x, ball.y, WEAPON_DEFS.field.color);
            sfx.capsule();
          } else {
            const hitPos = (ball.x - (p.x + p.width / 2)) / (p.width / 2); // -1..1
            const angle = hitPos * (Math.PI / 3); // up to 60 degrees
            const spd = Math.hypot(ball.vx, ball.vy);
            ball.vx = Math.sin(angle) * spd;
            ball.vy = -Math.cos(angle) * spd;
            armBankReturn(ball);
            ball.y = PADDLE_Y - br - 1;
            spawnParticles(ball.x, ball.y, p.color);
            sfx.paddleHit(combo);
            recordCoopReturn(key, ball.lastCoopPaddle, gameMode);
            ball.lastCoopPaddle = key;
            // A quiet "assist" cue when the ball crosses from one co-op paddle to the other
            // without being lost in between — a little "nice save, your turn" between teammates.
            if (gameMode !== 'single' && lastPaddleHitKey && lastPaddleHitKey !== key) {
              sfx.paddleAssist();
              // PLAY: paddle-assist on-screen callout — the sfx cue alone is easy to miss or
              // not immediately connect to "the ball just crossed between us," especially the
              // first time it happens. A toast spells it out in words, but only for the first
              // few occurrences per run — once a co-op pair has seen it explained a couple of
              // times, repeating it on every single cross-paddle rally would just be noise.
              if (paddleAssistCalloutCount < PADDLE_ASSIST_CALLOUT_MAX) {
                paddleAssistCalloutCount++;
                showToast('Nice assist! Ball crossed paddles');
              }
            }
            lastPaddleHitKey = key;
            vibrate(8);
          }
        }
      }

      // Ball lost — a safety net barrier (if active) bounces it back instead
      if (barrierTimeLeft > 0 && ball.vy > 0 && ball.y + br >= BARRIER_Y) {
        ball.y = BARRIER_Y - br;
        ball.vy *= -1;
        ball.bankArmed = false; ball.bankSide = 0;
        spawnParticles(ball.x, BARRIER_Y, CAPSULE_INFO.netbarrier.color);
        sfx.paddleHit();
      } else if (ball.y - br > H) {
        // Bug fix: the tracked `ball` variable is really just "ball slot #0" — with multiball
        // active, a player watching two or three balls bounce doesn't perceive one of them as
        // special. Losing specifically that slot used to always cost a life and could even end
        // the run (MISSION FAILED) while other balls were still visibly in play, which read as
        // a flat-out miscalculation. Losing any *other* ball already costs nothing (see the
        // "isn't a life, just a blip" handling in updateExtraBalls above) — so if there's still
        // an extra ball around, promote it into the main slot and keep going the same way,
        // instead of ending the life/run out from under balls still on screen.
        if (extraBalls.length > 0) {
          spawnParticles(ball.x, H - 10, '#fff6c8');
          sfx.brickHit();
          const promoted = extraBalls.shift();
          ball.x = promoted.x; ball.y = promoted.y; ball.vx = promoted.vx; ball.vy = promoted.vy;
          ball.bankArmed = promoted.bankArmed || false; ball.bankSide = promoted.bankSide || 0;
          ball.launched = true; ball.held = null; ball.holdTimer = 0; ball.holdOffset = 0;
        } else {
          lives -= 1;
          if (holidayActive) holidayRunClean = false;
          levelStats.lifeLostThisLevel = true;
          sfx.lifeLost();
          if (lives === 1) lowLifeVignetteTime = LOW_LIFE_VIGNETTE_DURATION;
          // A11y: visible/announced equivalent to the audio-only lifeLost cue — see the matching
          // note at the asteroid-field death branch above.
          if (lives > 0) showToast(`Life lost — ${lives} remaining`, false);
          triggerShake(8, 0.35);
          updateHud();
          if (lives <= 0) {
            state = 'gameover';
            // Same fix as the asteroid-field death above: the updateHud() a few lines up ran
            // while state was still 'playing', so it left the meter visible — refresh it now
            // that state is 'gameover' so it actually hides.
            updateHud();
            showGameOver(holidayActive ? 'HOLIDAY RESCUE ENDED' : 'MISSION FAILED',
              holidayActive ? `Santa needs another try. Final score: ${score}` : `The fleet was destroyed. Final score: ${score}`);
          } else {
            resetBall();
          }
        }
      }

      if (ballStatus.explosiveCharges > 0) spawnFlameTrail(ball.x, ball.y);
    }

      // Check even if the ball is parked or held. A projectile can clear the last brick.
      if (state === 'playing' && bricks.every(b => !b.alive || b.type === 'wall') &&
          !collectingFinalBonuses()) {
        const clearedLevel = level;
        if (holidayActive) collectHolidayOrnament(clearedLevel);
        state = 'levelclear';
        announceSR(language === 'pl' ? `Ukończono poziom ${clearedLevel}` : `Sector ${clearedLevel} cleared`);
        // A brief light-sweep flash plays over the last live frame — since update()/draw()
        // decay and render it regardless of state, it's still visible (dimly, through the
        // semi-transparent results overlay) for its short life even after the state flip.
        levelClearFlash = { life: 0.5, maxLife: 0.5 };
        // A clean clear (no life lost this level) or one with at least one 5x-or-higher combo
        // earns the bigger, brassier fanfare instead of the standard jingle — the sting
        // reflects how well the level actually went, not just that it ended.
        const bigWin = !levelStats.lifeLostThisLevel || levelStats.comboTiers[5].count > 0;
        if (bigWin) sfx.levelClearBig(); else sfx.levelClear();
        combo = 0; comboTimer = 0;
        comboTimerBarWrapEl.style.opacity = '0';

        const elapsedSec = (performance.now() - levelStats.startTime) / 1000;
        const baseScoreGained = score - levelStats.startScore;
        const spawned = levelStats.impedimentsSpawned, caught = levelStats.impedimentsCaught;
        const diffMult = { easy: 1, medium: 1.25, hard: 1.5, veryhard: 2 }[difficulty] || 1;
        let dodgeBonus = 0, dodgeLabel = '';
        if (spawned === 0 || caught === 0) {
          dodgeBonus = Math.round(300 * diffMult);
          dodgeLabel = spawned === 0 ? 'no hazards appeared' : '100% avoided';
        } else {
          const avoidPct = (spawned - caught) / spawned;
          if (avoidPct >= 0.95) { dodgeBonus = Math.round(150 * diffMult); dodgeLabel = '95%+ avoided'; }
          else if (avoidPct >= 0.90) { dodgeBonus = Math.round(100 * diffMult); dodgeLabel = '90%+ avoided'; }
          else if (avoidPct >= 0.85) { dodgeBonus = Math.round(50 * diffMult); dodgeLabel = '85%+ avoided'; }
        }
        // No-life-lost bonus: a flat reward for clearing this sector without losing a life,
        // on top of whatever bricks/combos/dodging already earned.
        const lifeBonus = levelStats.lifeLostThisLevel ? 0 : 100;
        score += dodgeBonus + lifeBonus;
        const totalGained = baseScoreGained + dodgeBonus + lifeBonus;
        runStats.levelsCleared += 1;
        // Daily Challenge runs a fixed seed pinned to Medium difficulty (see levelSeed's
        // dailyChallengeActive branch) but otherwise writes into the exact same progress
        // record as a normal Medium run — recordLevelClear() used to run unconditionally here,
        // so Daily clears silently overwrote the player's real Medium best-time/best-score,
        // maxLevelCleared, and Level Select unlocks. Daily already has its own separate
        // leaderboard (see showGameOver's dailyChallengeActive branch) for "did I do well
        // today," so it doesn't need — and shouldn't touch — this per-mode progress store.
        const best = (dailyChallengeActive || holidayActive)
          ? { isNewBestTime: false, isNewBestScore: false, bestTime: undefined, bestScore: undefined }
          : recordLevelClear(clearedLevel, elapsedSec, totalGained);
        updateHud();
        refreshLevelSelectButton();
        const comboInfo = { base: levelStats.basePoints, bank: levelStats.bankPoints, tiers: levelStats.comboTiers };

        const nextStep = currentCampaignRules(clearedLevel).next;
        if (nextStep === 'gifts') {
          showLevelClear(elapsedSec, baseScoreGained, comboInfo, dodgeBonus, dodgeLabel, lifeBonus, best, tr('Catch gifts'), () => startSpaceshipStage());
        } else if (nextStep === 'shop') {
          showLevelClear(elapsedSec, baseScoreGained, comboInfo, dodgeBonus, dodgeLabel, lifeBonus, best, 'Visit workshop', () => openShop());
        } else if (nextStep === 'flight') {
          showLevelClear(elapsedSec, baseScoreGained, comboInfo, dodgeBonus, dodgeLabel, lifeBonus, best, 'Scramble Ships', () => {
            startSpaceshipStage();
          });
        } else {
          showLevelClear(elapsedSec, baseScoreGained, comboInfo, dodgeBonus, dodgeLabel, lifeBonus, best, 'Continue', () => {
            level += 1;
            buildLevel(level);
            state = 'playing';
            updateHud();
          });
        }
      }
  }

  // Clip the projectile's whole path against the brick, including frames where
  // a fast shot crosses its full height between updates.
  function projectileIntersectionTime(x0, y0, x1, y1, b) {
    let enter = 0, exit = 1;
    for (const [position, delta, low, high] of [
      [x0, x1-x0, b.x, b.x+b.w], [y0, y1-y0, b.y, b.y+b.h]
    ]) {
      if (delta === 0) { if (position < low || position > high) return null; continue; }
      let a = (low-position)/delta, z = (high-position)/delta;
      if (a > z) [a,z] = [z,a];
      enter = Math.max(enter,a); exit = Math.min(exit,z);
      if (enter > exit) return null;
    }
    return enter;
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
