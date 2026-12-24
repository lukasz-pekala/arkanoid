const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('src/js/575-boss-feedback.js', 'utf8');
const state = vm.runInNewContext(source + '\n bossFeedbackState');
const boss = { alive: true, isBoss: true, hp: 100, maxHp: 100, bossAttackTimer: 2 };
test('boss damage thresholds and dead bosses', () => {
  assert.equal(state(boss).damage, 0);
  assert.equal(state({...boss, hp: 50}).damage, 1);
  assert.equal(state({...boss, hp: 25}).damage, 2);
  assert.equal(state({...boss, alive: false}), null);
});
test('warning follows simulation timer and clears after attack', () => {
  assert.equal(state({...boss, bossAttackTimer: 1.2}).warning, 1);
  assert.equal(state({...boss, bossAttackTimer: 0.4}).warning, 2);
  assert.equal(state({...boss, bossAttackTimer: 0}).warning, 0);
  assert.equal(state({...boss, bossAttackTimer: 6}).warning, 0);
});
