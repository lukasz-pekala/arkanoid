// Pure achievement/cosmetic-unlock data and rules.
//
// Single source of truth (see the note at the top of rng.js). computeCosmeticUnlockIds is
// named distinctly from the game's own computeUnlockedCosmeticIds() — the game's inlined
// copy defines these, and a thin wrapper with the original name/signature (which reads
// loadAchievements() itself, since that needs localStorage) calls into this pure version.

// Distinct small badge glyph per achievement, instead of one repeated trophy — each reads
// as its own little icon at a glance rather than all achievements looking identical.
const ACHIEVEMENT_BADGES = {
  flawlessHoliday: '🏆', firstWall: '🧱', firstExplosive: '💥', firstGold: '★', firstMetal: '⛭',
  firstConductor: '⚡', combo10: '✦', combo20: '✷', clusterBombs: '🎇', bossDefeated: '👑', chainThroughIce: '⚡❄'
};

// Cosmetic unlocks — tied to achievements. Everyone starts with the default skin/trail;
// clearing the linked achievement unlocks a themed alternate selectable in Settings.
const COSMETIC_DEFS = {
  default: { label: 'Default', color: null },
  aurum:   { label: 'Aurum (clear a Gold brick)', color: '#f0b429', requires: 'firstGold' },
  volt:    { label: 'Volt (discharge a Conductor)', color: '#7af6ff', requires: 'firstConductor' },
  ember:   { label: 'Ember (hit a 20x combo)', color: '#ff6a3c', requires: 'combo20' }
};

// achievements is a plain { [key]: true } map (whatever loadAchievements() returns); defs
// defaults to the real COSMETIC_DEFS but is overridable for tests.
function computeCosmeticUnlockIds(achievements, defs) {
  defs = defs || COSMETIC_DEFS;
  achievements = achievements || {};
  const ids = ['default'];
  for (const id in defs) {
    const def = defs[id];
    if (def.requires && achievements[def.requires]) ids.push(id);
  }
  return ids;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ACHIEVEMENT_BADGES, COSMETIC_DEFS, computeCosmeticUnlockIds };
}
