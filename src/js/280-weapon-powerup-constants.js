  // ---------- Weapon / powerup constants (base values; upgrades scale these) ----------
  // PERK_DURATION bumped +25% (9->11.25) on request — bonuses should feel like they last a
  // satisfying while. (An older version of this comment also cited a 12->15 bump; that was
  // fieldDuration, a since-removed upgrade axis — Force Field's hold time is tiered via
  // WEAPON_DEFS.field.holdTime now, not a flat duration, so there's no matching constant left
  // to bump.) Hazards (impediments) deliberately kept at the original, unbumped duration below
  // (IMPEDIMENT_DURATION) — the ask was for perks to last longer, not for Hyper Ball/Sluggish
  // Paddle/Tiny Ball to torment you longer too.
  const PERK_DURATION = 11.25;       // seconds a good paddle/ball status effect lasts
  const IMPEDIMENT_DURATION = 9;     // seconds a hazard paddle/ball status effect lasts (unchanged)
  const PROJECTILE_SPEED = 640;
  const ROCKET_LAUNCH_SPEED = 160;   // slow liftoff off the paddle
  const ROCKET_MAX_SPEED = 620;      // burns up to a fast cruise speed
  const ROCKET_RAMP_TIME = 0.55;     // seconds to reach max speed (quadratic ease-in, like real thrust vs. dwindling mass)
  const CAPSULE_FALL_SPEED = 95;
  const CAPSULE_W = 30, CAPSULE_H = 20;
  const FIELD_RELEASE_BOOST = 1.15;

