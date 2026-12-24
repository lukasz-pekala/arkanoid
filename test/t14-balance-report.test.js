const test = require('node:test');
const assert = require('node:assert/strict');
const {simulate, DIFFICULTIES} = require('../scripts/balance-simulation.cjs');
test('report milestones match the deterministic model', () => {
  for (const difficulty of Object.keys(DIFFICULTIES)) {
    const result = simulate({difficulty, levels:24});
    assert.equal(result.rows.slice(0,15).reduce((n,r) => n+r.bricks, 0), 633);
    assert.equal(result.rows[14].cores, 28);
    assert.equal(result.rows[20].purchases.length, 1);
    assert.equal(Object.values(result.owned).reduce((a,b) => a+b, 0), 13);
    assert.equal(result.rows[23].purchases.length, 0);
  }
});
