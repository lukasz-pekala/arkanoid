  // ---------- Brick type mechanics ----------
  // normal: standard hp brick. ice: frozen overlay (any base type; an ordinary hit cracks the
  // shield off for free, a Fireball hit melts it and damages it in the same hit).
  // metal: extra-tough, shrugs off explosion splash (needs a direct hit). wall: indestructible maze
  // obstacle. explosive: chain-detonates on death, damaging neighbors. gold: low-hp, guarantees a
  // bonus capsule instead of the usual odds. mover: drifts back and forth across its row.
  // conductor: same hp/color as a normal brick of its row, but on death it discharges through
  // every brick it's orthogonally touching that shares its color tier, and the discharge keeps
  // propagating through the whole connected same-color cluster — one well-placed hit can clear
  // an entire color patch at once.
  const BRICK_TYPE_INFO = {
    normal:    { color: null, label: '' },
    metal:     { color: '#8891a3', label: 'METAL' },
    wall:      { color: '#3a3a42', label: 'WALL' },
    explosive: { color: '#b23324', label: 'TNT' },
    gold:      { color: '#e8a416', label: 'GOLD' },
    mover:     { color: null, label: '' },
    conductor: { color: null, label: '' }
  };
  function pickBrickType(rng, n) {
    if (n >= 3 && rng() < 0.045) return 'wall';
    if (n >= 4 && rng() < 0.04) return 'metal';
    if (n >= 2 && rng() < 0.035) return 'gold';
    if (n >= 3 && rng() < 0.04) return 'explosive';
    if (n >= 3 && rng() < 0.045) return 'conductor';
    return 'normal';
  }

