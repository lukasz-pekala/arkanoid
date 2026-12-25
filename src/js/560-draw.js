  // ---------- Draw ----------
  // Shared ball renderer used for the main ball and every extra (multiball) ball, so any
  // status effect on ballStatus (phase, fireball) reads identically on all of them. isExtra
  // changes the default (no-status) idle color, matching the old distinct look, and also
  // dials the glow down slightly (shadowBlur 10 vs 14) unconditionally, so extra balls stay
  // visually a touch smaller/quieter than the main ball even under phase status.
  function drawBall(x, y, r, isExtra) {
    if (ballStatus.explosiveCharges > 0) {
      // Burning fireball — warm radial gradient core with a slow pulsing glow.
      const pulse = 14 + Math.sin(performance.now() / 90) * 5;
      ctx.save();
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      grad.addColorStop(0, '#fffbe0');
      grad.addColorStop(0.4, '#ffd76a');
      grad.addColorStop(0.75, '#ff8a3c');
      grad.addColorStop(1, '#ff3c1c');
      ctx.shadowColor = '#ff6a2c';
      ctx.shadowBlur = pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    const fill = ballStatus.phase > 0 ? '#c85cff' : (isExtra ? '#fff6c8' : '#f5f0ff');
    const shadowColor = ballStatus.phase > 0 ? '#c85cff' : (isExtra ? '#ffe85c' : '#fff');
    ctx.save();
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = isExtra ? 10 : 14;
    const core = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.45, fill);
    core.addColorStop(1, ballStatus.phase > 0 ? '#7945b5' : '#78b7bb');
    ctx.fillStyle = core;
    ctx.globalAlpha = ballStatus.phase > 0 ? 0.7 : 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, Math.PI * 1.05, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (holidayActive) drawHolidayLandscape();
    else { drawOrbitalBackdrop(); drawStars(reduceMotion ? 0 : 16); }
    if (state === 'menu') drawMenuBackground(0.016);

    // The background and canvas bounds stay fixed. Only world objects shake.
    ctx.save();
    ctx.beginPath(); ctx.rect(0,0,W,H); ctx.clip();
    if (shake.time > 0 && state === 'playing' && !reduceMotion) {
      const strength = Math.min(4, shake.magnitude) * shake.time / shake.duration;
      const t = performance.now() / 1000;
      ctx.translate(Math.sin(t*83)*strength, Math.cos(t*71)*strength*.6);
    }
    if (holidayActive && sceneMode === 'breakout') drawHolidayDecor();
    if (sceneMode === 'spaceship') drawSpaceship(); else drawBreakout();
    if (holidayActive && sceneMode === 'breakout') drawGrinchIcicles();
    if (sceneMode === 'breakout') { drawSalvageBeacon(); drawHullRipples(); drawBankEffects(); }

    if (holidayActive && sceneMode === 'breakout') drawSnowRain();

    // Particles (shared across scenes)
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / (p.maxLife || 0.8));
      ctx.fillStyle = p.color;
      if (p.kind === 'crystal' || p.kind === 'chip') {
        const ice = p.kind === 'crystal';
        const size = p.size * (.45 + .55 * ctx.globalAlpha);
        ctx.save();
        ctx.translate(p.x,p.y); ctx.rotate(p.rot);
        ctx.scale(size,size);
        ctx.beginPath(); ctx.moveTo(-1,-.5); ctx.lineTo(1,-.65);
        ctx.lineTo(ice ? -.3 : .65,.9); ctx.lineTo(-.85,.3);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle=ice ? '#dffaff' : 'rgba(255,255,255,.62)';
        ctx.beginPath(); ctx.moveTo(-1,-.5); ctx.lineTo(1,-.65);
        ctx.lineTo(-.35,ice ? .65 : -.12); ctx.fill();
        ctx.fillStyle='rgba(20,25,65,.4)';
        ctx.beginPath(); ctx.moveTo(-.85,.3); ctx.lineTo(ice ? -.3 : .65,.9);
        ctx.lineTo(1,-.65); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'shard') {
        // Angular glass/ice/metal-chip shard, tumbling as it flies
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        const s = p.size || 3;
        ctx.beginPath();
        ctx.moveTo(-s, -s * 0.4);
        ctx.lineTo(s, -s * 0.2);
        ctx.lineTo(s * 0.6, s);
        ctx.lineTo(-s * 0.7, s * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'spark') {
        // Short bright streak in the direction of travel — reads as a metallic spark, not a blob
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
        ctx.restore();
      } else {
        // 'circle' (default) and 'snow' both render as soft dots — snow just falls with gravity
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size != null ? p.size : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Static-charge arcs — a Conductor chain's bricks all die in the same instant, so a
    // straight particle burst at each one wouldn't read as "connected." A jittery glowing
    // zigzag between every pair of chained bricks sells the idea that current is actually
    // jumping from one to the next.
    for (const a of zapArcs) {
      ctx.globalAlpha = Math.max(0, a.life / a.maxLife);
      ctx.strokeStyle = '#bff6ff';
      ctx.shadowColor = '#7af6ff';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const segs = 5;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const jx = i === 0 || i === segs ? 0 : (Math.random() - 0.5) * 10;
        const jy = i === 0 || i === segs ? 0 : (Math.random() - 0.5) * 10;
        const px = a.x1 + (a.x2 - a.x1) * t + jx;
        const py = a.y1 + (a.y2 - a.y1) * t + jy;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // VFX: zap-arc afterglow — see zapGlows above. A soft radial glow that outlives the arc
    // zigzag itself, anchored at each zapped brick's own position rather than the connecting
    // line, so the chain's shape stays legible for a moment after the arcs have already faded.
    for (const g of zapGlows) {
      const a = g.life / g.maxLife;
      ctx.save();
      ctx.globalAlpha = a * 0.5;
      const gg = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 26);
      gg.addColorStop(0, 'rgba(191,246,255,0.9)');
      gg.addColorStop(1, 'rgba(191,246,255,0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const r of explosionRings) {
      // Ring grows from 0 to the blast's actual damage radius and fades out as it reaches
      // full size, so the boundary of "what just got destroyed" is legible at a glance.
      const p = 1 - r.life / r.maxLife;
      const rad = r.maxR * p;
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.85;
      ctx.strokeStyle = r.stroke || '#ffb35c';
      ctx.shadowColor = r.shadow || '#ff6a3c';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.5 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(1, rad), 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Score flyers — a couple of dots easing from a broken brick toward the score readout
    // (the DOM header above the canvas, approximated here by the canvas's own top-right
    // corner), so the score visibly ticking up is tied to the kill that caused it.
    for (const f of scoreFlyers) {
      const a = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = f.color;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // Level-clear flash — decays regardless of state (see update()), so it's still visible,
    // dimly, through the semi-transparent results overlay for its short remaining life even
    // after the state flips away from 'playing'.
    if (levelClearFlash) {
      const p = Math.max(0, levelClearFlash.life / levelClearFlash.maxLife);
      // GFX: tint the flash toward the current difficulty theme's accent color, blended
      // most of the way to white so it still reads as a bright "clear!" flash rather than
      // just a colored wash — Easy's flash now reads faintly green, Very Hard's faintly red,
      // instead of every difficulty sharing the exact same warm-gold flash.
      const theme = DIFFICULTY_THEME[difficulty] || DIFFICULTY_THEME.medium;
      const ac = hexToRgb(theme.accent);
      const mix = (c) => Math.round(255 * 0.65 + c * 0.35);
      const fr = mix(ac.r), fg = mix(ac.g), fb = mix(ac.b);
      // A11y: this is exactly the "bright one-shot flash" reduceFlash's own description
      // promises to dampen (level clear is named explicitly), same as the low-life vignette /
      // big-kill pulse / chromatic aberration below — it was just missing the multiplier they
      // all have.
      const flashDamp = reduceFlash ? 0.45 : 1;
      ctx.save();
      ctx.globalAlpha = p * 0.5 * flashDamp;
      const grad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * (1 - p) * 0.9 + 40);
      grad.addColorStop(0, `rgba(${fr},${fg},${fb},0.9)`);
      grad.addColorStop(1, `rgba(${fr},${fg},${fb},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = p * 0.7 * flashDamp;
      ctx.strokeStyle = `rgb(${fr},${fg},${fb})`;
      ctx.shadowColor = `rgba(${fr},${fg},${fb},0.9)`;
      ctx.shadowBlur = 20;
      ctx.lineWidth = 4 * p + 1;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, (1 - p) * Math.max(W, H) * 0.75, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Low-life screen vignette — a slow red pulse at the screen edges, hard-capped to
    // LOW_LIFE_VIGNETTE_DURATION seconds from the moment lives drops to 1 rather than
    // lingering for however long the player stays at 1 life.
    if (lowLifeVignetteTime > 0) {
      const fade = Math.min(1, lowLifeVignetteTime / LOW_LIFE_VIGNETTE_DURATION);
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 260);
      ctx.save();
      ctx.globalAlpha = fade * (0.18 + pulse * 0.14) * (reduceFlash ? 0.45 : 1);
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(255,40,60,0)');
      vg.addColorStop(1, 'rgba(255,20,40,0.9)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // VFX: screen-edge pulse on big kills — same radial-gradient-at-the-edges trick as the
    // low-life vignette above, but gold/celebratory instead of red/warning, and a single quick
    // decay instead of a sustained pulse (see BIG_KILL_PULSE_DURATION above).
    if (bigKillPulseTime > 0) {
      const fade = bigKillPulseTime / BIG_KILL_PULSE_DURATION;
      ctx.save();
      // MOBILE/A11y: this is a one-shot bright flash (reduceFlash's usual domain, same as the
      // low-life vignette above) but it's also a screen-wide pulse animating in real time, so
      // reduceMotion dampens it further on top of reduceFlash rather than being ignored here.
      ctx.globalAlpha = fade * 0.3 * (reduceFlash ? 0.5 : 1) * (reduceMotion ? 0.5 : 1);
      const bg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.72);
      bg.addColorStop(0, 'rgba(255,232,168,0)');
      bg.addColorStop(1, 'rgba(255,214,90,0.9)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Keep the impact accent at the perimeter so targets and the ball stay readable.
    if (chromaticAberrationTime > 0) {
      const t = chromaticAberrationTime / CHROMATIC_ABERRATION_DURATION;
      const off = 4 * t * (reduceMotion ? 0.5 : 1);
      ctx.save();
      ctx.globalAlpha = 0.55 * t * (reduceFlash ? 0.5 : 1);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ff9972'; ctx.strokeRect(2 + off, 2, W - 4 - off, H - 4);
      ctx.strokeStyle = '#72e4d7'; ctx.strokeRect(2, 2 + off, W - 4, H - 4 - off);
      ctx.restore();
    }

    // Low-life heartbeat visual pulse (A11y #5) — a distinct, low-alpha red edge thump synced
    // to the same cadence as sfx.lowLifePulse(), and persistent for as long as the player
    // stays at 1 life (unlike the capped vignette above, which fades out after
    // LOW_LIFE_VIGNETTE_DURATION seconds regardless of how long the danger lasts). Without
    // this, a player who can't hear the heartbeat thump loses the "you're on your last life"
    // reminder entirely once the initial vignette fades, even though it keeps sounding.
    if (state === 'playing' && lives === 1) {
      const sincePulse = LOW_LIFE_PULSE_PERIOD - lowLifePulseTimer; // 0 right at each thump, growing toward the period
      const beat = Math.max(0, 1 - sincePulse / 0.35); // sharp attack, ~0.35s decay — a thump, not a slow breathing glow
      if (beat > 0) {
        ctx.save();
        ctx.globalAlpha = beat * 0.22 * (reduceFlash ? 0.5 : 1);
        const vg2 = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75);
        vg2.addColorStop(0, 'rgba(255,50,70,0)');
        vg2.addColorStop(1, 'rgba(255,30,50,0.85)');
        ctx.fillStyle = vg2;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

