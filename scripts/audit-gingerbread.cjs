const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8');
const slice = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const holiday = read('595-holiday.js');
const level = read('480-level-setup.js');
const mechanics = read('250-brick-type-mechanics.js');
const rng = fs.readFileSync(path.join(__dirname, '../src/pure/rng.js'), 'utf8');
const { computeUpgradeCost } = require('../src/pure/economy.js');
const upgradesSource = slice(read('320-upgrades.js'), '  const UPGRADES =', '  // Weapon cards');
const upgrades = vm.runInNewContext(upgradesSource + '; UPGRADES');
const weaponSource = slice(read('290-owned-weapons.js'), '  const WEAPON_DEFS =', '  const WEAPON_ORDER');
const weapons = vm.runInNewContext(weaponSource + '; WEAPON_DEFS');
const price = key => computeUpgradeCost(upgrades.find(u => u.key === key), 0);
const coalCost = Number(/case 'naughtyCoal': cores = Math.max\(0, cores - (\d+)\)/.exec(read('420-capsule-effects.js'))[1]);
const { campaignStrategy } = require('../src/pure/campaign-strategies.js');
const rewards = Array.from({ length: 5 }, (_, i) => campaignStrategy(true).levelRules(i + 1).reward);
const context = vm.createContext({
  grinchDarts: [], holidayActive: true, BRICK_ROWS: 5, BRICK_COLS: 10, BRICK_W: 78, BRICK_H: 24,
  BRICK_GAP: 6, BRICK_LEFT: 0, BRICK_TOP: 70, BRICK_COLORS: Array(5).fill(''),
  CHAIN_MIN_ZAPPED: 4, BALL_SPEED_BASE: 400, BALL_SPEED_INCREMENT: 15,
  difficulty: 'medium', gameMode: 'single', dailyChallengeActive: false,
  DIFFICULTY_PRESETS: {medium: {ballSpeedMult: 1, impedimentChance: 0.08}}, performance,
  currentCampaignRules(n) { return campaignStrategy(true).levelRules(n); },
  score: 0, lives: 3, cores: 0, specialMeter: 0, weaponAmmo: {}, holidayRunClean: true,
  paddles: {red: {status: {}}, green: {status: {}}},
  bankEffects: [], hullRipples: [], ball: {}, runStats: {peakCombo: 0, bricksBroken: 0},
  clearSnowRain() {}, resetSalvageBeacon() {}, stopAllRocketFlightSfx() {}, resetBall() {}, queueMechanicPreview() {},
  mutatorMult() { return 1; }, freshLevelStats() { return {}; },
});
vm.runInContext([
  rng, slice(holiday, '  const HOLIDAY_PATTERNS', '  let selectedCampaign'),
  slice(mechanics, '  function pickBrickType', '\n  }'), '\n  }',
  read('260-brick-layout-repair-pass.js'), read('597-snow-contents.js'),
  read('195-coop-stats.js'),
  'function levelRng(n) { return mulberry32(levelSeed(n, {difficulty, gameMode})); }',
  slice(level, '  function buildLevel', '  function resetBall'),
].join('\n'), context);
const levels = [];
for (let n = 1; n <= 5; n++) {
  vm.runInContext(`buildLevel(${n})`, context);
  levels.push({ n, payable: context.bricks.filter(b => b.type !== 'wall').length,
    coal: context.bricks.filter(b => b.snowContents === 'naughtyCoal').length });
}
// Models completed gates. Purchases occur after the indicated gate, in the workshop.
// Gifts after gate 5 are a separate optional parameter. Coal is collected in gate 1 only.
function simulate({coal = 0, restart = false, life = false, policy = 'save', gifts = 0}) {
  let balance = 0, width = 0, launcher = false;
  const rows = [];
  for (const {n, payable} of levels) {
    const start = balance;
    if (restart && n === 1) {
      balance += Math.floor(payable / 2);
      balance = start; // Restart restores level-start currency.
    }
    balance += payable + rewards[n - 1];
    if (n === 1) {
      for (let i = 0; i < coal; i++) balance = Math.max(0, balance - coalCost);
    }
    const before = balance;
    const buys = [];
    if (n < 5 && policy === 'cheap' && n === 1 && balance >= price('paddleWidth')) {
      balance -= price('paddleWidth'); width++; buys.push(`width ${price('paddleWidth')}`);
    }
    if (n < 5 && policy === 'launcher' && !launcher && balance >= weapons.rocket.costs[0]) {
      balance -= weapons.rocket.costs[0]; launcher = true; buys.push(`launcher ${weapons.rocket.costs[0]}`);
    }
    if (n < 5 && policy === 'multiple' && n === 2) {
      for (const [name, cost] of ['paddleWidth', 'shipSpeed', 'dropRate', 'cannonDamage'].map(key => [key, price(key)])) {
        if (balance >= cost) { balance -= cost; buys.push(`${name} ${cost}`); }
      }
    }
    rows.push({level:n, before, buys:buys.join(', '), balance});
  }
  return {rows, afterGifts: balance + gifts, lifeLost: life};
}
const cases = {
  'bez bonusów': {}, 'większość bonusów (bez węgla)': {},
  'jeden węgielek': {coal:1}, 'dwa węgielki': {coal:2},
  'utrata życia': {life:true}, 'restart poziomu 1': {restart:true},
  'najtańsze ulepszenie': {policy:'cheap'}, 'oszczędzanie na wyrzutnię': {policy:'launcher'},
  'kilka zakupów': {policy:'multiple'},
};
const results = Object.fromEntries(Object.entries(cases).map(([name, opts]) => [name, simulate(opts)]));
assert.deepEqual(results['restart poziomu 1'].rows, results['bez bonusów'].rows);
assert.deepEqual(results['utrata życia'].rows, results['bez bonusów'].rows);
assert.equal(results['dwa węgielki'].rows[0].balance, 34);
assert.equal(results['jeden węgielek'].rows[0].balance, 44);
assert.equal(results['kilka zakupów'].rows[1].balance, 25);
assert.equal(simulate({gifts: 7}).afterGifts, results['bez bonusów'].rows[4].balance + 7);
if (require.main === module) {
  console.log('Klocki i węgielki', JSON.stringify(levels));
  console.log(JSON.stringify(results, null, 2));
}
module.exports = { levels, simulate, weapons };
