// Pure seeded-RNG helpers used by level generation and the Daily Challenge.
//
// This file is the single source of truth for this logic. scripts/build.js inlines it into the
// game (see `//@include pure/rng.js` in src/js/230-game-constants.js). Everything here is
// deliberately side-effect-free (no reads of game state, no DOM, no localStorage) so it can be
// unit-tested directly with plain Node — see test/unit.test.js.

// A small, fast, deterministic PRNG (mulberry32). Same seed -> same infinite sequence of
// floats in [0, 1) forever, which is what makes "beat your best time on level 7" a fair
// comparison — every player who plays level 7 (on the same difficulty/mode) sees the same
// brick layout.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIFF_SEED = { easy: 1, medium: 2, hard: 3, veryhard: 4 };

// Pure seed arithmetic for a given level. Everything the real game's levelRng(n) needs is
// passed in explicitly here instead of read from closure state, so the formula itself can be
// tested without spinning up a browser or a full game instance.
function levelSeed(n, opts) {
  opts = opts || {};
  if (opts.dailyChallengeActive) return opts.dailySeedNum * 1000003 + n * 7919;
  return n * 7919 + (DIFF_SEED[opts.difficulty] || 0) * 104729 + (opts.gameMode === 'single' ? 500000 : 0);
}

// `date` is optional (defaults to now) purely so tests can pin a specific day — every real
// call site in the game calls these with no arguments.
function dailyDateKey(date) {
  const d = date || new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dailySeedNumber(date) {
  const d = date || new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { mulberry32, DIFF_SEED, levelSeed, dailyDateKey, dailySeedNumber };
}
