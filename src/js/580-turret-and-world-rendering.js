  // ---------- Turret rendering (Aug 2026 weapon redesign) ----------
  // Each owned weapon gets its own small mounted sprite instead of the old flat colored
  // rectangles — a metallic-gradient barrel with a recoil kick + muzzle flash on fire for
  // Single/Double Cannon, a wider hazard-striped tube with a bigger flare for the Rocket
  // Launcher, and Force Field keeps its translucent catch-arc (already a distinct enough
  // shape, just still shown only while it's the equipped weapon).
  function drawTurret(ctx, p) {
    const type = p.equippedWeapon;
    const def = WEAPON_DEFS[type];
    const cx = p.x + p.width / 2;
    // A small upward kick that decays alongside the fire-recoil timer, so every shot reads as
    // a little punch rather than the turret just sitting there while bullets silently appear.
    const kick = p.recoilTimer > 0 ? (p.recoilTimer / 0.12) * 3 : 0;

    if (def.isField) {
      const pulse = 0.45 + 0.25 * Math.sin(levelTime * 4);
      ctx.save();
      ctx.strokeStyle = def.color;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, PADDLE_Y, p.width / 2 + 6, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    function drawBarrel(bx, w, h, color) {
      ctx.save();
      const grad = ctx.createLinearGradient(bx - w / 2, 0, bx + w / 2, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0.15)');
      grad.addColorStop(0.35, color);
      grad.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = grad;
      roundRect(ctx, bx - w / 2, PADDLE_Y - h - kick, w, h, 2);
      ctx.fill();
      // A bright highlight strip down the near side reads as a metallic cylinder instead of a
      // flat block — this is the specific complaint the redesign is fixing.
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(bx - w / 2 + 1.5, PADDLE_Y - h - kick + 2, 1.5, h - 4);
      ctx.fillStyle = 'rgba(10,6,20,0.7)';
      ctx.fillRect(bx - w / 2, PADDLE_Y - h - kick, w, 2.5);
      ctx.restore();
      if (p.recoilTimer > 0) {
        const t = p.recoilTimer / 0.12;
        ctx.save();
        ctx.globalAlpha = t * 0.85;
        // VFX: tinted toward this barrel's own weapon color (Single Cannon vs Double Cannon
        // now flash distinctly) instead of the same fixed cream flash regardless of weapon.
        ctx.fillStyle = flashColorFor(color);
        ctx.beginPath();
        ctx.arc(bx, PADDLE_Y - h - kick - 2, 3 + t * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (holidayCannonCount(type)) {
      const count = holidayCannonCount(type);
      for (let i = 0; i < count; i++) {
        const bx = cx + (i - (count - 1) / 2) * 12;
        drawBarrel(bx, 8, 12, '#a4dbe8');
      }
    } else if (type === 'rocket' && holidayActive) {
      ctx.save();
      ctx.fillStyle = '#a4dbe8'; ctx.strokeStyle = '#e8ffff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx-10,PADDLE_Y-2); ctx.lineTo(cx-7,PADDLE_Y-15-kick);
      ctx.lineTo(cx+7,PADDLE_Y-15-kick); ctx.lineTo(cx+10,PADDLE_Y-2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#eafaff'; ctx.beginPath(); ctx.ellipse(cx,PADDLE_Y-15-kick,7,3,0,0,Math.PI*2); ctx.fill();
      if (p.fireCooldown > 0) {
        const ready = 1 - clamp(p.fireCooldown / def.cooldown[weaponTierIndex(type)],0,1);
        ctx.fillStyle = '#143743'; ctx.fillRect(cx-10,PADDLE_Y+PADDLE_H+1,20,3);
        ctx.fillStyle = '#a8f4dc'; ctx.fillRect(cx-10,PADDLE_Y+PADDLE_H+1,20*ready,3);
      }
      ctx.restore();
    } else if (type === 'rocket') {
      const w = 14, h = 14;
      ctx.save();
      const grad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0.15)');
      grad.addColorStop(0.35, def.color);
      grad.addColorStop(1, 'rgba(0,0,0,0.4)');
      ctx.fillStyle = grad;
      roundRect(ctx, cx - w / 2, PADDLE_Y - h - kick, w, h, 3);
      ctx.fill();
      // Diagonal warning-stripe band, clipped to the tube's rounded silhouette — the visual
      // shorthand for "heavy ordnance" that a plain rectangle never carried.
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, cx - w / 2, PADDLE_Y - h - kick, w, h, 3);
      ctx.clip();
      ctx.strokeStyle = 'rgba(20,14,8,0.55)';
      ctx.lineWidth = 3;
      for (let sx = -w; sx < w; sx += 6) {
        ctx.beginPath();
        ctx.moveTo(cx - w / 2 + sx, PADDLE_Y - kick);
        ctx.lineTo(cx - w / 2 + sx + h, PADDLE_Y - h - kick);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(10,6,20,0.75)';
      ctx.beginPath();
      ctx.arc(cx, PADDLE_Y - h - kick, w / 2 - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p.recoilTimer > 0) {
        const t = p.recoilTimer / 0.16;
        ctx.save();
        ctx.globalAlpha = t * 0.9;
        ctx.fillStyle = flashColorFor(def.color);
        ctx.beginPath();
        ctx.arc(cx, PADDLE_Y - h - kick - 3, 4 + t * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (type === 'doublecannon') {
      drawBarrel(cx - 14, 8, 12, def.color);
      drawBarrel(cx + 14, 8, 12, def.color);
    } else {
      drawBarrel(cx, 8, 12, def.color);
    }

    // Ammo readout — every weapon except Force Field draws from a real ammo pool now (Single
    // Cannon included, since it shares the Gun Ammo pool with Double Cannon). Reads the pool
    // via def.ammoPool rather than the weapon's own key — weaponAmmo is keyed by pool name
    // ('gun'/'rocket'), not by weapon type, so `weaponAmmo[type]` would silently read undefined
    // (this used to check the now-removed `def.infiniteAmmo` flag and printed "undefined" under
    // every turret as a result).
    if (def.ammoPool) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = scaledCanvasFont(9);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 3;
      ctx.fillText(String(weaponAmmo[weaponAmmoPool(p.equippedWeapon)]), cx, PADDLE_Y + PADDLE_H + 3);
      ctx.restore();
    }
  }

  function drawBreakout() {
    // Combo glow — a background edge wash that intensifies with the current combo tier and
    // fades as the combo window runs out, so a hot streak is felt continuously rather than
    // only via the transient "Xx COMBO" popup text. Shifts from gold toward red at the very
    // top of the scale. Drawn first (behind everything) so it never dims bricks/pickups.
    if (combo >= 3) {
      const intensity = Math.min(1, (combo - 2) / 8);
      const fade = comboTimer > 0 ? Math.min(1, comboTimer / 0.6) : 0;
      const alpha = intensity * fade * 0.3;
      if (alpha > 0.01) {
        ctx.save();
        const rgb = combo >= 10 ? '255,80,80' : '255,183,92';
        const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.75);
        grad.addColorStop(0, `rgba(${rgb},0)`);
        grad.addColorStop(1, `rgba(${rgb},${alpha.toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }


    const ledgeBoss = holidayActive && bricks.find(b => b.alive && b.isBoss);
    const fallenBoss = holidayActive && !reduceMotion && bricks.find(b => b.isBoss && !b.alive && b.victoryLife > 0);
    if (fallenBoss) drawGrinchDefeat(fallenBoss);
    if (ledgeBoss) drawLedgeGrinch(ledgeBoss, false);
    // Bricks
    for (const b of bricks) {
      if (!b.alive) continue;
      if (b === ledgeBoss) continue;
      drawBrickVisual(ctx, b, levelTime);
      if (holidayActive && b.type !== 'wall' && (b.spawnProgress == null || b.spawnProgress >= 1)) {
        drawHolidayBrickTrim(b); drawHolidayIceCracks(b);
        if (b.snowContents) drawSnowContentBrick(b);
      }
      if (b.isBoss) drawBossFeedback(ctx, b);
    }

    if (ledgeBoss) drawLedgeGrinch(ledgeBoss, true);
    // A fixed, labelled boss meter stays legible when bricks sit above the boss.
    const activeBoss = bricks.find(b => b.isBoss && (b.alive || b.victoryLife > 0));
    if (activeBoss && holidayActive) {
      drawWinterBossMeter(activeBoss);
    } else if (activeBoss) {
      const meterWidth = 180, meterX = (W-meterWidth)/2, meterY = 37;
      const ratio = clamp(activeBoss.hp / activeBoss.maxHp, 0, 1);
      ctx.save();
      ctx.fillStyle = 'rgba(8,19,31,.88)';
      roundRect(ctx, meterX-6, meterY-16, meterWidth+12, 27, 4); ctx.fill();
      ctx.fillStyle = '#e2eee8'; ctx.textAlign = 'center';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(activeBoss.bossNickname || 'BOSS', W/2, meterY-5);
      ctx.fillStyle = '#354852'; ctx.fillRect(meterX,meterY,meterWidth,6);
      ctx.fillStyle = ratio > .3 ? '#f5cb70' : '#f27969';
      ctx.fillRect(meterX,meterY,meterWidth*ratio,6);
      ctx.restore();
    }

    // PLAY: Conductor-chain preview highlight — a faint pulsing cyan outline around every
    // brick a live Conductor brick would zap right now (see previewZapChain), drawn on top
    // of the bricks themselves. Read-only: it changes nothing about how the chain actually
    // resolves, it just lets a player see ahead of time roughly how big a given Conductor's
    // chain would be before committing a shot to it. Skipped below CHAIN_MIN_ZAPPED, same
    // threshold zapChain itself uses to decide whether a chain "counts."
    for (const b of bricks) {
      if (!b.alive || b.type !== 'conductor') continue;
      const chainBricks = previewZapChain(b);
      if (chainBricks.length < CHAIN_MIN_ZAPPED) continue;
      const pulse = 0.3 + 0.18 * Math.sin(levelTime * 3);
      ctx.save();
      ctx.strokeStyle = `rgba(122,246,255,${pulse.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = '#7af6ff';
      ctx.shadowBlur = 6;
      for (const ob of [b, ...chainBricks]) {
        ctx.beginPath();
        roundRect(ctx, ob.x - 2, ob.y - 2, ob.w + 4, ob.h + 4, 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Capsules — a gentle pulse as they fall so they read as "alive" pickups, not debris
    for (const c of capsules) {
      if (c.frostOrigin && !reduceMotion) drawFrostTrail(c);
      if (c.delay > 0) continue;
      const info = CAPSULE_INFO[c.type];
      let pulse;
      if (c.type === 'extralife') {
        // A real heartbeat rhythm (lub-dub, then a rest) instead of the smooth bob every
        // other capsule uses — Extra Life is rare, so it earns a pickup that reads as
        // urgent/precious rather than blending in with the rest of the fall.
        const cyc = levelTime % 1.1;
        if (cyc < 0.12) pulse = 1 + 0.4 * Math.sin((cyc / 0.12) * Math.PI);
        else if (cyc >= 0.18 && cyc < 0.30) pulse = 1 + 0.22 * Math.sin(((cyc - 0.18) / 0.12) * Math.PI);
        else pulse = 1;
      } else {
        pulse = 1 + 0.08 * Math.sin(levelTime * 8 + c.x * 0.3);
      }
      // Heartbeat-glow pickup radius: as the Extra Life heart nears the paddle, a faint ring
      // expands outward in time with the same heartbeat cycle, drawing the eye toward it in
      // its last stretch of fall rather than only glowing once caught.
      if (c.type === 'extralife') {
        const proximity = clamp(1 - (PADDLE_Y - c.y) / 160, 0, 1);
        if (proximity > 0) {
          const cyc = levelTime % 1.1;
          const ringPhase = cyc < 0.42 ? cyc / 0.42 : 1;
          ctx.save();
          ctx.globalAlpha = proximity * (1 - ringPhase) * 0.6;
          ctx.strokeStyle = info.color;
          ctx.shadowColor = info.color;
          ctx.shadowBlur = 12;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(c.x, c.y, CAPSULE_H * 0.6 + ringPhase * (10 + proximity * 14), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(pulse, pulse);
      const pickupColor = holidayActive && c.type === 'ammoRocket' ? '#9fe6ff' : info.color;
      ctx.shadowColor = pickupColor;
      ctx.shadowBlur = c.type === 'extralife' ? 18 : 10;
      ctx.fillStyle = pickupColor;
      roundRect(ctx, -CAPSULE_W / 2, -CAPSULE_H / 2, CAPSULE_W, CAPSULE_H, 6);
      ctx.fill();
      if (info.kind === 'impediment') {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = '#160e2e';
        ctx.lineWidth = 2;
        roundRect(ctx, -CAPSULE_W / 2, -CAPSULE_H / 2, CAPSULE_W, CAPSULE_H, 6);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#160e2e';
      ctx.strokeStyle = '#160e2e';
      if (!drawCapsuleIcon(ctx, c.type)) {
        ctx.font = scaledCanvasFont(13);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(info.label, 0, 1);
      }
      if (holidayActive) drawHolidayPickupTrim(ctx, c.type, info.color);
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';

    // Projectiles
    for (const pr of projectiles) {
      const col = paddles[pr.owner].color;
      if (pr.snowball) {
        ctx.save(); ctx.shadowColor = '#91e5ff'; ctx.shadowBlur = 7;
        ctx.fillStyle = '#e8faff'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 6, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pr.x-2,pr.y-2,2,0,Math.PI*2); ctx.fill(); ctx.restore();
      } else if (pr.birthT !== undefined) {
        // Rocket sprite: nose cone + body + fins + a flame that stretches with current speed,
        // so a slow liftoff visibly looks sluggish and the later burn looks like it's really moving.
        const speed = -pr.vy;
        const flameLen = 10 + 22 * Math.min(1, speed / ROCKET_MAX_SPEED);
        ctx.save();
        ctx.translate(pr.x, pr.y);
        // Flame (drawn first, behind the body)
        const flameGrad = ctx.createLinearGradient(0, 8, 0, 8 + flameLen);
        flameGrad.addColorStop(0, '#fff3c4');
        flameGrad.addColorStop(0.4, '#ff9c3c');
        flameGrad.addColorStop(1, 'rgba(255,92,60,0)');
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(-4, 8);
        ctx.lineTo(4, 8);
        ctx.lineTo(0, 8 + flameLen);
        ctx.closePath();
        ctx.fill();
        // Body
        ctx.shadowColor = WEAPON_DEFS.rocket.color;
        ctx.shadowBlur = 7;
        ctx.fillStyle = '#d8d4cc';
        ctx.beginPath();
        ctx.moveTo(0, -12);          // nose tip
        ctx.lineTo(4, -3);
        ctx.lineTo(4, 8);
        ctx.lineTo(-4, 8);
        ctx.lineTo(-4, -3);
        ctx.closePath();
        ctx.fill();
        // Nose cone accent
        ctx.fillStyle = WEAPON_DEFS.rocket.color;
        ctx.beginPath();
        ctx.moveTo(0, -12); ctx.lineTo(3, -4); ctx.lineTo(-3, -4);
        ctx.closePath();
        ctx.fill();
        // Fins
        ctx.fillStyle = '#8a8578';
        ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(-9, 9); ctx.lineTo(-4, 8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(9, 9); ctx.lineTo(4, 8); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pr.x, pr.y - 8);
        ctx.lineTo(pr.x, pr.y + 8);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Barrier (safety net)
    if (barrierTimeLeft > 0) {
      ctx.save();
      ctx.strokeStyle = CAPSULE_INFO.netbarrier.color;
      ctx.globalAlpha = Math.min(1, barrierTimeLeft / 2);
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(0, BARRIER_Y);
      ctx.lineTo(W, BARRIER_Y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Paddles
    for (const key of ACTIVE_KEYS) {
      const p = paddles[key];

      // A soft pulsing aura around the paddle whenever any buff/hazard is active, so you
      // can tell "something's up" at a glance without reading the badge row above it.
      const hasBonus = p.status.wide > 0 || p.status.quick > 0;
      const hasHazard = (!holidayActive && p.status.freeze > 0) || p.status.shrink > 0 || p.status.slow > 0;
      if (hasBonus || hasHazard) {
        // Solid ring = bonus, dashed ring = hazard — a shape cue (matching the capsule
        // convention) so this reads correctly for red/green colorblind players too, not just
        // via the green/red aura color. hasBonus/hasHazard aren't mutually exclusive (e.g.
        // Wide Paddle + Frozen Paddle at once), and used to be drawn as a single ring whose
        // color always followed hasBonus while its dash pattern always followed hasHazard —
        // so "both active" rendered as a dashed GREEN ring, contradicting the convention this
        // comment claims. Draw one ring per active category instead, so both stay legible.
        const pulse = 0.35 + 0.25 * Math.sin(levelTime * 5);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 3;
        if (hasBonus) {
          ctx.strokeStyle = '#8cff9a';
          ctx.setLineDash([]);
          roundRect(ctx, p.x - 3, PADDLE_Y - 3, p.width + 6, PADDLE_H + 6, 8);
          ctx.stroke();
        }
        if (hasHazard) {
          // Offset a bit further out when both rings are showing so the solid bonus ring and
          // the dashed hazard ring don't draw exactly on top of each other.
          const off = hasBonus ? 6 : 3;
          ctx.strokeStyle = '#ff5c6c';
          ctx.setLineDash([5, 4]);
          roundRect(ctx, p.x - off, PADDLE_Y - off, p.width + off * 2, PADDLE_H + off * 2, 8);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
      }

      ctx.save();
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = 8;
      const hull = ctx.createLinearGradient(0, PADDLE_Y, 0, PADDLE_Y + PADDLE_H);
      hull.addColorStop(0, holidayActive ? '#ffb2a1' : '#d7e8df');
      hull.addColorStop(0.28, p.status.freeze > 0 ? '#8fd8ff' : holidayActive ? '#cf253c' : p.color);
      hull.addColorStop(0.75, holidayActive ? '#9c1830' : '#3c6570');
      hull.addColorStop(1, holidayActive ? '#55162a' : '#1a303e');
      ctx.fillStyle = hull;
      roundRect(ctx, p.x, PADDLE_Y, p.width, PADDLE_H, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#18333f';
      for (const x of [p.x + 7, p.x + p.width - 11]) {
        ctx.fillRect(x, PADDLE_Y + 4, 4, PADDLE_H - 8);
      }
      ctx.strokeStyle = 'rgba(220,245,230,.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x + 14, PADDLE_Y + 3);
      ctx.lineTo(p.x + p.width - 14, PADDLE_Y + 3);
      ctx.stroke();
      // Unlockable cosmetic skin: a thin racing-stripe band in the skin's theme color down
      // the middle of the paddle — purely decorative, doesn't change gameplay at all.
      if (selectedSkin !== 'default' && COSMETIC_DEFS[selectedSkin]) {
        ctx.fillStyle = COSMETIC_DEFS[selectedSkin].color;
        ctx.fillRect(p.x + 3, PADDLE_Y + PADDLE_H / 2 - 1.5, p.width - 6, 3);
      }
      // Colorblind aid: label which paddle is which directly on it — only meaningful in
      // Co-op, where red/green is the only thing telling the two paddles apart.
      if (colorblindMode && gameMode !== 'single') {
        ctx.fillStyle = '#160e2e';
        ctx.font = scaledCanvasFont(10);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(key === 'red' ? 'R' : 'G', p.x + p.width / 2, PADDLE_Y + PADDLE_H / 2 + 1);
      }
      ctx.restore();

      // The equipped weapon is always mounted on the paddle now (there's always one — Single
      // Cannon at minimum), rather than only appearing while a temporary pickup was active.
      if (holidayActive) drawHolidayPaddleRider(p, key);
      drawTurret(ctx, p);

      // Status-effect badges above the paddle: labeled circles with a depleting ring
      // showing time remaining, so it's clear these are timed effects, not permanent.
      const activeStatuses = [];
      if (p.status.wide > 0) activeStatuses.push({ info: CAPSULE_INFO.widepaddle, pct: p.status.wide / PERK_DURATION });
      if (p.status.quick > 0) activeStatuses.push({ info: CAPSULE_INFO.quickpaddle, pct: p.status.quick / PERK_DURATION });
      if (p.status.freeze > 0) activeStatuses.push({ info: CAPSULE_INFO.freezepaddle, pct: p.status.freeze / 0.5 });
      if (p.status.shrink > 0) activeStatuses.push({ info: CAPSULE_INFO.shrinkpaddle, pct: p.status.shrink / IMPEDIMENT_DURATION });
      if (p.status.slow > 0) activeStatuses.push({ info: CAPSULE_INFO.slowpaddle, pct: p.status.slow / IMPEDIMENT_DURATION });
      drawStatusBadgeRow(activeStatuses, p.x + p.width / 2, PADDLE_Y - 34);
    }

    // Ball-status badges: same treatment as the paddle ones above, but for effects that live
    // on ballStatus (shared by every ball in play, not owned by either paddle) — these used to
    // have a live dt countdown with no on-screen representation of it at all, so a Big Ball or
    // Phase Ball buff (or a Hyper/Tiny Ball hazard) would just end with no warning. Drawn once,
    // centered over the whole field rather than duplicated per paddle, since there's only one
    // shared timer even in Co-op.
    const ballStatuses = [];
    if (ballStatus.big > 0) ballStatuses.push({ info: CAPSULE_INFO.bigball, pct: ballStatus.big / PERK_DURATION });
    if (ballStatus.small > 0) ballStatuses.push({ info: CAPSULE_INFO.smallball, pct: ballStatus.small / IMPEDIMENT_DURATION });
    if (ballStatus.slow > 0) ballStatuses.push({ info: CAPSULE_INFO.slowball, pct: ballStatus.slow / PERK_DURATION });
    if (ballStatus.fast > 0) ballStatuses.push({ info: CAPSULE_INFO.fastball, pct: ballStatus.fast / IMPEDIMENT_DURATION });
    if (ballStatus.phase > 0) ballStatuses.push({ info: CAPSULE_INFO.phaseball, pct: ballStatus.phase / PERK_DURATION });
    // A row higher than the per-paddle badges (-54 vs. their -34) rather than the same height:
    // in Single mode the one paddle can sit anywhere, including dead center under this row, so
    // stacking them vertically keeps the two badge rows from ever overlapping.
    drawStatusBadgeRow(ballStatuses, W / 2, PADDLE_Y - 54);

    const br = ballRadius();
    if (state === 'playing' && ball.launched) {
      drawLandingGuide(ball, br);
      for (const eb of extraBalls.slice(0, 3)) drawLandingGuide(eb, br);
    }

    // A fading streak behind the ball(s) while a fast/slow status is active — red-hot for
    // Hyper Ball, cool blue for Slow Ball — drawn before the ball itself so the ball sits on
    // top of its own trail.
    for (const t of ballTrail) {
      const a = Math.max(0, t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = a * (t.cosmeticColor ? 0.3 : 0.45);
      ctx.fillStyle = t.cosmeticColor || (t.fast ? '#ff3c3c' : '#a8b0ff');
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(t.x, t.y, br * (0.35 + a * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Ball (with tether line if held by the force field)
    if (holidayActive && state === 'playing') {
      for (const b of [ball, ...extraBalls.slice(0, 4)]) drawHolidayBallTail(b, br);
    }
    if (!holidayActive && state === 'playing' && ball.launched && !reduceMotion &&
        ballStatus.fast <= 0 && ballStatus.slow <= 0) {
      for (const b of [ball, ...extraBalls.slice(0, 4)]) {
        const speed = Math.hypot(b.vx, b.vy);
        if (b.held || speed < 1) continue;
        const tx = b.x - b.vx / speed * 20, ty = b.y - b.vy / speed * 20;
        const tail = ctx.createLinearGradient(tx, ty, b.x, b.y);
        tail.addColorStop(0, 'rgba(125,223,204,0)'); tail.addColorStop(1, 'rgba(125,223,204,.65)');
        ctx.save(); ctx.strokeStyle = tail; ctx.lineWidth = br * 0.65; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
      }
    }
    if (ball.held) {
      const p = paddles[ball.held];
      ctx.save();
      ctx.strokeStyle = WEAPON_DEFS.field.color;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(p.x + p.width / 2, PADDLE_Y);
      ctx.stroke();
      ctx.restore();
      // VFX: Force Field catch shimmer — the catch itself already gets a one-time particle
      // burst (see applyCapsule-style spot in the paddle-collision handling above) and the
      // tether line just drawn is a static hint, but nothing previously showed "the field is
      // actively holding it" for the whole hold duration — easy to miss exactly when that
      // duration now varies by tier. A containment ring, in the field's own color, pulsing
      // gently for as long as the ball stays held.
      ctx.save();
      // MOBILE/A11y: reduceMotion holds the ring at its resting midpoint instead of letting it
      // continuously pulse — it stays visible (still shows "the field is holding this ball"),
      // it just stops animating for the whole hold duration.
      const shimmer = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() / 180);
      ctx.globalAlpha = 0.35 + shimmer * 0.35;
      ctx.strokeStyle = WEAPON_DEFS.field.color;
      ctx.shadowColor = WEAPON_DEFS.field.color;
      ctx.shadowBlur = 8 + shimmer * 6;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, br + 5 + shimmer * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawBall(ball.x, ball.y, br, false);

    // Extra balls (multiball) — same radius and status visuals as the main ball, since they
    // share the same ballStatus pool (big/small, phase, fireball all apply identically).
    for (const eb of extraBalls) {
      drawBall(eb.x, eb.y, br, true);
    }

    if (state === 'playing' && !ball.launched) {
      const aim = rallyLaunchVelocity(centerBallX(), W, 1);
      ctx.save();
      ctx.globalAlpha = collectingFinalBonuses() ? 0 : 1;
      ctx.strokeStyle = 'rgba(136,230,211,.7)'; ctx.lineWidth = 2; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(ball.x + aim.vx * 12, ball.y + aim.vy * 12);
      ctx.lineTo(ball.x + aim.vx * 65, ball.y + aim.vy * 65); ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = scaledCanvasFont(14, '');
      ctx.textBaseline = 'middle';
      const hintY = PADDLE_Y - 46;
      if (collectingFinalBonuses() || isTouchDevice) {
        ctx.textAlign = 'center';
        ctx.fillText(tr(collectingFinalBonuses() ? 'Catch the remaining bonuses!' : 'Move to aim · FIRE to launch'), W / 2, hintY);
      } else {
        const prefix = language === 'pl' ? 'Ustaw paletkę · ' : 'Move to aim · ';
        const key = tr(keyDisplayName(keymap.fire));
        const suffix = language === 'pl' ? ' uruchamia piłkę' : ' launches the ball';
        const keyWidth = ctx.measureText(key).width + 12;
        let x = (W - ctx.measureText(prefix).width - keyWidth - ctx.measureText(suffix).width) / 2;
        ctx.textAlign = 'left'; ctx.fillText(prefix, x, hintY); x += ctx.measureText(prefix).width;
        ctx.fillStyle = '#193744'; ctx.strokeStyle = '#70969a'; ctx.lineWidth = 1;
        ctx.beginPath(); roundRect(ctx, x, hintY - 10, keyWidth, 20, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e0eee9'; ctx.fillText(key, x + 6, hintY); x += keyWidth;
        ctx.fillText(suffix, x, hintY);
      }
      ctx.restore();
    }

    // Weapon impact flashes — a quick bright ring where a Cannon/Field shot connects
    for (const f of impactFlashes) {
      const p = 1 - f.life / f.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife) * (reduceFlash ? 0.4 : 1);
      ctx.strokeStyle = f.color;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = reduceFlash ? 4 : 10;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 4 + p * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sector transition card — a brief "SECTOR n" banner as a level begins
    if (sectorCard) {
      const p = 1 - sectorCard.life / sectorCard.maxLife;
      const slide = p < 0.12 ? p / 0.12 : (p > 0.65 ? (1 - p) / 0.35 : 1);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, slide));
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(4,1,10,0.55)';
      ctx.fillRect(0, H / 2 - (holidayActive ? 36 : 34), W, holidayActive ? 76 : 68);
      ctx.fillStyle = sectorCard.boss ? '#ff8c5c' : '#cba8ff';
      ctx.shadowColor = sectorCard.boss ? '#ff6a3c' : '#7a4bff';
      ctx.shadowBlur = 16;
      ctx.font = 'bold 30px Segoe UI, Arial';
      const cardTitle = holidayActive ? holidayName(sectorCard.level) :
        (sectorCard.boss ? `⚠ SECTOR ${sectorCard.level} — BOSS ⚠` : `SECTOR ${sectorCard.level}`);
      ctx.fillText(holidayActive ? cardTitle : tr(cardTitle), W / 2, H / 2 + (holidayActive || sectorCard.boss && sectorCard.bossNickname ? 3 : 10));
      // FUN: boss brick nickname — a small subtitle naming this level's boss brick, giving
      // the recurring encounter a bit of character/memorability beyond just "the tanky one."
      if (holidayActive || sectorCard.boss && sectorCard.bossNickname) {
        ctx.font = scaledCanvasFont(13, '');
        ctx.fillStyle = '#ffd9a0';
        ctx.shadowBlur = 8;
        ctx.fillText(holidayActive ? holidayJoke(sectorCard.level) : `"${sectorCard.bossNickname}"`, W / 2, H / 2 + 27);
      }
      ctx.restore();
    }
  }

