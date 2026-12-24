'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const rally = require('../src/pure/rally.js');
global.rallyBouncePreview = rally.rallyBouncePreview;
const { rallyAimSuggestion } = require('../src/pure/rally-aim.js');
test('walls block aim but are never suggested as targets', () => {
  const wall = { x: 2, y: 55, w: 96, h: 8, type: 'wall', alive: true };
  const target = { x: 45, y: 25, w: 10, h: 8, alive: true };
  assert.equal(rallyAimSuggestion(50, 35, 30, 100, 2, 100, [wall, target]), null);
  const suggestion = rallyAimSuggestion(50, 35, 30, 100, 2, 100, [target]);
  assert.ok(suggestion);
  assert.equal(suggestion.target, target);
});
test('landing guide draws a static suggested paddle only while beacon is active', () => {
  const source = fs.readFileSync('src/js/445-bank-rally.js', 'utf8');
  const functions = source.slice(source.indexOf('  function drawLandingGuide'));
  let markers = 0;
  const ctx = new Proxy({ strokeRect() { markers++; } }, {
    get(o, k) { return k in o ? o[k] : () => {}; },
    set(o, k, v) { o[k] = v; return true; }
  });
  const sandbox = { ctx, state: 'playing', salvageBeacon: true, PADDLE_Y: 100, PADDLE_H: 10, W: 100,
    ACTIVE_KEYS: ['red'], paddles: {red: {x: 0, width: 30}}, ballStatus: {phase: 0},
    ball: {}, weaponsOwned: {}, bricks: [{x: 65, y: 30, w: 12, h: 8, alive: true}],
    rallyLandingX: rally.rallyLandingX, rallyBouncePreview: rally.rallyBouncePreview, rallyAimSuggestion };
  vm.createContext(sandbox);
  vm.runInContext(functions, sandbox);
  sandbox.drawLandingGuide({x: 50, y: 50, vx: 0, vy: 1}, 2);
  assert.ok(markers > 0);
  markers = 0;
  sandbox.salvageBeacon = false;
  sandbox.drawLandingGuide({x: 50, y: 50, vx: 0, vy: 1}, 2);
  assert.equal(markers, 0);
  sandbox.salvageBeacon = true; sandbox.state = 'paused';
  sandbox.drawLandingGuide({x: 50, y: 50, vx: 0, vy: 1}, 2);
  assert.equal(markers, 0);
});

