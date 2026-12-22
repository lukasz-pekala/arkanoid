  // ---------- Explosive ball / explosive-brick splash damage ----------
  function explodeAt(cx, cy, radius, opts) {
    opts = opts || {};
    triggerShake(6, 0.2);
    // GFX: Fireball-from-ball blasts (opts.fromBall) keep the original hot orange/red "fire"
    // palette; everything else — TNT bricks, Rocket impacts, cluster-bomb sympathetic
    // blasts — gets a cooler yellow-white "high-explosive" palette instead, so a fireball
    // detonation and a TNT brick going off no longer look pixel-identical. opts.fromBall was
    // already the exact signal distinguishing these (previously only used to gate the
    // Cluster Bombs synergy below, never the color).
    const isFire = !!opts.fromBall;
    const pMain = opts.snow ? '#d9f6ff' : isFire ? '#ff6a3c' : '#ffe066';
    const pSpark = opts.snow ? '#8bdcff' : isFire ? '#ffd76a' : '#fff6c8';
    const pEmber = opts.snow ? '#ffffff' : isFire ? '#fff6c8' : '#ffffff';
    const pRim = opts.snow ? '#bcefff' : isFire ? '#ff9c4c' : '#ffdb70';
    const ringStroke = opts.snow ? '#9feaff' : isFire ? '#ffb35c' : '#ffe066';
    const ringShadow = opts.snow ? '#d7f8ff' : isFire ? '#ff6a3c' : '#fff2a8';
    // Layered fire burst: a soft warm glow, a ring of bright sparks, and a puff of smoky
    // embers — reads more like a fireball detonation than a flat single-color pop. Both the
    // particle spread and the shockwave ring are scaled to `radius` so a tier-3 blast reads
    // as visibly bigger than a tier-1 one, not just "more bricks happened to die".
    // ~1.36 at the smallest real blast (TNT brick / Fireball-from-ball, both radius 95) up to
    // ~2.14 at Rocket's max tier (radius 150, see WEAPON_DEFS.rocket.blastRadius) — this
    // comment used to say "1.0 at base tier, up to ~1.7 at max," which predates a balance pass
    // that bumped those radii up; the /70 divisor itself is unchanged; only the comment was
    // stale.
    const rScale = radius / 70;
    spawnParticles(cx, cy, pMain, { count: Math.round(14 * rScale), life: 0.4, speedMin: 30, speedMax: radius * 1.9, size: 4 });
    spawnParticles(cx, cy, pSpark, { kind: 'spark', count: Math.round(10 * rScale), life: 0.32, speedMin: radius * 1.4, speedMax: radius * 3.2 });
    spawnParticles(cx, cy, pEmber, { count: Math.round(6 * rScale), life: 0.25, speedMin: 10, speedMax: 50, gravity: -60, size: 2 });
    // A second, dimmer ring of embers riding right along the true boundary, so the blast
    // radius reads as a hard edge even after the shockwave ring itself has faded.
    spawnParticles(cx, cy, pRim, { kind: 'spark', count: Math.round(16 * rScale), life: 0.45, speedMin: radius * 2.1, speedMax: radius * 2.3, size: 2 });
    // VFX: heat shimmer — a handful of large, soft, low-opacity warm particles that drift
    // slowly upward and waver side to side (the `drift` option) rather than blasting outward
    // like everything else above. Canvas 2D can't do a true refraction distortion cheaply, so
    // this leans on the existing particle system for a convincing stand-in: a lingering haze
    // rising off the just-detonated spot, distinct from the fast sparks/embers that are gone
    // in a quarter second.
    spawnParticles(cx, cy, opts.snow ? 'rgba(190,235,255,0.16)' : isFire ? 'rgba(255,150,90,0.16)' : 'rgba(255,225,150,0.14)', {
      count: Math.round(4 * rScale), life: 0.6 + Math.random() * 0.25, speedMin: 4, speedMax: 16,
      gravity: -34, size: 10 + radius * 0.06, drift: 18
    });
    // An expanding shockwave ring, drawn out to exactly `radius`, so the blast area reads as
    // a clear boundary rather than something the player has to infer from where bricks
    // happened to die.
    explosionRings.push({ x: cx, y: cy, maxR: radius, life: 0.35, maxLife: 0.35, stroke: ringStroke, shadow: ringShadow });
    let caught = 0;
    for (const ob of bricks) {
      if (!ob.alive) continue;
      const bx = ob.x + ob.w / 2, by = ob.y + ob.h / 2;
      if (bx === cx && by === cy) continue; // the directly-hit brick is handled by the caller
      if (Math.hypot(bx - cx, by - cy) <= radius) {
        // Any brick the blast can actually destroy goes immediately, rather than just
        // chipping it — a fireball's whole appeal is clearing a pocket of bricks in one hit,
        // and a radius that only dents things undersells it. (Metal stays splash-immune,
        // per its existing "isSplash" special case below.)
        damageBrick(ob, ob.hp, { isSplash: true, fire: !opts.snow });
        // Only count bricks the blast actually destroyed — damageBrick returns early (no
        // death) for Wall (always indestructible) and splash-immune Metal, so `caught` used to
        // include those too even though they visibly shrugged the blast off. That inflated the
        // "big blast" sfx/shake/chromatic-aberration threshold and the haptic pulse count below.
        if (!ob.alive) caught++;
      }
    }
    // A bigger blast gets a bigger, longer boom — scaled by how many bricks it actually
    // caught (not just the radius parameter), so a lucky wide hit sounds as big as it looks.
    if (opts.snow) sfx.winterIce();
    else if (caught >= 4) { sfx.explosionBig(); bigKillPulseTime = BIG_KILL_PULSE_DURATION; chromaticAberrationTime = CHROMATIC_ABERRATION_DURATION; } else sfx.explosion();
    hapticForKill(caught + 1); // +1 for the brick that was directly hit (not counted in `caught`)

    // Power-up synergy — Fireball + Multiball: with extra balls in play, a fireball hit
    // doesn't just detonate once, it also seeds a couple of smaller sympathetic "cluster"
    // blasts nearby, since a screen full of balls each carrying charges is exactly the
    // moment a cluster-bomb effect reads as earned rather than random.
    if (opts.fromBall && extraBalls.length > 0 && radius > 20) {
      unlockAchievement('clusterBombs', 'Cluster Bombs! (Fireball + Multiball)');
      const clusterCount = Math.min(2, extraBalls.length);
      for (let i = 0; i < clusterCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = radius * (0.6 + Math.random() * 0.5);
        explodeAt(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, radius * 0.6, {});
      }
    }
  }

  // A phase-ball doesn't chip a brick the way a normal hit does — it blows straight through,
  // so it destroys whatever it touches outright. Score reflects the brick's full remaining
  // HP rather than a flat per-hit amount: a `(hp - 1) * 10` bonus stacked on top of the
  // normal `damageBrick` kill (which itself adds the flat +10 hit score plus the combo-kill
  // bonus), so tougher bricks are worth proportionally more when phased through. Routing
  // through damageBrick's own death branch means TNT chain-detonation, Conductor zap-chains,
  // and Gold/Metal/Frozen death VFX all still fire exactly as they would from any other kill.
  function phaseDestroyBrick(b) {
    const bonus = b.isBoss ? 0 : (b.hp - 1) * 10;
    if (bonus > 0) score += bonus;
    damageBrick(b, b.hp, {});
  }

  // Shared brick-collision resolver for any ball (main ball or an extra ball). Moves the ball
  // through its full-frame displacement in small sub-steps instead of one big jump, checking
  // for brick overlap after each sub-step — at high levels/speeds a single frame's movement
  // can exceed a brick's height (and comfortably exceed the narrow gap between bricks), which
  // let the ball tunnel through a brick, or even a whole gap narrower than its own radius,
  // without ever registering a collision. Sub-stepping catches it at every ~10px instead.
  // On a bounce we also push the ball back out of the brick's bounds by the overlap amount —
  // previously only wall/paddle collisions repositioned the ball, so a brick collision could
  // leave the ball's edge still embedded in the brick for a frame or two (and, worst case
  // with an Enlarge Ball capsule inside a tight passage, stuck oscillating without ever fully
  // clearing it). Phasing balls skip both the bounce and the push-out and instead destroy
  // every brick they pass through across the sub-steps, via phaseDestroyBrick.
  function stepBallThroughBricks(ballLike, dx, dy, br) {
    const dist = Math.hypot(dx, dy);
    const STEP = 10; // px per sub-step — smaller than a brick and than the inter-brick gap
    const steps = Math.max(1, Math.min(12, Math.ceil(dist / STEP)));
    const stepX = dx / steps, stepY = dy / steps;
    for (let s = 0; s < steps; s++) {
      ballLike.x += stepX;
      ballLike.y += stepY;
      for (const b of bricks) {
        if (!b.alive) continue;
        if (ballLike.x + br > b.x && ballLike.x - br < b.x + b.w &&
            ballLike.y + br > b.y && ballLike.y - br < b.y + b.h) {
          const phasing = ballStatus.phase > 0 && b.type !== 'wall';
          const overlapX = Math.min(ballLike.x + br - b.x, b.x + b.w - (ballLike.x - br));
          const overlapY = Math.min(ballLike.y + br - b.y, b.y + b.h - (ballLike.y - br));
          if (!phasing) {
            if (overlapX < overlapY) {
              ballLike.vx *= -1;
              ballLike.x += ballLike.x < b.x + b.w / 2 ? -overlapX : overlapX;
            } else {
              ballLike.vy *= -1;
              ballLike.y += ballLike.y < b.y + b.h / 2 ? -overlapY : overlapY;
            }
            // A tiny spark on every bounce, not just ones that break the brick — keeps hit
            // feel consistent on wall-type bricks and on hits absorbed by hitCooldown.
            spawnParticles(ballLike.x, ballLike.y, '#ffffff', { kind: 'spark', count: 3, life: 0.14, speedMin: 60, speedMax: 140 });
          }
          // A phasing ball can stay overlapped with the same brick across several sub-steps
          // (or several frames) while it drifts through — without this, that single pass
          // would register as several hits. One hit per encounter.
          if (b.hitCooldown <= 0) {
            b.hitCooldown = 0.15;
            claimBankReturn(ballLike, b);
            if (phasing) {
              phaseDestroyBrick(b);
            } else {
              damageBrick(b, 1, { fire: ballStatus.explosiveCharges > 0 });
              if (ballStatus.explosiveCharges > 0 && b.type !== 'wall') {
                ballStatus.explosiveCharges -= 1;
                explodeAt(b.x + b.w / 2, b.y + b.h / 2, 95, { fromBall: true });
              }
            }
          }
          if (!phasing) break; // stop scanning bricks this sub-step once we've bounced off one
        }
      }
    }
  }

