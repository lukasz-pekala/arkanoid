  // Transient visuals advance in every game state, except for the paused sector card.
  function updateTransientEffects(dt, defeatedBoss) {
    if (defeatedBoss && state !== 'paused' && state !== 'mechanicPreview') {
      defeatedBoss.victoryLife = Math.max(0, defeatedBoss.victoryLife - dt);
      if (!defeatedBoss.victoryLife && defeatedBoss.showResults) {
        const showResults = defeatedBoss.showResults;
        defeatedBoss.showResults = null;
        if (state === 'levelclear') showResults();
      }
    }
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
  }
