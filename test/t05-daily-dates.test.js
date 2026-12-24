'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { dailyDateKey, dailySeedNumber, levelSeed } = require('../src/pure/rng.js');
const { streakDayDiff, nextDailyStreak } = require('../src/pure/streak.js');
test('local dates and seeds agree across midnight and year boundaries', () => {
  for (const [date, key, seed] of [
    [new Date(2026, 11, 31, 23, 59, 59), '2026-12-31', 20261231],
    [new Date(2027, 0, 1, 0, 0, 0), '2027-01-01', 20270101],
    [new Date(2028, 1, 29, 12), '2028-02-29', 20280229]
  ]) {
    assert.equal(dailyDateKey(date), key);
    assert.equal(dailySeedNumber(date), seed);
    assert.equal(levelSeed(2, { dailyChallengeActive: true, dailySeedNum: seed }), seed * 1000003 + 2 * 7919);
  }
});
test('calendar differences ignore DST and reject invalid dates', () => {
  assert.equal(streakDayDiff('2026-03-08', '2026-03-09'), 1);
  assert.equal(streakDayDiff('2026-11-01', '2026-11-02'), 1);
  assert.equal(streakDayDiff('2026-12-31', '2027-01-01'), 1);
  assert.equal(streakDayDiff('2027-02-29', '2027-03-01'), null);
  assert.equal(streakDayDiff('2026-13-01', '2027-01-01'), null);
  assert.equal(streakDayDiff('2026-01-00', '2026-01-01'), null);
});
test('streak handles repeats, gaps and backwards clock', () => {
  const prior = { last: '2028-02-28', streak: 3, best: 4 };
  const leap = nextDailyStreak(prior, '2028-02-29');
  assert.deepEqual(leap, { last: '2028-02-29', streak: 4, best: 4 });
  assert.deepEqual(nextDailyStreak(leap, '2028-02-29'), leap);
  assert.equal(nextDailyStreak(leap, '2028-03-02').streak, 1);
  assert.equal(nextDailyStreak(leap, '2028-02-28').streak, 1);
});
