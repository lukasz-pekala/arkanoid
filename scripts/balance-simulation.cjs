const { mulberry32, levelSeed } = require('../src/pure/rng.js');
const { brickGrid, bossBrickGrid } = require('../src/pure/bricks.js');
const { campaignStrategy } = require('../src/pure/campaign-strategies.js');
const { computeUpgradeCost } = require('../src/pure/economy.js');

// Model of classic grid occupancy and independent capsule rolls, not a physics bot.
const DIFFICULTIES = {
  easy: {bonusChance:.34, impedimentChance:.03},
  medium: {bonusChance:.20, impedimentChance:.08},
  hard: {bonusChance:.13, impedimentChance:.14},
  veryhard: {bonusChance:.08, impedimentChance:.17}
};
const UPGRADES = [
  {key:'paddleWidth',base:30,growth:1.55,max:4},
  {key:'cannonDamage',base:45,growth:1.65,max:3},
  {key:'dropRate',base:38,growth:1.55,max:3},
  {key:'shipSpeed',base:30,growth:1.55,max:3}
];
function simulate({seed = 1, levels = 15, difficulty = 'medium', spend = true} = {}) {
  const preset = DIFFICULTIES[difficulty];
  if (!preset || !Number.isInteger(levels) || levels < 1) throw new RangeError('Invalid simulation parameters');
  let cores = 0;
  const owned = Object.fromEntries(UPGRADES.map(d => [d.key, 0]));
  const rows = [];
  for (let n = 1; n <= levels; n++) {
    const rules = campaignStrategy(false).levelRules(n, preset, 3);
    const grid = rules.boss ? bossBrickGrid() : brickGrid(rules.rows, 10, n);
    const bricks = grid.flat().filter(Boolean).length;
    const rng = mulberry32((levelSeed(n, {difficulty, gameMode:'single'}) + seed) >>> 0);
    let bonuses = 0, hazards = 0;
    for (let i = 0; i < bricks; i++) {
      const roll = rng();
      if (roll < preset.bonusChance) bonuses++;
      else if (roll < preset.bonusChance + preset.impedimentChance) hazards++;
    }
    cores += bricks;
    const purchases = [];
    // Fixed greedy policy: buy the cheapest available upgrade at each third level.
    if (spend && n % 3 === 0) {
      while (true) {
        const choices = UPGRADES.filter(d => owned[d.key] < d.max)
          .map(d => ({def:d, cost:computeUpgradeCost(d, owned[d.key])}))
          .sort((a,b) => a.cost - b.cost || a.def.key.localeCompare(b.def.key, 'en'));
        if (!choices.length || choices[0].cost > cores) break;
        const {def, cost} = choices[0];
        cores -= cost; owned[def.key]++; purchases.push(def.key);
      }
    }
    rows.push({level:n, boss:rules.boss, bricks, bonuses, hazards, cores, purchases});
  }
  return {seed, difficulty, rows, owned, cores};
}
module.exports = {simulate, DIFFICULTIES, UPGRADES};
if (require.main === module) {
  for (const difficulty of Object.keys(DIFFICULTIES)) {
    const result = simulate({difficulty});
    console.log(JSON.stringify(result));
  }
}
