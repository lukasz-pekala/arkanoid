'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../src/js/405-holiday-snow-rain.js'), 'utf8');

function createVolley() {
  const bricks = ['normal', 'gold', 'wall', 'metal', 'boss'].map((type, i) => ({
    type, isBoss: type === 'boss', alive: true, x: i * 70, y: 80, w: 60, h: 20, hp: 2
  }));
  const hits = [];
  const context = vm.createContext({
    bricks, specialMeter: 23, spawnParticles() {},
    damageBrick(b) { hits.push(b.type); b.alive = false; context.specialMeter += 10; }
  });
  vm.runInContext(source, context);
  return { context, bricks, hits, run: code => vm.runInContext(code, context) };
}

test('volley hits vulnerable bricks once, in order, without recharging itself', () => {
  const { context, hits, run } = createVolley();
  run('startSnowRain(); updateSnowRain(.62)');
  assert.deepEqual(hits, ['normal']);
  run('updateSnowRain(2); updateSnowRain(2)');
  assert.deepEqual(hits, ['normal', 'gold']);
  assert.equal(context.specialMeter, 23);
});

test('clearing a volley or destroying a target prevents delayed hits', () => {
  const { bricks, hits, run } = createVolley();
  run('startSnowRain(); clearSnowRain(); updateSnowRain(5)');
  assert.deepEqual(hits, []);
  run('startSnowRain()');
  bricks[0].alive = false;
  run('updateSnowRain(5)');
  assert.deepEqual(hits, ['gold']);
});


