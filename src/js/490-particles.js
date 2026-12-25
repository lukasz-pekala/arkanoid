  // ---------- Particles ----------
  // opts (all optional): kind ('circle'|'shard'|'spark'|'snow'), count, life, size,
  // angleMin/angleMax (radians, 0 = +x, PI/2 = down), speedMin/speedMax, gravity (px/s^2),
  // drift (horizontal wobble strength for snow), spin (max rad/s rotation for shards),
  // spawnSpreadX (randomize spawn x across this width, e.g. for snow shed off a whole brick).
  // Hard ceiling on live particles: bursts can stack (multiball + explosions + flame trails
  // spawning every frame), and an unbounded array of objects is exactly what tanks low-end
  // phones. Past the cap, new spawns are simply dropped — the oldest particles still die on
  // schedule, so this degrades density, never correctness.
  const MAX_PARTICLES = 600;
  function spawnParticles(x, y, color, opts) {
    opts = opts || {};
    const kind = opts.kind || 'circle';
    const baseCount = opts.count != null ? opts.count : 10;
    const room = MAX_PARTICLES - particles.length;
    if (room <= 0) return;
    const count = Math.min(room, reduceMotion ? Math.max(2, Math.round(baseCount * 0.4)) : baseCount);
    const angleMin = opts.angleMin != null ? opts.angleMin : 0;
    const angleMax = opts.angleMax != null ? opts.angleMax : Math.PI * 2;
    const speedMin = opts.speedMin != null ? opts.speedMin : 40;
    const speedMax = opts.speedMax != null ? opts.speedMax : 160;
    for (let i = 0; i < count; i++) {
      const a = angleMin + Math.random() * (angleMax - angleMin);
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      const life = opts.life != null ? opts.life : (0.5 + Math.random() * 0.3);
      const px = opts.spawnSpreadX ? x + (Math.random() - 0.5) * opts.spawnSpreadX : x;
      particles.push({
        x: px, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life, maxLife: life, color, kind,
        gravity: opts.gravity || 0,
        drift: opts.drift || 0,
        driftPhase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: opts.spin ? (Math.random() - 0.5) * opts.spin : 0,
        size: opts.size != null ? opts.size : 2.5
      });
    }
  }

  // Reuse the ten particles of a standard break, including its random draws.
  // Spread the pieces across the old face and peel the snow off its top edge.
  function spawnHolidayFragments(b, color) {
    const start = particles.length;
    const ice = b.frozen || b.wasFrozen;
    const heavy = b.type === 'metal';
    const tint = ice ? '#65c9f3' : level === 2 && b.type === 'normal' ? '#c75743' : color;
    spawnParticles(b.x+b.w/2, b.y+b.h/2, tint);
    for (let i=start; i<particles.length; i++) {
      const p=particles[i], j=i-start;
      const offset=((j*7)%10+.5)/10-.5;
      p.x += offset*b.w;
      p.vx = p.vx*.32 + offset*145;
      if (j>=7) {
        p.kind='snow'; p.color='#f1fcff'; p.y=b.y+2;
        p.gravity=130; p.drift=16; p.vy=-Math.abs(p.vy)*.24;
        p.size=1.8;
      } else {
        p.kind=ice ? 'crystal' : 'chip';
        p.vy=p.vy*.5-48;
        p.gravity=heavy ? 570 : 360;
        p.size=4+p.life*3;
        p.vrot=Math.sin(p.driftPhase)*11;
        p.life=p.maxLife=p.life*.78;
      }
    }
  }

  // Snow shed from a cracking ice brick: gentle downward kick, then real gravity takes over
  // while it wobbles side to side and fades out — per the "dust the physics" ask.
  function spawnSnow(x, y, count) {
    spawnParticles(x, y, 'rgba(230,247,255,0.92)', {
      kind: 'snow',
      count: count != null ? count : (reduceMotion ? 3 : 8),
      angleMin: Math.PI * 0.35, angleMax: Math.PI * 0.65,
      speedMin: 8, speedMax: 40,
      life: 1.2 + Math.random() * 0.7,
      gravity: 70,
      drift: 16,
      size: 1.4 + Math.random() * 1.6,
      spawnSpreadX: BRICK_W * 0.85
    });
  }

  // Comet-like burning tail left behind any ball currently carrying fireball charges —
  // called once per frame per ball while ballStatus.explosiveCharges > 0.
  const FLAME_COLORS = ['#fff6c8', '#ffb35c', '#ff6a3c'];
  function spawnFlameTrail(x, y) {
    const color = FLAME_COLORS[Math.floor(Math.random() * FLAME_COLORS.length)];
    spawnParticles(x, y, color, {
      kind: 'circle',
      count: reduceMotion ? 1 : 2,
      angleMin: 0, angleMax: Math.PI * 2,
      speedMin: 4, speedMax: 24,
      life: 0.22 + Math.random() * 0.14,
      gravity: -40, // embers drift upward instead of falling
      size: 1.6 + Math.random() * 1.8
    });
  }

  // Leaves a short fading streak behind any ball with an active fast/slow status, so the
  // effect is legible mid-flight and not just via the paddle-area badge. No-op (and self-
  // pruning via the update(dt) decay loop) once neither status is active.
  function pushBallTrail(x, y) {
    const fast = ballStatus.fast > 0, slow = ballStatus.slow > 0;
    // A11y: reduceMotion ("less screen shake & particles") only dampens the fast/slow status
    // trail below — real particle-volume noise tied to an animated effect. It used to bail out
    // of this whole function up front, which also silently deleted a selected cosmetic ball
    // trail (a static customization choice, not an animated effect the setting's own
    // description ever promised to touch) any time it was on.
    if (fast || slow) {
      if (reduceMotion) return;
      const life = fast ? 0.16 : 0.3;
      ballTrail.push({ x, y, life, maxLife: life, fast });
      return;
    }
    // An unlocked cosmetic ball trail shows faintly even with no fast/slow status active —
    // pure customization, doesn't imply any gameplay effect the way the fast/slow trail does.
    if (selectedTrail !== 'default' && COSMETIC_DEFS[selectedTrail]) {
      ballTrail.push({ x, y, life: 0.12, maxLife: 0.12, cosmeticColor: COSMETIC_DEFS[selectedTrail].color });
    }
  }

  // A couple of small dots fly from a broken brick toward the score readout, visually tying
  // the break to the point gain instead of the score just silently ticking up off-screen.
  // The readout itself lives in the page's HTML header above the canvas, so this aims for
  // the canvas's own top-right corner as the closest on-canvas stand-in for "up and over
  // toward the score."
  function spawnScoreFlyers(x, y, color) {
    if (reduceMotion) return;
    const targetX = W * 0.86, targetY = -6;
    for (let i = 0; i < 2; i++) {
      const life = 0.4 + Math.random() * 0.1;
      scoreFlyers.push({
        sx: x + (Math.random() - 0.5) * 10, sy: y + (Math.random() - 0.5) * 10,
        tx: targetX + (Math.random() - 0.5) * 16, ty: targetY,
        x, y, life, maxLife: life, color
      });
    }
  }

  // Warns with a soft tick as a paddle's weapon or buff/hazard is about to run out, so
  // there's an audio cue in the last couple of seconds instead of only the shrinking HUD
  // badge ring. Fires once per threshold per effect window (reset once nothing is close to
  // expiring, so a fresh pickup that extends the timer can tick again later).
  function updatePaddleExpiryTicks(p) {
    const timers = [];
    if (p.status.wide > 0) timers.push(p.status.wide);
    if (p.status.quick > 0) timers.push(p.status.quick);
    if (p.status.shrink > 0) timers.push(p.status.shrink);
    if (p.status.slow > 0) timers.push(p.status.slow);
    if (!timers.length) { p._tick2 = false; p._tick1 = false; return; }
    const soonest = Math.min(...timers);
    if (soonest > 2.5) { p._tick2 = false; p._tick1 = false; }
    if (soonest <= 2 && !p._tick2) { p._tick2 = true; sfx.expiryTick(); }
    if (soonest <= 1 && !p._tick1) { p._tick1 = true; sfx.expiryTick(); }
  }

  // Same "about to run out" warning as updatePaddleExpiryTicks above, but for ballStatus's
  // timers — those never fed into any expiry warning before, so a Big Ball or Phase Ball buff
  // (or a Hyper/Tiny Ball hazard) could lapse completely silently. Called once per frame, not
  // once per paddle, since these timers are shared rather than owned by either paddle.
  function updateBallStatusExpiryTicks() {
    const timers = [];
    if (ballStatus.big > 0) timers.push(ballStatus.big);
    if (ballStatus.small > 0) timers.push(ballStatus.small);
    if (ballStatus.slow > 0) timers.push(ballStatus.slow);
    if (ballStatus.fast > 0) timers.push(ballStatus.fast);
    if (ballStatus.phase > 0) timers.push(ballStatus.phase);
    if (!timers.length) { ballStatusTick2 = false; ballStatusTick1 = false; return; }
    const soonest = Math.min(...timers);
    if (soonest > 2.5) { ballStatusTick2 = false; ballStatusTick1 = false; }
    if (soonest <= 2 && !ballStatusTick2) { ballStatusTick2 = true; sfx.expiryTick(); }
    if (soonest <= 1 && !ballStatusTick1) { ballStatusTick1 = true; sfx.expiryTick(); }
  }

  // A single arcing bolt of static charge between two points, used to visually connect a
  // Conductor's chain — a jittery zigzag path (regenerated each draw for a "live current"
  // look) rather than a straight line, so it actually reads as electricity, not a laser.
  function spawnZapArc(x1, y1, x2, y2) {
    zapArcs.push({ x1, y1, x2, y2, life: 0.3, maxLife: 0.3 });
  }
  function spawnZapGlow(x, y) {
    zapGlows.push({ x, y, life: 0.7, maxLife: 0.7 });
  }

