  // ---------- Conductor brick chain zap ----------
  // A Conductor brick shares its color/hp tier with normal bricks in the same row. On death
  // it can discharge through every brick it's directly (orthogonally) touching that's still
  // the same tier, then keep flood-filling outward through that connected same-color cluster
  // — so it can sweep an entire patch in one hit, not just its immediate neighbors. Metal,
  // wall, gold and explosive bricks never derive a tier from BRICK_COLORS, so they're
  // naturally excluded; a still-frozen brick is explicitly excluded too — the chain isn't a
  // substitute for actually cracking the ice — so the chain only ever runs through unfrozen
  // normal/mover/conductor bricks.
  //
  // The chain only fires if it finds at least CHAIN_MIN_ZAPPED connected bricks (not
  // counting the conductor itself) — a genuine "chain reaction," not a single stray brick
  // getting a bonus kill. Below that threshold the conductor just breaks like a plain brick,
  // no zap, no zap SFX/VFX, since nothing chained.
  //
  // Cross-mechanic synergy: a frozen same-tier brick is a valid link in the chain, not a dead
  // end — the charge shatters its ice on the way through (and keeps propagating past it to
  // whatever same-tier bricks are on the other side), rather than the chain just stopping at
  // the first iced brick it meets the way it originally did.
  const CHAIN_MIN_ZAPPED = 4;
  function zapChain(source) {
    const tier = Math.min(source.maxHp - 1, BRICK_COLORS.length - 1);
    const cellW = BRICK_W + BRICK_GAP, cellH = BRICK_H + BRICK_GAP;
    const isZappable = (ob) => ob.alive &&
      (ob.type === 'normal' || ob.type === 'mover' || ob.type === 'conductor') &&
      Math.min(ob.maxHp - 1, BRICK_COLORS.length - 1) === tier;
    // BUGFIX: adjacency used to compare live ob.x/cur.x directly, which is the brick's
    // currently-ANIMATED screen position. That's fine for every brick except type 'mover' —
    // movers oscillate +/-26px off their actual grid slot (moveRange, see update()'s
    // `b.x = b.moveOrigin + sin(...) * b.moveRange`), while the tolerance below is only +/-4px.
    // A mover was therefore "connected" to its grid neighbors for only a brief instant each
    // oscillation cycle (when the sine crossed zero) and disconnected the rest of the time,
    // so a chain touching a mover randomly dropped it (and anything only reachable through
    // it) depending on exactly when the conductor happened to die. gridX resolves each brick
    // back to its stable logical grid x — moveOrigin for a mover, the (already-stationary) x
    // for everything else — so connectivity is judged by grid layout, not by where a mover
    // happens to be mid-wobble at this exact instant.
    const gridX = (ob) => ob.type === 'mover' ? ob.moveOrigin : ob.x;
    const visited = new Set([source]);
    let frontier = [source];
    const zapped = [];
    const edges = []; // [fromBrick, toBrick] pairs, for drawing arcs along the real chain path
    while (frontier.length) {
      const next = [];
      for (const cur of frontier) {
        for (const ob of bricks) {
          if (visited.has(ob) || !isZappable(ob)) continue;
          const dx = Math.abs(gridX(ob) - gridX(cur)), dy = Math.abs(ob.y - cur.y);
          const orthoNeighbor = (dx < 4 && Math.abs(dy - cellH) < 4) || (dy < 4 && Math.abs(dx - cellW) < 4);
          if (!orthoNeighbor) continue;
          visited.add(ob);
          next.push(ob);
          zapped.push(ob);
          edges.push([cur, ob]);
        }
      }
      frontier = next;
    }
    if (zapped.length < CHAIN_MIN_ZAPPED) return; // not enough of a chain — conductor just breaks plain

    const meterBeforeChain = specialMeter; // see ZAP_CHAIN_METER_CAP above
    let frozenShattered = 0;
    resetSalvageBeacon();
    for (const ob of zapped) {
      ob.alive = false;
      score += registerBrickKill();
      cores += 1;
      runStats.bricksBroken += 1;
      spawnParticles(ob.x + ob.w / 2, ob.y + ob.h / 2, BRICK_COLORS[tier]);
      spawnParticles(ob.x + ob.w / 2, ob.y + ob.h / 2, '#eafcff', { kind: 'spark', count: 4, life: 0.2, speedMin: 90, speedMax: 200 });
      spawnScoreFlyers(ob.x + ob.w / 2, ob.y + ob.h / 2, BRICK_COLORS[tier]);
      spawnCapsule(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.wasFrozen);
      if (ob.frozen) {
        // Shattered on the way through, not skipped — an extra icy burst layered on top of
        // the chain's usual spark/color burst for this specific link.
        ob.frozen = false;
        frozenShattered++;
        spawnParticles(ob.x + ob.w / 2, ob.y + ob.h / 2, '#bfe8ff', { kind: 'shard', count: 8, life: 0.4, size: 2.5, speedMin: 70, speedMax: 190, spin: 8 });
        spawnSnow(ob.x + ob.w / 2, ob.y, 5);
      }
    }
    if (frozenShattered > 0) { sfx.iceCrack(); unlockAchievement('chainThroughIce', 'Chain shattered ice in its path!'); }
    // Claw back any meter gain past the per-chain cap — the loop above ran registerBrickKill()
    // once per zapped brick, which fills the meter same as a real-time combo would, but did it
    // in a single instant instead of over the level.
    const chainMeterGain = specialMeter - meterBeforeChain;
    if (chainMeterGain > ZAP_CHAIN_METER_CAP) {
      specialMeter = Math.min(SPECIAL_METER_MAX, meterBeforeChain + ZAP_CHAIN_METER_CAP);
      updateHud();
    }
    // PLAY: meter fill-rate feedback — a chain kill fills a meaningful chunk of the special
    // meter in a single instant (up to ZAP_CHAIN_METER_CAP at once), which used to look
    // identical to the bar just smoothly creeping up from ordinary trickle kills. A brief
    // bright flash class on the meter itself (see specialMeterBarEl.classList below and its
    // CSS) makes a chain-fed jump read as a distinct "big feed" event.
    if (specialMeter > meterBeforeChain) {
      meterChainFlashTime = METER_CHAIN_FLASH_DURATION;
    }
    // Static-charge arcs along every discovered link — the whole chain visibly lights up and
    // dies together in the same instant, rather than reading as separate isolated pops.
    for (const [from, to] of edges) {
      spawnZapArc(from.x + from.w / 2, from.y + from.h / 2, to.x + to.w / 2, to.y + to.h / 2);
    }
    for (const ob of zapped) spawnZapGlow(ob.x + ob.w / 2, ob.y + ob.h / 2);
    spawnZapGlow(source.x + source.w / 2, source.y + source.h / 2); // the conductor itself was part of the chain too
    triggerShake(Math.min(4 + zapped.length, 12), 0.18);
    if (zapped.length >= CHAIN_MIN_ZAPPED + 2) bigKillPulseTime = BIG_KILL_PULSE_DURATION;
    hapticForKill(zapped.length + 1); // +1 for the conductor brick itself, already dead by this point
    sfx.electricZap();
    // A quick ascending run, one note per zapped brick (capped so a huge cluster doesn't
    // turn into a long arpeggio) — gives the cascade audio scale matching the arc VFX, so a
    // 4-brick chain sounds smaller than a 12-brick one.
    sfx.chainRise(zapped.length);
  }

  // PLAY: Conductor-chain preview — a read-only version of zapChain's own connectivity walk
  // (same tier rule, same orthogonal-neighbor test), with none of its side effects: no brick
  // death, no score/meter/sfx. Lets a player see, before ever hitting it, roughly how big a
  // chain a given Conductor brick would actually trigger — useful for choosing which of
  // several Conductor bricks on screen to aim for. Re-walked fresh each call rather than
  // cached, since a level's alive-brick count rarely exceeds a few dozen.
  function previewZapChain(source) {
    const tier = Math.min(source.maxHp - 1, BRICK_COLORS.length - 1);
    const cellW = BRICK_W + BRICK_GAP, cellH = BRICK_H + BRICK_GAP;
    const isZappable = (ob) => ob.alive &&
      (ob.type === 'normal' || ob.type === 'mover' || ob.type === 'conductor') &&
      Math.min(ob.maxHp - 1, BRICK_COLORS.length - 1) === tier;
    // Same gridX fix as zapChain() itself — see the comment there. Kept identical so the
    // preview outline always predicts exactly the chain zapChain() will actually cut.
    const gridX = (ob) => ob.type === 'mover' ? ob.moveOrigin : ob.x;
    const visited = new Set([source]);
    let frontier = [source];
    const zapped = [];
    while (frontier.length) {
      const next = [];
      for (const cur of frontier) {
        for (const ob of bricks) {
          if (visited.has(ob) || !isZappable(ob)) continue;
          const dx = Math.abs(gridX(ob) - gridX(cur)), dy = Math.abs(ob.y - cur.y);
          const orthoNeighbor = (dx < 4 && Math.abs(dy - cellH) < 4) || (dy < 4 && Math.abs(dx - cellW) < 4);
          if (!orthoNeighbor) continue;
          visited.add(ob);
          next.push(ob);
          zapped.push(ob);
        }
      }
      frontier = next;
    }
    return zapped;
  }

