const test = require('node:test');
const assert = require('node:assert/strict');
const { rallyBouncePreview } = require('../src/pure/rally.js');
global.rallyBouncePreview = rallyBouncePreview;
const { rallyAimSuggestion } = require('../src/pure/rally-aim.js');

test('suggests a reachable paddle position whose preview hits a live brick', () => {
  const target = { x: 65, y: 30, w: 12, h: 8, alive: true };
  const result = rallyAimSuggestion(50, 35, 30, 100, 2, 100, [target]);
  assert.ok(result);
  assert.ok(result.paddleX >= 0 && result.paddleX <= 70);
  assert.equal(result.target, target);
  assert.equal(result.segments.at(-1).hit, true);
});

test('rejects invalid input and ignores destroyed targets', () => {
  assert.equal(rallyAimSuggestion(NaN, 0, 30, 100, 2, 100, []), null);
  assert.equal(rallyAimSuggestion(50, 35, 30, 100, 2, 100, [{x:45,y:30,w:10,h:8,alive:false}]), null);
});

test('does not suggest a target hidden behind a blocker', () => {
  const front = {x: 2, y: 55, w: 96, h: 8};
  const back = {x: 45, y: 25, w: 10, h: 8};
  const result = rallyAimSuggestion(50, 35, 30, 100, 2, 100, [front, back]);
  assert.ok(result);
  assert.equal(result.target, front);
});
