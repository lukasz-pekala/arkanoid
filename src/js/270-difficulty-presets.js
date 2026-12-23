  // ---------- Difficulty presets ----------
  // bonusChance/impedimentChance are per-brick-kill capsule drop odds; ballSpeedMult scales BALL_SPEED_BASE.
  const DIFFICULTY_PRESETS = {
    easy:     { label: 'Easy',      bonusChance: 0.34, impedimentChance: 0.03, ballSpeedMult: 0.95 },
    medium:   { label: 'Medium',    bonusChance: 0.20, impedimentChance: 0.08, ballSpeedMult: 1.00 },
    hard:     { label: 'Hard',      bonusChance: 0.13, impedimentChance: 0.14, ballSpeedMult: 1.02 },
    // impedimentChance used to flatline at 0.14 for both Hard and Very Hard — every other axis
    // here strictly worsens tier over tier, so Very Hard's hazard-drop rate gets the same bump.
    veryhard: { label: 'Very Hard', bonusChance: 0.08, impedimentChance: 0.17, ballSpeedMult: 1.05 }
  };
  // A subtle accent-color shift by difficulty (medium keeps the game's original purple) so
  // the UI itself hints at stakes — cooler/calmer for Easy, hotter/more urgent for Very Hard.
  const DIFFICULTY_THEME = {
    easy:     { accent: '#5cd97a', accent2: '#2f9c52' },
    medium:   { accent: '#8a5bff', accent2: '#5b2fc7' },
    hard:     { accent: '#ff9c5c', accent2: '#c75b2f' },
    veryhard: { accent: '#ff5c6c', accent2: '#c72f3f' }
  };
  function applyDifficultyTheme() {
    syncDifficultySlider();
    const theme = DIFFICULTY_THEME[difficulty] || DIFFICULTY_THEME.medium;
    document.documentElement.style.setProperty('--accent', theme.accent);
    document.documentElement.style.setProperty('--accent2', theme.accent2);
  }
  // GFX: small hex->rgb helper, used by anything blending toward the difficulty theme colors
  // (row bands, level-clear flash) since canvas fillStyle needs an rgba() string to fade alpha.
  function hexToRgb(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : { r: 255, g: 255, b: 255 };
  }
  // VFX: a weapon's muzzle-flash tint — its own WEAPON_DEFS color blended most of the way
  // toward white, so the flash still reads as "hot" (a flash that's pure weapon-color looks
  // like a colored blob, not a burst of light) while still visibly carrying that weapon's
  // identity instead of every weapon flashing the exact same fixed cream/orange regardless of
  // what's actually equipped (see drawTurret()).
  function flashColorFor(hex) {
    const c = hexToRgb(hex);
    const mix = (v) => Math.round(v + (255 - v) * 0.6);
    return `rgb(${mix(c.r)},${mix(c.g)},${mix(c.b)})`;
  }

