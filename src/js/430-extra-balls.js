  // ---------- Extra balls (multiball) ----------
  function spawnExtraBalls(n) {
    // A ball held by Force Field is "launched" but has vx=vy=0 — fall back to the nominal
    // speed and a straight-up heading so extras don't spawn frozen in place.
    const moving = ball.launched && !ball.held && Math.hypot(ball.vx, ball.vy) > 1;
    const baseAngle = moving ? Math.atan2(ball.vx, -ball.vy) : 0;
    const spd = moving ? Math.hypot(ball.vx, ball.vy) : ball.speed;
    for (let i = 0; i < n; i++) {
      const offset = (i % 2 === 0 ? -1 : 1) * (0.35 + Math.random() * 0.2);
      const angle = baseAngle + offset;
      extraBalls.push({ x: ball.x, y: ball.y, vx: Math.sin(angle) * spd, vy: -Math.abs(Math.cos(angle) * spd) });
    }
    spawnParticles(ball.x, ball.y, CAPSULE_INFO.multiball.color); // extra burst so the split reads clearly
  }

  function updateExtraBalls(dt) {
    // Extra balls share the exact same status pool as the main ball (ballStatus), so any
    // perk affecting "the ball" — enlarge/shrink, slow/fast, phase, fireball — applies to
    // every ball on screen identically. This mirrors the main ball's collision block above.
    const br = ballRadius();
    const spdMult = ballSpeedMultiplier();
    for (const eb of extraBalls) {
      stepBallThroughBricks(eb, eb.vx * dt * spdMult, eb.vy * dt * spdMult, br);
      pushBallTrail(eb.x, eb.y);
      if (eb.x - br < 0) { eb.x = br; eb.vx *= -1; markBankWall(eb, -1); spawnParticles(eb.x, eb.y, '#ffffff', { kind: 'spark', count: 3, life: 0.14, speedMin: 60, speedMax: 140 }); }
      if (eb.x + br > W) { eb.x = W - br; eb.vx *= -1; markBankWall(eb, 1); spawnParticles(eb.x, eb.y, '#ffffff', { kind: 'spark', count: 3, life: 0.14, speedMin: 60, speedMax: 140 }); }
      if (eb.y - br < 0) {
        eb.y = br;
        const v = rallyCeilingVelocity(eb.vx, eb.vy, eb.x, W);
        eb.vx = v.vx; eb.vy = v.vy;
        spawnParticles(eb.x, eb.y, '#ffffff', { kind: 'spark', count: 3, life: 0.14, speedMin: 60, speedMax: 140 });
      }
      for (const key of ACTIVE_KEYS) {
        const p = paddles[key];
        if (eb.vy > 0 && eb.y + br >= PADDLE_Y && eb.y + br <= PADDLE_Y + PADDLE_H + 10 &&
            eb.x >= p.x - br && eb.x <= p.x + p.width + br) {
          const hitPos = (eb.x - (p.x + p.width / 2)) / (p.width / 2);
          const angle = hitPos * (Math.PI / 3);
          const spd = Math.hypot(eb.vx, eb.vy);
          eb.vx = Math.sin(angle) * spd;
          eb.vy = -Math.cos(angle) * spd;
          handleCoopPaddleReturn(eb, key);
          armBankReturn(eb);
          eb.y = PADDLE_Y - br - 1;
        }
      }
      // Safety net catches extra balls too, same as the main ball
      if (barrierTimeLeft > 0 && eb.vy > 0 && eb.y + br >= BARRIER_Y) {
        eb.y = BARRIER_Y - br;
        eb.vy *= -1;
        eb.bankArmed = false; eb.bankSide = 0;
        spawnParticles(eb.x, BARRIER_Y, CAPSULE_INFO.netbarrier.color);
      }
      if (ballStatus.explosiveCharges > 0) spawnFlameTrail(eb.x, eb.y);
    }
    const lost = extraBalls.filter(eb => eb.y - br >= H + 20);
    for (const eb of lost) spawnParticles(eb.x, H - 10, '#fff6c8');
    if (lost.length) sfx.brickHit(); // soft cue — losing a bonus ball isn't a life, just a blip
    extraBalls = extraBalls.filter(eb => eb.y - br < H + 20);
  }

