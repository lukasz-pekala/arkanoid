  // ---------- Brick-layout repair pass ----------
  // Two placement guarantees pickBrickType's independent per-cell rolls don't enforce on their
  // own, applied to the completed per-cell grid AFTER the whole level is generated (never
  // consumes rng, so it can't disturb the deterministic type/hp sequence buildLevel and
  // previewLevelLayout already rely on to stay in lockstep — it's a pure post-process over
  // their finished output):
  //   1. No brick is vertically sandwiched between two Wall (indestructible) bricks — at most
  //      one of the cells directly above/below it may be Wall. The lower of the pair is the one
  //      downgraded (to a same-row-tier 'normal' brick), since the paddle/ball approach from
  //      below, so keeping the top guard and clearing the bottom one leaves the brick reachable
  //      from the direction play actually comes from.
  //   2. Every Conductor brick has enough same-tier normal/mover/conductor neighbors — directly
  //      or indirectly connected — for zapChain's own CHAIN_MIN_ZAPPED gate to actually fire.
  //      Below that threshold the chain silently does nothing (see zapChain below), so a
  //      Conductor with too small a same-tier cluster around it would just be a normal brick
  //      that happens to look different. Only Wall/Metal/Gold/Explosive neighbors (never an
  //      off-tier normal/mover/conductor brick, which could belong to some OTHER conductor's
  //      already-valid cluster) are converted, greedily growing the cluster outward until the
  //      chain would fire or the pattern runs out of convertible neighbors to grow into.
  // grid is row-major: grid[r][c] is null/undefined (no brick there) or an object with
  // .type, .baseHp (the row-based hp a 'normal' brick there would have, regardless of what its
  // current type's own hp override is) and .frozen. Cells this pass converts are marked
  // ._repaired so callers know to re-derive their real hp/frozen fields from the new type.
  function tierForBaseHp(baseHp) { return Math.min(baseHp - 1, BRICK_COLORS.length - 1); }
  function repairBrickLayout(grid, rows, cols) {
    const at = (r, c) => (r >= 0 && r < rows && c >= 0 && c < cols) ? grid[r][c] : null;
    // Pass 1: de-sandwich.
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c], above = at(r - 1, c), below = at(r + 1, c);
        if (!cell || cell.type === 'wall' || !above || !below) continue;
        if (above.type === 'wall' && below.type === 'wall') {
          below.type = 'normal';
          below.frozen = false;
          below._repaired = true;
        }
      }
    }
    // Pass 2: guarantee every Conductor's chain has somewhere to go.
    const NEIGHBOR_OFFSETS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const isZappableCell = (cell, tier) => !!cell &&
      (cell.type === 'normal' || cell.type === 'mover' || cell.type === 'conductor') &&
      tierForBaseHp(cell.baseHp) === tier;
    // Every cell reachable from (startR, startC) through orthogonally-connected same-tier
    // zappable cells — the exact same rule zapChain's own BFS uses at runtime. Re-run after
    // every single growth conversion below (not just extended by hand), since converting one
    // blocker can newly connect the source to a whole pocket of pre-existing same-tier cells
    // beyond it that were never reachable before — those need to count too, not just the one
    // cell that was actually converted.
    function bfsCluster(startR, startC, tier) {
      const visited = new Set([startR + ',' + startC]);
      const cluster = [];
      let frontier = [[startR, startC]];
      while (frontier.length) {
        const next = [];
        for (const [cr, cc] of frontier) {
          for (const [dr, dc] of NEIGHBOR_OFFSETS) {
            const nr = cr + dr, nc = cc + dc, key = nr + ',' + nc;
            if (visited.has(key) || !isZappableCell(at(nr, nc), tier)) continue;
            visited.add(key);
            next.push([nr, nc]);
            cluster.push([nr, nc]);
          }
        }
        frontier = next;
      }
      return { visited, cluster };
    }
    // Gold and other Conductors are deliberately excluded from growth — Gold is a scarce
    // guaranteed-bonus-capsule brick (see pickBrickType) a level might only have one of, and
    // eating a second Conductor would erase its own separate chain-zap identity entirely.
    // Everything else is fair game: Wall/Metal/Explosive outright (their type changes), and an
    // off-tier Normal/Mover brick too (only its hp/tier is retuned, a much smaller change) —
    // needed for the sparse hand-authored boss pattern, where a Conductor near its edge can
    // have too few same-row/column cells for Wall/Metal/Explosive alone to ever reach 4.
    // A cell that's already part of an earlier Conductor's validated cluster (see _zapTier
    // claiming below) is off-limits here — otherwise a LATER Conductor's growth could "steal"
    // a cell a previous Conductor was already counting on, silently shrinking that first
    // Conductor's cluster back below CHAIN_MIN_ZAPPED after it had already passed.
    const isConvertible = (cell, tier) => !!cell && cell.type !== 'gold' && cell.type !== 'conductor' &&
      (cell._zapTier === undefined || cell._zapTier === tier) &&
      !((cell.type === 'normal' || cell.type === 'mover') && tierForBaseHp(cell.baseHp) === tier);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const src = grid[r][c];
        if (!src || src.type !== 'conductor') continue;
        const tier = tierForBaseHp(src.baseHp);
        let { visited, cluster } = bfsCluster(r, c, tier);
        // Grow outward from the whole (source + cluster) footprint, converting the nearest
        // eligible neighbor one cell at a time, then re-deriving the real cluster from scratch
        // each time (see bfsCluster above), until the chain would fire or nothing's left to
        // grow into.
        let guard = 0; // rows*cols is always small and finite — this is just a hard backstop
        while (cluster.length < CHAIN_MIN_ZAPPED && guard++ < rows * cols) {
          const footprint = [[r, c]].concat(cluster);
          let grown = false;
          for (const [fr, fc] of footprint) {
            if (grown) break;
            for (const [dr, dc] of NEIGHBOR_OFFSETS) {
              const nr = fr + dr, nc = fc + dc, key = nr + ',' + nc;
              if (visited.has(key)) continue;
              const candidate = at(nr, nc);
              if (!isConvertible(candidate, tier)) continue;
              candidate.type = 'normal';
              candidate.baseHp = tier + 1;
              candidate.frozen = false;
              candidate._repaired = true;
              grown = true;
              break;
            }
          }
          if (!grown) break; // pattern has no more convertible neighbors to grow into
          ({ visited, cluster } = bfsCluster(r, c, tier));
        }
        if (cluster.length >= CHAIN_MIN_ZAPPED) {
          // Claim every member so a later Conductor's growth pass can't repurpose them —
          // see isConvertible's _zapTier check above.
          for (const [nr, nc] of cluster) at(nr, nc)._zapTier = tier;
        } else {
          // A handful of LEVEL_PATTERNS place cells with no orthogonal neighbor at all (a true
          // single-cell island in that pattern) — there's nothing adjacent to grow into no
          // matter what, so the chain could never fire there regardless of tier/hp juggling.
          // Demoting the brick itself to 'normal' is the honest fix in that specific case: a
          // Conductor that can never chain isn't really a Conductor, it's a normal brick
          // wearing the wrong paint, so it stops being one instead of staying a broken promise
          // of a chain reaction. Its (unclaimed) partial cluster stays fair game for others.
          src.type = 'normal';
          src._repaired = true;
        }
      }
    }
  }

