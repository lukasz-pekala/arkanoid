  //@include pure/rally.js
  const bankEffects = [];
  const hullRipples = [];
  let salvageIdle = 0, salvageBeacon = false;
  function resetSalvageBeacon() { salvageIdle = 0; salvageBeacon = false; }
  function updateSalvageBeacon(dt) {
    salvageIdle += dt;
    if (salvageBeacon || salvageIdle < 8) return;
    const remaining = bricks.filter(b => b.alive && b.type !== 'wall');
    if (remaining.length > 0 && remaining.length <= 3) {
      salvageBeacon = true;
      sfx.salvageBeacon();
      const burstCanHelp = specialMeter >= SPECIAL_METER_MAX && remaining.some(b => b.type !== 'metal' && !b.isBoss);
      showToast(burstCanHelp
        ? tr('Targets highlighted. Move under the ball to preview its bounce, or use your burst.')
        : tr('Targets highlighted. Move under the ball to preview its bounce.'), false, null, 4000);
    }
  }
  function drawSalvageBeacon() {
    if (!salvageBeacon || state !== 'playing') return;
    ctx.save();
    ctx.strokeStyle = '#9ee8d5'; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.8;
    ctx.setLineDash([5, 4]);
    for (const b of bricks) {
      if (!b.alive || b.type === 'wall') continue;
      roundRect(ctx, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 6);
      ctx.stroke();
    }
    ctx.restore();
  }
  function spawnHullRipple(x, y, color, major) {
    if (hullRipples.length >= 24) hullRipples.shift();
    const life = major ? 0.3 : 0.17;
    hullRipples.push({ x, y, color, major, life, maxLife: life });
  }
  function drawHullRipples() {
    for (const r of hullRipples) {
      const p = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = r.life / r.maxLife * (reduceFlash ? 0.4 : 0.8);
      ctx.strokeStyle = r.color; ctx.lineWidth = r.major ? 2 : 1;
      const spread = reduceMotion ? 0 : p * (r.major ? 18 : 8);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        ctx.moveTo(r.x + (10 + spread) * Math.cos(a + 0.14), r.y + (4 + spread * 0.35) * Math.sin(a + 0.14));
        ctx.ellipse(r.x, r.y, 10 + spread, 4 + spread * 0.35, 0, a + 0.14, a + 1.15);
      }
      ctx.stroke(); ctx.restore();
    }
  }
  function armBankReturn(ballLike) {
    ballLike.bankArmed = true;
    ballLike.bankSide = 0;
    showBankGuideOnce();
  }
  function markBankWall(ballLike, side) {
    if (!ballLike.bankArmed || ballLike.bankSide) return;
    ballLike.bankSide = side;
    bankEffects.push({ x: ballLike.x, y: ballLike.y, life: 0.28, maxLife: 0.28, side });
    if (bankEffects.length > 12) bankEffects.shift();
    sfx.bankWall();
  }
  function claimBankReturn(ballLike, brick) {
    if (brick.type === 'wall' || !ballLike.bankArmed) return;
    const banked = !!ballLike.bankSide;
    ballLike.bankArmed = false;
    ballLike.bankSide = 0;
    if (!banked) return;
    score += 50;
    levelStats.bankPoints += 50;
    specialMeter = Math.min(SPECIAL_METER_MAX, specialMeter + 4);
    bankEffects.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2,
      life: 0.95, maxLife: 0.95, label: 'BANK +50 · +4 CHARGE' });
    if (bankEffects.length > 12) bankEffects.shift();
    sfx.bankReturn();
  }
  function drawBankEffects() {
    for (const effect of bankEffects) {
      const progress = 1 - effect.life / effect.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.min(1, effect.life / effect.maxLife * 1.6) * (reduceFlash ? 0.65 : 1);
      ctx.strokeStyle = '#83ead4';
      ctx.lineWidth = 2;
      if (effect.side) {
        const x = effect.side < 0 ? 2 : W - 2;
        const reach = 10 + progress * 24;
        ctx.beginPath(); ctx.moveTo(x, effect.y - reach);
        ctx.lineTo(x - effect.side * (reduceMotion ? 5 : 12 * (1 - progress)), effect.y);
        ctx.lineTo(x, effect.y + reach); ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(effect.x, effect.y, 13 + (reduceMotion ? 0 : progress * 22), 6 + progress * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '700 13px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const x = Math.max(90, Math.min(W - 90, effect.x));
        const y = effect.y - 20 - (reduceMotion ? 0 : progress * 16);
        ctx.lineWidth = 3; ctx.strokeStyle = '#102331'; ctx.strokeText(effect.label, x, y);
        ctx.fillStyle = '#b7f4df'; ctx.fillText(effect.label, x, y);
      }
      ctx.restore();
    }
  }
  function drawLandingGuide(ballLike, radius) {
    if (state !== 'playing' || ballLike.held || ballLike.y < PADDLE_Y - 270) return;
    const x = rallyLandingX(ballLike.x, ballLike.y, ballLike.vx, ballLike.vy, PADDLE_Y, radius, W);
    if (x === null) return;
    ctx.save();
    ctx.globalAlpha = 0.62;
    ctx.strokeStyle = '#88e6d3'; ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(x, PADDLE_Y - 25); ctx.lineTo(x, PADDLE_Y - 3); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x - 5, PADDLE_Y - 8); ctx.lineTo(x, PADDLE_Y - 3);
    ctx.lineTo(x + 5, PADDLE_Y - 8); ctx.stroke();
    if (salvageBeacon && state === 'playing' && ballStatus.phase <= 0) {
      const candidates = ACTIVE_KEYS.map(key => paddles[key]).filter(p =>
        !(ballLike === ball && p.equippedWeapon === 'field' && weaponsOwned.field));
      // Choose the paddle requiring the least movement to reach the intercept.
      const paddle = candidates.reduce((best, p) => !best ||
        Math.abs(p.x + p.width / 2 - x) < Math.abs(best.x + best.width / 2 - x) ? p : best, null);
      if (paddle) {
        const blockers = bricks.filter(b => b.alive);
        const suggestion = rallyAimSuggestion(x, paddle.x, paddle.width, PADDLE_Y, radius, W, blockers);
        const canCatch = x >= paddle.x - radius && x <= paddle.x + paddle.width + radius;
        const segments = canCatch
          ? rallyBouncePreview(x, paddle.x, paddle.width, PADDLE_Y, radius, W, blockers)
          : [];
        // The solid endpoint and dashed path describe the current paddle position.
        ctx.strokeStyle = '#b7f4df'; ctx.globalAlpha = .72; ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 7]); ctx.beginPath();
        for (const segment of segments) { ctx.moveTo(segment.x1, segment.y1); ctx.lineTo(segment.x2, segment.y2); }
        ctx.stroke(); ctx.setLineDash([]);
        const last = segments[segments.length - 1];
        if (last && last.hit) { ctx.beginPath(); ctx.arc(last.x2, last.y2, 5, 0, Math.PI * 2); ctx.stroke(); }
        if (suggestion && Math.abs(suggestion.paddleX - paddle.x) > 3) {
          drawSuggestedPaddle(suggestion.paddleX, paddle.width, paddle.x);
        }
      }
    }
    ctx.restore();
  }

  // A static outline and direction arrow remain legible without color or animation.
  function drawSuggestedPaddle(x, width, currentX) {
    ctx.save();
    ctx.globalAlpha = .9;
    ctx.strokeStyle = '#101b26'; ctx.lineWidth = 4;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x, PADDLE_Y + 2, width, PADDLE_H);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x, PADDLE_Y + 2, width, PADDLE_H);
    ctx.setLineDash([]);
    const direction = Math.sign(x - currentX);
    const cx = x + width / 2, y = PADDLE_Y + PADDLE_H + 7;
    ctx.beginPath(); ctx.moveTo(cx - direction * 5, y - 3);
    ctx.lineTo(cx, y); ctx.lineTo(cx - direction * 5, y + 3);
    ctx.stroke();
    ctx.restore();
  }

