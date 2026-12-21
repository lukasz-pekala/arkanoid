  // ---------- Owned weapons (Aug 2026 redesign) ----------
  // Weapons used to be temporary capsule-drop buffs (catch one, it works for ~15s, then it's
  // gone). Per feedback, they're now permanent purchases from the between-level shop instead:
  // Single Cannon starts owned and free; Double Cannon, Rocket Launcher and Force Field are
  // bought with cores. Each has up to 2 further tiers on top of the unlock itself (3 total).
  // Ownership/tier/ammo are shared team state (same as every other shop upgrade — Co-op is one
  // shared economy, not per-player loadouts); which owned weapon is actively equipped is a
  // per-paddle choice instead, so both players can wield something different at once.
  //
  // `costs` is the cores price to go from the current tier to the next: costs[0] buys tier 1
  // (ownership itself — 0 for Single Cannon, which starts already owned), costs[1] buys tier 2,
  // costs[2] buys tier 3 (max). `cooldown`/`holdTime`/`blastRadius` arrays are indexed by
  // (tier - 1), i.e. the tier-1 (base) value is index 0.
  // STARTING_GUN_AMMO / GUN_AMMO_PACK sizes are referenced from both WEAPON_DEFS (per-shot
  // cost) and the shop's ammo-purchase cards further down, so they're pulled out as their own
  // constants rather than buried as magic numbers in two different places.
  const STARTING_GUN_AMMO = 20;
  const WEAPON_DEFS = {
    cannon: {
      name: 'Single Cannon', icon: '▲', color: '#ffb35c', projectiles: 1, ammoPerShot: 1,
      // Single and Double Cannon draw from the SAME shared ammo pool (ammoPool: 'gun') rather
      // than each having their own — Double Cannon just burns through it twice as fast per
      // trigger (2 projectiles = 2 ammoPerShot), since it's the same rounds, just fired from
      // two barrels at once instead of one.
      cooldown: [0.30, 0.24, 0.195], costs: [0, 40, 64], ammoPool: 'gun'
    },
    doublecannon: {
      name: 'Double Cannon', icon: '▲▲', color: '#ff8c3c', projectiles: 2, ammoPerShot: 2,
      cooldown: [0.30, 0.24, 0.195], costs: [60, 45, 72], ammoPool: 'gun'
    },
    rocket: {
      // icon is a monochrome glyph like every other capsule/weapon icon in the game (not an
      // emoji — emoji ignore the shop card's icon-box styling and render as a jarring full-
      // color sprite next to the other three monochrome ones).
      name: 'Rocket Launcher', icon: '◆', color: '#ff5c3c', projectiles: 1, isRocket: true, ammoPerShot: 1,
      // Per design: fire rate stays flat (slow) across tiers — the upgrade axis for Rocket is
      // blast radius, not speed (TNT brick's own blast, for reference, is 95px). Buying a
      // radius tier (2 or 3) also grants +1 rocket — see buyWeaponTier().
      // BUGFIX: brick spacing is 84px center-to-center horizontally but only 30px vertically
      // (BRICK_W+GAP vs BRICK_H+GAP), so a circular blast radius reaches "one row up/down"
      // long before it reaches "one column over." The old tier-1 radius (70) and TNT's old
      // radius (80) both landed inside that gap — closer to a brick one column away (84px)
      // than the radius covered — so a blast never destroyed the bricks immediately beside it
      // sideways, only above/below, which read as "the explosion clearly missed something
      // right next to it." 95px clears the full immediate ring (all 8 neighbors, including the
      // 89px diagonal) at every tier; 120/150 scale further out from there.
      cooldown: [1.6, 1.6, 1.6], blastRadius: [95, 120, 150], costs: [90, 60, 96], ammoPool: 'rocket'
    },
    field: {
      name: 'Force Field', icon: '⬡', color: '#5cc9ff', isField: true,
      // Tiers extend the per-catch hold time instead of an overall duration, now that owning
      // it is permanent rather than a ticking-down buff (was "+3s duration" per tier before).
      // No ammoPool — catching the ball isn't a consumable action.
      holdTime: [0.45, 0.60, 0.75], costs: [60, 38, 59]
    }
  };
  const WEAPON_ORDER = ['cannon', 'doublecannon', 'rocket', 'field']; // cycle/direct-select order, both players
  let weaponsOwned = { cannon: true, doublecannon: false, rocket: false, field: false };
  let weaponTiers = { cannon: 1, doublecannon: 0, rocket: 0, field: 0 }; // 0 = not owned, 1..3 = current tier
  // 'gun' is the shared Single/Double Cannon pool (starts loaded, per user request — no more
  // infinite-ammo default); 'rocket' is separate and starts empty until unlocked/found/bought.
  let weaponAmmo = { gun: STARTING_GUN_AMMO, rocket: 0 };
  let HOLD_TIME = WEAPON_DEFS.field.holdTime[0]; // how long Force Field holds the ball before auto-release; recomputed by tier

  // Every capsule type: bonuses (good, solid glow) and impediments (hazards, dashed glow).
  // Weapons themselves are no longer capsule drops (see above) — only their ammo is. 'ammoGun'
  // is a single generic drop (pack of 20) since Single/Double Cannon now share one pool.
  const BONUS_TYPES = ['ammoGun', 'ammoRocket', 'widepaddle', 'quickpaddle', 'bigball', 'multiball', 'slowball', 'explosiveball', 'phaseball', 'netbarrier'];
  const IMPEDIMENT_TYPES = ['freezepaddle', 'shrinkpaddle', 'slowpaddle', 'fastball', 'smallball'];
  // labels are small monochrome glyphs (not emoji — emoji ignore canvas fillStyle and
  // render inconsistently), chosen to hint at the effect rather than just naming it
  // Every glyph here must be unique across the whole table — it used to have two real
  // collisions ('◐' on three different capsules, '⚡' on two), which meant a player could
  // not tell Force Field from Slow Ball from Sluggish Paddle at a glance, or Quick Paddle
  // (good) from Hyper Ball (bad) at all. Revised so every icon reads as its own effect.
  const CAPSULE_INFO = {
    ammoGun:          { label: '▲+', color: '#ffb35c', kind: 'bonus',      name: 'Ammo (x20)' },
    ammoRocket:       { label: '◆+', color: '#ff5c3c', kind: 'bonus',      name: 'Rocket Ammo' },
    widepaddle:    { label: '↔', color: '#8cff5c', kind: 'bonus',      name: 'Wide Paddle' },
    quickpaddle:   { label: '>>', color: '#5cffe0', kind: 'bonus',      name: 'Quick Paddle' },
    bigball:       { label: '◉', color: '#e8e8ff', kind: 'bonus',      name: 'Big Ball' },
    multiball:     { label: '✳', color: '#ffe85c', kind: 'bonus',      name: 'Multiball' },
    slowball:      { label: '⏳', color: '#a8b0ff', kind: 'bonus',      name: 'Slow Ball' },
    explosiveball: { label: '✷', color: '#ff6a3c', kind: 'bonus',      name: 'Fireball' },
    phaseball:     { label: '◌', color: '#c85cff', kind: 'bonus',      name: 'Phase Ball' },
    netbarrier:    { label: '≡', color: '#5cffb0', kind: 'bonus',      name: 'Safety Net' },
    extralife:     { label: '♥', color: '#ff4d6d', kind: 'bonus',      name: 'Extra Life' },
    freezepaddle:  { label: '❄', color: '#7ad4ff', kind: 'impediment', name: 'Frozen Paddle' },
    shrinkpaddle:  { label: '⇥⇤', color: '#ff5c9c', kind: 'impediment', name: 'Shrink Paddle' },
    slowpaddle:    { label: '<<', color: '#b05cff', kind: 'impediment', name: 'Sluggish Paddle' },
    fastball:      { label: '⚡', color: '#ff3c3c', kind: 'impediment', name: 'Hyper Ball' },
    smallball:     { label: '○', color: '#ff8c8c', kind: 'impediment', name: 'Tiny Ball' }
  };
  let CAPSULE_DROP_CHANCE = DIFFICULTY_PRESETS.medium.bonusChance;
  let IMPEDIMENT_DROP_CHANCE = DIFFICULTY_PRESETS.medium.impedimentChance;
  let CANNON_DAMAGE = 1;

