const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('each ball tracks its own co-op handoffs and resets independently', () => {
  const events = [];
  const c = vm.createContext({
    gameMode: 'coop', paddleAssistCalloutCount: 0, PADDLE_ASSIST_CALLOUT_MAX: 3,
    sfx: { paddleAssist: () => events.push('assist') },
    showToast: () => events.push('toast')
  });
  vm.runInContext(fs.readFileSync('src/js/195-coop-stats.js', 'utf8'), c);
  const a = {}, b = {};
  c.handleCoopPaddleReturn(a, 'red');
  c.handleCoopPaddleReturn(b, 'green');
  assert.equal(events.length, 0);
  c.handleCoopPaddleReturn(a, 'green');
  c.handleCoopPaddleReturn(b, 'green');
  assert.deepEqual(events, ['assist', 'toast']);
  assert.equal(c.snapshotCoopStats().green.returns, 3);
  assert.equal(c.snapshotCoopStats().green.assists, 1);
  // A promoted extra ball keeps its own history; a fresh ball has none.
  c.handleCoopPaddleReturn(b, 'red');
  c.handleCoopPaddleReturn({}, 'green');
  assert.equal(c.snapshotCoopStats().red.assists, 1);
  assert.equal(events.length, 4);
  c.gameMode = 'single';
  c.handleCoopPaddleReturn({}, 'red');
  assert.equal(c.snapshotCoopStats().red.returns, 2);
});

test('restart restores counters and invalid snapshots are sanitized', () => {
  const c = vm.createContext({});
  vm.runInContext(fs.readFileSync('src/js/195-coop-stats.js', 'utf8'), c);
  c.recordCoopReturn('red', null, 'coop');
  const snapshot = c.snapshotCoopStats();
  c.recordCoopReturn('green', 'red', 'coop');
  c.restoreCoopStats(snapshot);
  assert.equal(c.snapshotCoopStats().green.returns, 0);
  c.restoreCoopStats({ red: { returns: -1, assists: NaN } });
  assert.equal(c.snapshotCoopStats().red.returns, 0);
});
