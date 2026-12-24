const test = require('node:test');
const assert = require('node:assert/strict');
const {simulate} = require('../scripts/balance-simulation.cjs');
test('simulation is repeatable and conserves earned cores without spending', () => {
  const a = simulate({seed:42, levels:6, spend:false});
  assert.deepEqual(a, simulate({seed:42, levels:6, spend:false}));
  assert.equal(a.cores, a.rows.reduce((sum, r) => sum + r.bricks, 0));
  assert.equal(a.rows[4].boss, true);
});
test('shop purchases respect caps and budgets', () => {
  const a = simulate({levels:30});
  assert.ok(a.cores >= 0);
  assert.ok(a.owned.paddleWidth <= 4 && a.owned.cannonDamage <= 3);
  assert.ok(a.rows.some(r => r.purchases.length));
});
test('invalid inputs are rejected', () => {
  assert.throws(() => simulate({difficulty:'missing'}), RangeError);
  assert.throws(() => simulate({levels:0}), RangeError);
});
