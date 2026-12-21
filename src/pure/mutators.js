// Pure Daily Challenge mutators.
//
// Single source of truth, inlined into the game by scripts/build.js (see
// `//@include pure/mutators.js` in src/js/167-daily-mutator.js) and unit-tested in Node.
// One mutator is picked per calendar day from the same date seed every player gets, so all
// scores on a day's leaderboard were set under identical rules. Mutators change ONLY ball
// speed, paddle width and starting lives — never level layouts (those come from levelSeed), so
// adding or retuning a mutator can't change anyone's brick patterns.
//
// Numbers are a first guess, not measured balance — tune them once there is play data.
// Append new mutators at the END: pickMutatorId indexes by position, so inserting in the middle
// reshuffles which day gets which mutator.

const MUTATORS = [
  { id: 'hyperdrive',    label: 'Hyperdrive',    desc: 'Ball 20% faster, paddle 20% wider',   ball: 1.2,  paddle: 1.2,  lives: 3 },
  { id: 'narrow',        label: 'Narrow Deck',   desc: 'Paddle 25% narrower, 4 lives',        ball: 1.0,  paddle: 0.75, lives: 4 },
  { id: 'featherweight', label: 'Featherweight', desc: 'Ball 20% slower, but only 2 lives',   ball: 0.8,  paddle: 1.0,  lives: 2 },
  { id: 'glass',         label: 'Glass Cannon',  desc: 'One life, paddle 30% wider',          ball: 1.0,  paddle: 1.3,  lives: 1 }
];

// seedNum is dailySeedNumber() (YYYYMMDD). Knuth multiplicative hash so consecutive days don't
// just walk the list in order. Always returns a valid index, for any finite integer input.
function pickMutatorIndex(seedNum, count) {
  const n = count || MUTATORS.length;
  const h = Math.imul(seedNum | 0, 2654435761) >>> 0;
  return (h >>> 8) % n;
}
function pickMutator(seedNum) {
  return MUTATORS[pickMutatorIndex(seedNum)];
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MUTATORS, pickMutatorIndex, pickMutator };
}
