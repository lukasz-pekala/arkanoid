  // ---------- Shared brick visual ----------
  // Draws exactly what a brick looks like in play — fill, cracks, type decoration, ice
  // overlay — onto whatever context/brick-like object is passed in. Used both by the real
  // game loop (drawBreakout, with the live level clock) and by the Brick Guide's preview
  // swatches (with their own tiny clock) — there's only one place this drawing logic lives,
  // so the guide can never again silently drift out of sync with what's actually on screen.
  function drawBrickVisual(ctx, b, t) {
    // VFX: boss pre-death stagger — once the boss brick (an elevated-HP Metal brick, see
    // buildLevel) drops to a sliver of its health, a fast small-angle wobble around its own
    // center telegraphs "it's about to go down" the way a lot of boss fights do, on top of
    // the pulsing crimson ring it already gets at every HP level. Scoped to isBoss only (never
    // an ordinary Metal brick) and gated on a real HP fraction rather than a fixed HP count, so
    // it scales correctly across difficulty/level-driven maxHp. An outer save/restore wrapping
    // the whole function so it rotates everything this brick draws, spawn-in scale included.
    // MOBILE/A11y: reduceMotion drops the continuous wobble rotation (it repeats for as long
    // as the boss stays below 20% HP, easily several seconds) while still keeping every other
    // "low HP" signal (the pulsing crimson ring, the HP itself) fully intact.
    const hasStagger = b.isBoss && b.maxHp > 0 && (b.hp / b.maxHp) <= 0.2 && !reduceMotion;
    if (hasStagger) {
      ctx.save();
      const scx = b.x + b.w / 2, scy = b.y + b.h / 2;
      const wobble = Math.sin(t * 16) * 0.045; // fast + small-angle — a stagger, not a spin
      ctx.translate(scx, scy);
      ctx.rotate(wobble);
      ctx.translate(-scx, -scy);
    }
    // Level-start brick drop-in: each brick scales in from small to full size on its own
    // staggered delay (assigned per-brick in buildLevel), rather than the whole grid just
    // appearing instantly. Pure scale (no alpha) — canvas globalAlpha isn't a multiplying
    // stack, and this function sets/resets it several more times below for its own purposes.
    const hasSpawnAnim = b.spawnProgress != null && b.spawnProgress < 1;
    if (hasSpawnAnim) {
      ctx.save();
      const p = Math.max(0, b.spawnProgress);
      const scale = 0.2 + 0.8 * (1 - Math.pow(1 - p, 3));
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }
    ctx.globalAlpha = b.type === 'wall' ? 1 : (0.35 + 0.65 * (b.hp / b.maxHp));
    // Gold and metal get a subtle top-to-bottom gradient instead of a flat fill, so they
    // read as "metallic/precious" rather than just another flat HP-tier color — gold in
    // particular used to sit close enough to the normal-brick yellow/orange tiers that it
    // was easy to miss entirely.
    if (b.type === 'gold' || b.type === 'metal') {
      // PERF: cache the per-brick gradient instead of allocating a new CanvasGradient every
      // frame for every gold/metal brick. The key covers everything the stops/coords depend
      // on (type, position for movers, boss-ness); a Mover-style position change just misses
      // the cache and rebuilds once. Bricks are recreated per level, so no stale entries.
      const gradKey = b.type + '|' + b.x + '|' + b.y + '|' + b.h + '|' + (b.isBoss ? 1 : 0);
      if (b._gradKey !== gradKey || !b._grad) {
        const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        if (b.type === 'gold') {
          grad.addColorStop(0, '#fff3b8');
          grad.addColorStop(0.5, '#f0b429');
          grad.addColorStop(1, '#a8690e');
        } else if (b.isBoss) {
          // Boss brick reuses Metal's tankiness/splash-immunity wholesale (see buildLevel), but
          // used to also reuse its exact grey fill — indistinguishable from the ordinary Metal
          // bricks scattered through the rest of the boss's own pictorial layout. A hostile
          // crimson/gold palette here is the fastest "that one's different" signal, before a
          // player even reads its HP.
          grad.addColorStop(0, '#ffd9a0');
          grad.addColorStop(0.5, '#c93a3a');
          grad.addColorStop(1, '#4a1414');
        } else {
          grad.addColorStop(0, '#ccd3e2');
          grad.addColorStop(0.5, BRICK_TYPE_INFO.metal.color);
          grad.addColorStop(1, '#5c6478');
        }
        b._grad = grad;
        b._gradKey = gradKey;
      }
      ctx.fillStyle = b._grad;
    } else if (b.type === 'wall') {
      ctx.fillStyle = BRICK_TYPE_INFO.wall.color;
    } else if (b.type === 'explosive') {
      ctx.fillStyle = BRICK_TYPE_INFO.explosive.color;
    } else {
      const color = BRICK_COLORS[Math.min(b.maxHp - 1, BRICK_COLORS.length - 1)];
      const key = 'hull|' + color + '|' + b.x + '|' + b.y + '|' + b.h;
      if (b._hullKey !== key) {
        const hull = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        hull.addColorStop(0, '#e1e9d8');
        hull.addColorStop(0.14, color);
        hull.addColorStop(0.72, color);
        hull.addColorStop(1, '#344552');
        b._hullGrad = hull;
        b._hullKey = key;
      }
      ctx.fillStyle = b._hullGrad;
    }
    roundRect(ctx, b.x, b.y, b.w, b.h, 4);
    ctx.fill();
    // GFX: metal brick specular highlight — a bright diagonal streak that slowly slides
    // across the brick, on top of the existing static top-to-bottom gradient. Reads as a
    // moving glint off a metal surface rather than a flat painted gradient. Scoped to
    // ordinary Metal only (not the boss brick, which already carries its own hostile
    // crimson/gold palette and pre-death stagger — a bright glint would just muddy it).
    if (b.type === 'metal' && !b.isBoss) {
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.clip();
      const sweep = ((t * 0.35) % 1.6) - 0.3; // slow, loops with a pause between passes
      const sx = b.x + b.w * sweep;
      const grad = ctx.createLinearGradient(sx - b.w * 0.35, b.y, sx + b.w * 0.35, b.y + b.h);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.5)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.restore();
    }
    // A handful of subtle noise flecks on the plain color-tier fill (normal/mover/conductor),
    // instead of a perfectly flat swatch — seeded off crackSeed so it's fixed per-brick and
    // stays put while a Mover brick slides, same trick the crack pattern already relies on.
    if (b.type === 'normal' || b.type === 'mover' || b.type === 'conductor') {
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.clip();
      ctx.globalAlpha = 0.09;
      ctx.fillStyle = '#0a0612';
      const nseed = b.crackSeed != null ? b.crackSeed : 5;
      for (let i = 0; i < 6; i++) {
        const nx = b.x + ((nseed * 17 + i * 29) % Math.max(1, b.w - 6)) + 3;
        const ny = b.y + ((nseed * 11 + i * 23) % Math.max(1, b.h - 6)) + 3;
        ctx.beginPath();
        ctx.arc(nx, ny, 1.2 + (i % 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    roundRect(ctx, b.x, b.y, b.w, b.h, 4);
    ctx.stroke();
    drawHullEtching(ctx, b);

    // Ice tint fill goes down BEFORE the cracks so the cracks stay visible through the
    // ice rather than being painted over by it — an ice brick should visibly show its
    // own crack progression as it's chipped away, not just a flat blue tile that
    // suddenly vanishes.
    if (b.frozen) {
      ctx.save();
      ctx.fillStyle = 'rgba(130,205,255,0.55)';
      roundRect(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(b.x + 3, b.y + b.h - 3);
      ctx.lineTo(b.x + b.w * 0.5, b.y + 3);
      ctx.moveTo(b.x + b.w - 3, b.y + b.h - 3);
      ctx.lineTo(b.x + b.w * 0.4, b.y + 4);
      ctx.stroke();
      ctx.restore();
    }

    // Cracks appear once a multi-hit brick is down to its last third of HP, deepening
    // through three tiers as HP drops further — a quiet "about to break" tell, independent
    // of type, and (for ice bricks specifically) the main visual cue that ordinary hits are
    // actually damaging it even though it still looks frozen. Seeded off a fixed crackSeed
    // assigned at brick creation (not the brick's live x/y) so the pattern is stable frame
    // to frame even while a Mover brick is sliding back and forth.
    if (b.type !== 'wall' && b.type !== 'gold' && b.maxHp > 1 && b.hp / b.maxHp <= 0.66) {
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.clip();
      const severity = 1 - (b.hp / b.maxHp);
      ctx.strokeStyle = `rgba(10,8,14,${(0.25 + severity * 0.4).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      const seed = b.crackSeed != null ? b.crackSeed : 5;
      const midX = b.x + b.w * (0.4 + seed * 0.01);
      ctx.beginPath();
      ctx.moveTo(b.x + b.w * 0.15, b.y + b.h * 0.1);
      ctx.lineTo(midX, b.y + b.h * 0.55);
      ctx.lineTo(b.x + b.w * 0.25, b.y + b.h * 0.9);
      ctx.moveTo(midX, b.y + b.h * 0.55);
      ctx.lineTo(b.x + b.w * 0.75, b.y + b.h * 0.4);
      ctx.stroke();
      // Tier 2: a branch off the primary crack plus a second independent fissure, so the
      // brick reads as progressively more broken rather than the same crack just darker.
      if (b.hp / b.maxHp <= 0.4) {
        const midX2 = b.x + b.w * (0.55 + (seed % 5) * 0.02);
        ctx.beginPath();
        ctx.moveTo(b.x + b.w * 0.75, b.y + b.h * 0.4);
        ctx.lineTo(b.x + b.w * 0.9, b.y + b.h * 0.15);
        ctx.moveTo(midX, b.y + b.h * 0.55);
        ctx.lineTo(midX2, b.y + b.h * 0.85);
        ctx.stroke();
      }
      // Tier 3: a dense fracture — brick looks like it's about to give way on the next hit.
      if (b.hp / b.maxHp <= 0.2 || b.hp === 1) {
        ctx.beginPath();
        ctx.moveTo(b.x + b.w * 0.1, b.y + b.h * 0.7);
        ctx.lineTo(b.x + b.w * 0.35, b.y + b.h * 0.5);
        ctx.moveTo(b.x + b.w * 0.6, b.y + b.h * 0.1);
        ctx.lineTo(b.x + b.w * 0.5, b.y + b.h * 0.3);
        ctx.lineTo(b.x + b.w * 0.65, b.y + b.h * 0.6);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Type-specific decoration
    if (b.type === 'wall') {
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,200,60,0.5)';
      ctx.lineWidth = 5;
      for (let sx = -b.h; sx < b.w + b.h; sx += 10) {
        ctx.beginPath();
        ctx.moveTo(b.x + sx, b.y + b.h);
        ctx.lineTo(b.x + sx + b.h, b.y);
        ctx.stroke();
      }
      ctx.restore();
    } else if (b.type === 'metal') {
      // A bolted steel plate: four rivets (each with a highlight for depth) plus a
      // brushed diagonal sheen band, instead of two barely-visible dots.
      ctx.save();
      const ry = b.y + b.h / 2;
      for (const rx of [b.x + 9, b.x + b.w - 9]) {
        ctx.beginPath(); ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(20,20,30,0.4)'; ctx.fill();
        ctx.beginPath(); ctx.arc(rx - 0.6, ry - 0.6, 2.1, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
      }
      ctx.beginPath();
      roundRect(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(b.x + b.w * 0.32, b.y - 3);
      ctx.lineTo(b.x + b.w * 0.58, b.y + b.h + 3);
      ctx.stroke();
      // A bright diagonal glint sweeps across the whole plate right after a hit lands (set by
      // damageBrick), reinforcing "you just struck metal" beyond the particle/sfx cues alone.
      if (b.glintFlash > 0) {
        const gp = 1 - b.glintFlash / METAL_GLINT_DURATION;
        const gx = -b.h + gp * (b.w + b.h * 2);
        ctx.beginPath();
        roundRect(ctx, b.x, b.y, b.w, b.h, 4);
        ctx.clip();
        ctx.globalAlpha = Math.max(0, 1 - gp);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(b.x + gx, b.y + b.h);
        ctx.lineTo(b.x + gx + b.h, b.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } else if (b.type === 'conductor') {
      // A bright bolt icon over the brick's normal tier color, so it visually reads as
      // "part of the color group, but live" rather than a separate special brick. The
      // glow flickers irregularly (two out-of-phase sine waves) instead of a smooth pulse,
      // so it reads as electrical rather than breathing like the TNT brick's fuse pulse.
      const flicker = 0.55 + 0.3 * Math.sin(t * 11 + b.x * 0.5) + 0.15 * Math.sin(t * 23 + b.y * 0.7);
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      ctx.save();
      ctx.shadowColor = '#7af6ff';
      ctx.shadowBlur = 4 + flicker * 10;
      ctx.strokeStyle = 'rgba(20,30,34,0.55)';
      ctx.lineWidth = 3.4;
      ctx.lineJoin = 'round';
      const boltPath = () => {
        ctx.beginPath();
        ctx.moveTo(cx + b.w * 0.08, cy - b.h * 0.32);
        ctx.lineTo(cx - b.w * 0.06, cy - b.h * 0.02);
        ctx.lineTo(cx + b.w * 0.04, cy - b.h * 0.02);
        ctx.lineTo(cx - b.w * 0.08, cy + b.h * 0.32);
        ctx.lineTo(cx + b.w * 0.1, cy + b.h * 0.02);
        ctx.lineTo(cx, cy + b.h * 0.02);
        ctx.closePath();
      };
      boltPath();
      ctx.stroke();
      ctx.fillStyle = `rgba(234,252,255,${(0.75 + flicker * 0.25).toFixed(2)})`;
      boltPath();
      ctx.fill();
      ctx.restore();
    } else if (b.type === 'explosive') {
      // A hand-drawn bomb (not an emoji glyph, for consistent rendering across platforms)
      // that visibly pulses — grows/shrinks, not just glows — so it reads as an active
      // hazard rather than decoration.
      const pulse = 0.5 + 0.5 * Math.sin(t * 5 + b.x * 0.3);
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2 + 1;
      const r = Math.min(b.w, b.h) * (0.22 + pulse * 0.05);
      ctx.save();
      ctx.shadowColor = '#ff6a3c';
      ctx.shadowBlur = 6 + pulse * 12;
      ctx.fillStyle = '#241016';
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.15, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.1, r * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9a876';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.55, cy - r * 0.75);
      ctx.quadraticCurveTo(cx + r * 1.1, cy - r * 1.5, cx + r * 0.7, cy - r * 1.9);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,${180 + Math.round(pulse * 60)},80,${(0.7 + pulse * 0.3).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(cx + r * 0.7, cy - r * 1.9, 2 + pulse * 1.5, 0, Math.PI * 2); ctx.fill();
      // A traveling spark climbs the fuse (the same quadratic curve drawn above) on a loop,
      // instead of the fuse just sitting there as a static line under the pulsing ember tip.
      const fs = (t * 1.4 + b.x * 0.013) % 1;
      const fp0x = cx + r * 0.55, fp0y = cy - r * 0.75;
      const fp1x = cx + r * 1.1, fp1y = cy - r * 1.5;
      const fp2x = cx + r * 0.7, fp2y = cy - r * 1.9;
      const fsx = (1 - fs) * (1 - fs) * fp0x + 2 * (1 - fs) * fs * fp1x + fs * fs * fp2x;
      const fsy = (1 - fs) * (1 - fs) * fp0y + 2 * (1 - fs) * fs * fp1y + fs * fs * fp2y;
      ctx.fillStyle = 'rgba(255,240,200,0.95)';
      ctx.shadowColor = '#ffcf6a';
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(fsx, fsy, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (b.type === 'gold') {
      // A slow diagonal glare sweep underneath the sparkles, so the surface itself
      // looks polished/reflective rather than just having twinkles floating on top.
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.clip();
      const sweepX = ((t * 40 + b.x * 0.5) % (b.w + 40)) - 20;
      const sweepGrad = ctx.createLinearGradient(b.x + sweepX - 10, b.y, b.x + sweepX + 10, b.y + b.h);
      sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
      sweepGrad.addColorStop(0.5, 'rgba(255,255,255,0.5)');
      sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.restore();
      // Twinkling four-point sparkles at fixed spots in the brick, each on its own phase,
      // rather than one soft shimmer sweep that was too subtle to register as "glittering".
      ctx.save();
      const sparkles = [[0.22, 0.35, 0], [0.62, 0.6, 2.1], [0.82, 0.3, 4.2]];
      for (const [dx, dy, phase] of sparkles) {
        const tw = 0.5 + 0.5 * Math.sin(t * 4 + phase + b.x * 0.02);
        if (tw < 0.35) continue;
        const sx = b.x + b.w * dx, sy = b.y + b.h * dy, len = 3 + tw * 3;
        ctx.globalAlpha = tw;
        ctx.strokeStyle = '#fff8e0';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx - len, sy); ctx.lineTo(sx + len, sy);
        ctx.moveTo(sx, sy - len); ctx.lineTo(sx, sy + len);
        ctx.stroke();
      }
      ctx.restore();
      drawWrappedBrick(ctx, b);
    } else if (b.type === 'mover') {
      const bob = Math.sin(t * 5 + b.x * 0.1) * 1.5;
      ctx.save();
      ctx.fillStyle = 'rgba(20,10,30,0.6)';
      ctx.font = scaledCanvasFont(15);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('↔', b.x + b.w / 2 + bob, b.y + b.h / 2 + 1);
      ctx.restore();
    }

    // Boss identity overlay: a pulsing crimson glow ring just outside the brick's own bounds,
    // plus a crown glyph on top of the Metal decoration (rivets/sheen/glint) drawn above. The
    // crimson fill already sets it apart by color; this adds motion (nothing else on a normal
    // Metal brick pulses) and an unambiguous icon, so there's no reading the board and mistaking
    // a regular Metal brick for the boss, or vice versa.
    if (b.isBoss) {
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
      ctx.shadowColor = '#ff3b3b';
      ctx.shadowBlur = 10 + pulse * 10;
      ctx.strokeStyle = `rgba(255,90,70,${(0.65 + pulse * 0.35).toFixed(2)})`;
      ctx.lineWidth = 2.5;
      roundRect(ctx, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 6);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = scaledCanvasFont(13);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 3;
      ctx.fillText('👑', b.x + b.w / 2, b.y + b.h / 2 - 1);
      ctx.restore();
    }

    if (b.frozen) {
      ctx.save();
      // Icicles dripping from the bottom edge — the clearest, least ambiguous "this is ice" cue.
      // (Ice tint fill and frost facet lines are drawn earlier, before the crack pass, so the
      // cracks stay visible through the ice as the brick takes damage.)
      ctx.fillStyle = 'rgba(220,245,255,0.85)';
      const drips = [[b.x + b.w * 0.22, 4], [b.x + b.w * 0.5, 6.5], [b.x + b.w * 0.78, 3.5]];
      for (const [dx, dl] of drips) {
        ctx.beginPath();
        ctx.moveTo(dx - 2.2, b.y + b.h);
        ctx.lineTo(dx + 2.2, b.y + b.h);
        ctx.lineTo(dx, b.y + b.h + dl);
        ctx.closePath();
        ctx.fill();
      }
      // A dusting of snow along the top edge — sits on the brick until the shield cracks
      // and sheds off as real falling particles (see spawnSnow in damageBrick).
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (let sx = 5; sx < b.w - 3; sx += 8) {
        const bumpH = 1.6 + ((sx * 13) % 5) * 0.35; // deterministic per-x wobble, no per-frame flicker
        ctx.beginPath();
        ctx.ellipse(b.x + sx, b.y + 1, 2.8, bumpH, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (hasSpawnAnim) ctx.restore();
    if (hasStagger) ctx.restore();
  }

  // Shared status-effect badge row: labeled circles with a depleting ring showing time
  // remaining, so a timed effect never just silently disappears with no warning. Originally
  // inline and paddle-only; pulled out so the same drawing (ring + fill + label) can also
  // render the ball-status effects (Big/Tiny Ball, Slow/Hyper Ball, Phase Ball), which are
  // global to the whole run (both paddles share one ball in Co-op) rather than tied to one
  // paddle — those used to have no on-screen duration indicator at all.
  function drawStatusBadgeRow(items, centerX, by) {
    if (!items.length) return;
    // Badge circle + label scale together with the text-size setting (see 065 helpers) —
    // scaling only the glyph would spill out of its ring.
    const badgeScale = canvasTextScale();
    const badgeR = 8 * badgeScale, spacing = 20 * badgeScale;
    const cx0 = centerX - (items.length - 1) * spacing / 2;
    items.forEach((s, i) => {
      const bx = cx0 + i * spacing;
      const col = s.info.color;
      const pct = Math.max(0, Math.min(1, s.pct));
      // low on time? pulse faster and bigger as an "about to expire" cue
      const pulseSpeed = pct < 0.25 ? 12 : 4;
      const r = badgeR * (1 + 0.08 * Math.sin(levelTime * pulseSpeed + i));
      ctx.save();
      // background ring (depleted portion)
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.stroke();
      // remaining-time arc, sweeping clockwise from the top as it depletes
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.arc(bx, by, r, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // fill + label letter
      ctx.save();
      ctx.fillStyle = 'rgba(10,6,24,0.85)';
      ctx.beginPath();
      ctx.arc(bx, by, r - 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.font = scaledCanvasFont(10);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.info.label, bx, by + 1);
      ctx.restore();
    });
  }

