  // ---------- Applying a caught capsule's effect ----------
  function applyCapsule(type, key) {
    const p = paddles[key];
    const info = CAPSULE_INFO[type];
    switch (type) {
      case 'christmasStar': score += 250; break;
      case 'naughtyCoal': cores = Math.max(0, cores - 10); break;
      // Ammo tops up the team's shared stockpile for that weapon (ownership/tier are shared
      // team state too — see the WEAPON_DEFS note above) rather than arming whichever paddle
      // happened to catch it; either player can immediately switch to it and use the ammo.
      case 'ammoGun': weaponAmmo.gun = Math.min(999, weaponAmmo.gun + STARTING_GUN_AMMO); break; // a pack of 20, same size as the starting stockpile
      case 'ammoRocket': weaponAmmo.rocket = Math.min(999, weaponAmmo.rocket + 1); break;
      case 'widepaddle': p.status.wide = PERK_DURATION; p.status.shrink = 0; break;
      case 'quickpaddle': p.status.quick = PERK_DURATION; p.status.slow = 0; break;
      case 'freezepaddle': p.status.freeze = 0.5; break; // 50% shorter than the original 1.0s stun
      case 'shrinkpaddle': p.status.shrink = IMPEDIMENT_DURATION; p.status.wide = 0; break;
      case 'slowpaddle': p.status.slow = IMPEDIMENT_DURATION; p.status.quick = 0; break;
      case 'bigball': ballStatus.big = PERK_DURATION; ballStatus.small = 0; break;
      case 'smallball': ballStatus.small = IMPEDIMENT_DURATION; ballStatus.big = 0; break;
      case 'slowball': ballStatus.slow = PERK_DURATION; ballStatus.fast = 0; sfx.slowDown(); break;
      case 'fastball': ballStatus.fast = IMPEDIMENT_DURATION; ballStatus.slow = 0; sfx.speedUp(); break;
      case 'phaseball': ballStatus.phase = PERK_DURATION; break;
      // Fireball isn't time-based (it's spent per-hit, not per-second) — "+25% base duration"
      // for it means +25% more charges per pickup instead: 3 -> 4.
      case 'explosiveball': ballStatus.explosiveCharges = Math.min(9, ballStatus.explosiveCharges + 4); break;
      case 'multiball': spawnExtraBalls(2); break;
      case 'netbarrier': barrierTimeLeft = PERK_DURATION; break;
      case 'extralife': lives += 1; sfx.extraLife(); break;
    }
    if (info.kind === 'impediment') levelStats.impedimentsCaught++;
    spawnParticles(p.x + p.width / 2, PADDLE_Y, info.color);
    // VFX: bonus catches get an extra twinkly sparkle layer on top of the generic circle-burst
    // above — that generic burst already fires for every catch, bonus or hazard alike, so
    // there was previously no visual distinction between catching something good and catching
    // something bad beyond the capsule's own color. This gives "that one was a GOOD catch" a
    // small positive-reinforcement flourish a hazard catch doesn't get.
    if (info.kind === 'bonus') {
      spawnParticles(p.x + p.width / 2, PADDLE_Y, '#ffffff', { kind: 'shard', count: 6, life: 0.3, size: 1.8, speedMin: 50, speedMax: 140, spin: 10, angleMin: -Math.PI, angleMax: 0 });
    }
    // extraLife/slowball/fastball each have their own dedicated cue above instead of the
    // generic pickup click, so skip it for those.
    if (type !== 'extralife' && type !== 'slowball' && type !== 'fastball') sfx.capsule();
    vibrate(info.kind === 'impediment' ? [15, 30, 15] : 15);
    if (pickupToasts) showToast(`${(holidayActive && holidayPickupName(type)) || info.name}!`);
  }

