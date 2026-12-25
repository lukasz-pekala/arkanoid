  // ---------- Shared brick-damage handler ----------
  // Every collision source (main ball, extra balls, cannon fire, explosion splash) routes
  // through here so wall/metal/gold/explosive/ice behavior stays consistent everywhere,
  // instead of four separately-maintained copies of the same hp/death logic.
  function damageBrick(b, dmg, opts) {
    opts = opts || {};
    if (!b.alive) return;
    showBrickTipOnce(b.type);
    if (b.type === 'wall') {
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#9a9db0', { kind: 'shard', count: 5, life: 0.3, size: 2, speedMin: 60, speedMax: 140, spin: 6 });
      sfx.brickHit();
      unlockAchievement('firstWall', 'First Wall Brick spotted');
      return; // indestructible — always just a thunk
    }
    // The boss is meant to be a fight: no single hit (rocket, phase ball, fire-on-ice) may deal
    // more than a few HP, matching how V-burst and splash already spare it.
    if (b.isBoss) dmg = Math.min(dmg, 3);
    if (b.frozen && opts.fire && !b.isBoss) {
      // A fire hit melts the ice and shatters the brick immediately, no matter how much HP
      // it had left — fire is the one thing ice can't just shrug off and keep chipping away.
      b.frozen = false;
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#bfe8ff', { kind: 'shard', count: 9, life: 0.45, size: 3, speedMin: 70, speedMax: 190, spin: 10 });
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#ff8a3c', { kind: 'spark', count: 6, life: 0.3, speedMin: 80, speedMax: 180 });
      spawnSnow(b.x + b.w / 2, b.y, 7);
      sfx.iceCrack();
      dmg = b.hp; // guarantee this hit finishes it off, however much HP was left
    }
    if (opts.isSplash && b.type === 'metal') {
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#aab0c0', { kind: 'spark', count: 6, life: 0.25, speedMin: 100, speedMax: 220 });
      return; // metal shrugs off splash — needs a direct hit
    }
    b.hp -= dmg;
    if (holidayActive && b.isBoss) {
      b.hitAt = levelTime;
      if (b.hp <= 0) b.victoryLife = 1.6;
    }
    score += 10;
    if (b.frozen && holidayActive) b.holidayCrackAt = performance.now();
    if (b.frozen) {
      // Still iced — every ordinary hit chips real HP off it (same as any other brick) but
      // it stays visibly frozen the whole time instead of losing the ice after one hit; only
      // fire above skips straight to a full melt. The crack-tier overlay (drawBrickVisual)
      // layers right on top of the ice tint, so the ice itself visibly cracks more as it
      // takes more hits, same as any multi-hit brick.
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#bfe8ff', { kind: 'shard', count: 3, life: 0.25, size: 2, speedMin: 40, speedMax: 100, spin: 6 });
      sfx.iceCrack();
    } else if (b.type === 'metal') {
      sfx.metalClank();
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#e8ecf5', { kind: 'spark', count: 5, life: 0.22, speedMin: 90, speedMax: 200 });
      b.glintFlash = METAL_GLINT_DURATION;
    } else {
      if (b.hp > 0) sfx.brickHit();
      // A small spark on a hit that doesn't break the brick — previously a surviving normal
      // brick got a sound but zero VFX, which read as a dead thunk compared to every other
      // hit type. Skipped when this hit IS the kill (b.hp <= 0 below already gets its own,
      // bigger break burst).
      if (b.hp > 0) {
        spawnHullRipple(b.x + b.w / 2, b.y + b.h / 2, BRICK_COLORS[Math.min(b.maxHp - 1, BRICK_COLORS.length - 1)], false);
        spawnParticles(b.x + b.w / 2, b.y + b.h / 2, BRICK_COLORS[Math.min(b.maxHp - 1, BRICK_COLORS.length - 1)], { kind: 'spark', count: 3, life: 0.16, speedMin: 70, speedMax: 150 });
      }
    }
    if (b.hp <= 0) {
      b.alive = false;
      if (currentCampaignRules(level).softenEndgame && bricks.filter(cell => cell.alive && cell.type !== 'wall').length < 5) {
        // Keep one moving target in the final few bricks.
        const movers = bricks.filter(cell => cell.alive && cell.type === 'mover');
        for (const mover of movers.slice(1)) {
          mover.moveOrigin = mover.x;
          mover.moveRange = 0;
        }
      }
      resetSalvageBeacon();
      score += registerBrickKill();
      cores += 1;
      runStats.bricksBroken += 1;
      // Break-particle color now actually matches the brick that broke — gold/metal used to
      // fall back to an HP-tier color (always red for 1hp gold), which fought the "make gold
      // and metal visually distinct" polish pass.
      const breakColor = b.type === 'gold' ? '#ffd76a'
        : b.type === 'metal' ? '#c7cede'
        : BRICK_COLORS[Math.min(b.maxHp - 1, BRICK_COLORS.length - 1)];
      spawnHullRipple(b.x + b.w / 2, b.y + b.h / 2, breakColor, true);
      if (holidayActive && !b.isBoss && !reduceMotion) spawnHolidayFragments(b, breakColor);
      else spawnParticles(b.x + b.w / 2, b.y + b.h / 2, breakColor);
      spawnScoreFlyers(b.x + b.w / 2, b.y + b.h / 2, breakColor);
      if (b.type === 'gold') {
        spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#fff8d0', { kind: 'shard', count: 10, life: 0.55, size: 2.5, speedMin: 60, speedMax: 200, spin: 8 });
      }
      if (b.type === 'metal') {
        // Metal was the one multi-hit brick type whose death burst was just the generic
        // color-matched particle spray every brick gets — no flourish of its own, unlike
        // Gold's glittering shards or an ice brick's shatter. Reuses the exact shard-overlay
        // pattern those two already use, just with a cool steel tint so it reads as shrapnel
        // rather than confetti.
        spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#e8ecf5', { kind: 'shard', count: 8, life: 0.4, size: 2.5, speedMin: 90, speedMax: 220, spin: 10 });
      }
      if (b.frozen) {
        // Died while still iced (an ordinary hit finished it, not fire) — one last icy
        // shatter layered over the normal break burst so it still reads as "the ice broke."
        spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#bfe8ff', { kind: 'shard', count: 8, life: 0.4, size: 2.5, speedMin: 60, speedMax: 170, spin: 8 });
        spawnSnow(b.x + b.w / 2, b.y, 5);
        if (holidayActive) {
          spawnParticles(b.x+b.w/2,b.y,'#e9f8ff', {
            kind:'snow', count:12, life:1.1, size:2, speedMin:8, speedMax:35,
            angleMin:Math.PI*.35, angleMax:Math.PI*.65, gravity:110,
            drift:12, spawnSpreadX:b.w*.9
          });
          spawnParticles(b.x+b.w/2,b.y+b.h/2,'#83d9ff', {
            kind:'shard', count:10, life:.75, size:3, speedMin:45, speedMax:125,
            gravity:150, spin:12
          });
          sfx.winterIce();
        }
      }
      // Bricks that carried ice keep a themed edge even after they break — their capsule
      // drop leans toward the Frozen Paddle hazard instead of a uniform roll.
      if (b.snowContents) {
        capsules.push({ x: findClearCapsuleX(b.x+b.w/2,b.y), y: b.y, vy: CAPSULE_FALL_SPEED, type: b.snowContents });
        spawnSnow(b.x+b.w/2,b.y,10);
      } else if (b.type === 'gold') spawnGiftFountain(b.x + b.w / 2, b.y + b.h / 2);
      else spawnCapsule(b.x + b.w / 2, b.y + b.h / 2, b.wasFrozen);
      if (b.type === 'gold') sfx.goldBreak(); else sfx.brickBreak(Math.min(b.maxHp - 1, BRICK_COLORS.length - 1));
      hapticForKill(1, { special: b.type !== 'normal' && b.type !== 'mover', boss: b.isBoss });
      if (b.type === 'explosive') { explodeAt(b.x + b.w / 2, b.y + b.h / 2, 95); unlockAchievement('firstExplosive', 'First TNT Brick detonated'); }
      if (b.type === 'gold') unlockAchievement('firstGold', 'First Gold Brick broken');
      if (b.type === 'metal') unlockAchievement('firstMetal', 'First Metal Brick broken');
      // Unconditional on any Conductor kill, same as its siblings above — this used to live
      // only inside zapChain(), which returns early (no unlock) whenever a Conductor dies with
      // fewer than CHAIN_MIN_ZAPPED same-tier neighbors to chain through, so a player's first
      // Conductor break could easily grant neither the toast nor the Volt cosmetic unlock.
      if (b.type === 'conductor') { unlockAchievement('firstConductor', 'First Conductor Brick discharged'); zapChain(b); }
      if (b.isBoss) {
        // A boss brick going down is a level-defining moment — bonus score, a big fanfare,
        // and its own achievement, distinct from an ordinary metal-brick kill. The fanfare
        // (toast + sfx) fires on EVERY boss kill, not just the player's first-ever one —
        // only the Collection-screen achievement badge is a once-only unlock, handled
        // silently here so it doesn't double up with the toast below on that first kill.
        score += 500;
        triggerShake(14, 0.4);
        spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#ffd76a', { kind: 'shard', count: 16, life: 0.6, size: 3, speedMin: 80, speedMax: 240, spin: 10 });
        unlockAchievement('bossDefeated', 'Boss Brick defeated!', true, { silent: true });
        showToast(holidayActive ? (language === 'pl' ? 'Grinch pokonany!' : 'Grinch defeated!') : 'Boss Brick defeated!', true, ACHIEVEMENT_BADGES.bossDefeated);
        if (holidayActive) playWinterSound('fall');
        else sfx.achievementMajor();
      }
    }
    updateHud();
  }

