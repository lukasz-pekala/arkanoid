const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('src/js/155-combo-feedback.js', 'utf8');

test('only milestones animate and reduced effects suppress animation', () => {
  const calls = [];
  const context = {
    reduceMotion: false, reduceFlash: false,
    comboPopupEl: { animate(...args) { calls.push(args); return { cancel() { calls.push('cancel'); } }; } }
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  context.playComboMilestoneFeedback(4, 255, 232, 168);
  assert.equal(calls.length, 0);
  context.playComboMilestoneFeedback(5, 255, 232, 168);
  assert.equal(calls.length, 1);
  context.playComboMilestoneFeedback(10, 255, 156, 92);
  assert.equal(calls[1], 'cancel');
  context.reduceMotion = true;
  context.playComboMilestoneFeedback(15, 255, 156, 92);
  context.reduceMotion = false;
  context.reduceFlash = true;
  context.playComboMilestoneFeedback(20, 255, 92, 108);
  assert.equal(calls.length, 3);
});

test('missing Web Animations support is harmless', () => {
  const context = { reduceMotion: false, reduceFlash: false, comboPopupEl: {} };
  vm.createContext(context);
  vm.runInContext(source, context);
  assert.doesNotThrow(() => context.playComboMilestoneFeedback(5, 255, 232, 168));
});
