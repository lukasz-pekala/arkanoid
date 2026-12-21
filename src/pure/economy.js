// Pure cost-curve math for the between-run shop (Supply Depot).
//
// Single source of truth (see the note at the top of rng.js). Named distinctly from the
// game's own upgradeCost()/extraLifeCost() — the game's inlined copy defines these, and
// thin wrappers with the original names/signatures call into them, so nothing else in the file
// had to change.

// def is one entry from the game's UPGRADES array ({ base, growth, ... }); currentLevel is how
// many times that upgrade has already been bought (0-indexed, i.e. upgrades[def.key]).
function computeUpgradeCost(def, currentLevel) {
  return Math.round(def.base * Math.pow(def.growth, currentLevel));
}

// extraLivesBought is how many extra lives have already been purchased this run.
function computeExtraLifeCost(extraLivesBought, baseCost, growth) {
  return Math.round(baseCost * Math.pow(growth, extraLivesBought));
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { computeUpgradeCost, computeExtraLifeCost };
}
