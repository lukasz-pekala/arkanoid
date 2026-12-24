const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../src/js/576-grinch-icicles.js'), 'utf8');
function setup() {
  const c = vm.createContext({
    ACTIVE_KEYS: ['red'], paddles: {red: {x: 400, width: 100, status: {freeze: 0}}},
    PADDLE_Y: 580, W: 900, H: 620, spawnParticles() {}, sounds: [], playWinterSound(name) { c.sounds.push(name); }
  });
  c.clamp = (x,a,b) => Math.max(a,Math.min(x,b));
  vm.runInContext(fs.readFileSync(require('node:path').join(__dirname, '../src/js/578-ledge-grinch.js'), 'utf8') + source, c);
  return c;
}
test('Grinch aims at the paddle and freezes it on impact', () => {
  const c = setup();
  vm.runInContext('throwGrinchIcicle({x:100,y:100,w:80,h:24}); updateGrinchIcicles(2)', c);
  assert.deepEqual(c.sounds, ['cast','freeze']);
  assert.equal(c.paddles.red.status.freeze, 0.8);
  assert.equal(vm.runInContext('grinchDarts.length', c), 0);
});
test('moving out of the way avoids the freeze', () => {
  const c = setup();
  vm.runInContext('throwGrinchIcicle({x:100,y:100,w:80,h:24}); paddles.red.x=700; updateGrinchIcicles(2)', c);
  assert.deepEqual(c.sounds, ['cast']);
  assert.equal(c.paddles.red.status.freeze, 0);
  assert.equal(vm.runInContext('grinchDarts.length', c), 0);
});
