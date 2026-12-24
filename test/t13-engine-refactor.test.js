'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('src/js/495-transient-effects.js', 'utf8');
function fixture(state) {
  const toggles = [];
  const ctx = vm.createContext({
    state, particles: [{x: 1, y: 2, vx: 3, vy: 4, gravity: 2, vrot: 2, rot: 1, life: 1}, {life: .1, vx: 0, vy: 0}],
    zapArcs: [{life: .1}], zapGlows: [{life: 1}], explosionRings: [], ballTrail: [{life: 1}],
    scoreFlyers: [{life: 1, maxLife: 1, sx: 0, sy: 0, tx: 10, ty: 20}],
    levelClearFlash: {life: .1}, shake: {time: .1}, capsuleSpawnCooldown: .1,
    impactFlashes: [{life: .1}], sectorCard: {life: 1}, lowLifeVignetteTime: .1,
    bigKillPulseTime: .1, chromaticAberrationTime: .1, meterChainFlashTime: .1,
    specialMeterBarEl: {classList: {toggle(...args) { toggles.push(args); }}}
  });
  vm.runInContext(source, ctx);
  return { ctx, toggles };
}
test('transient effects advance and expire in the original order', () => {
  const {ctx, toggles} = fixture('playing');
  ctx.updateTransientEffects(.5);
  assert.equal(ctx.particles.length, 1);
  assert.equal(ctx.particles[0].vy, 5);
  assert.equal(ctx.particles[0].x, 2.5);
  assert.equal(ctx.particles[0].y, 4.5);
  assert.equal(ctx.particles[0].rot, 2);
  assert.equal(ctx.zapArcs.length, 0);
  assert.equal(ctx.scoreFlyers[0].x, 5);
  assert.equal(ctx.scoreFlyers[0].y, 10);
  assert.equal(ctx.levelClearFlash, null);
  assert.equal(ctx.shake.time, 0);
  assert.equal(ctx.impactFlashes.length, 0);
  assert.equal(ctx.sectorCard.life, .5);
  assert.equal(toggles[0][1], false);
});
test('sector card stays frozen during pause and previews', () => {
  for (const state of ['paused', 'mechanicPreview']) {
    const {ctx} = fixture(state);
    ctx.updateTransientEffects(.5);
    assert.equal(ctx.sectorCard.life, 1);
    assert.equal(ctx.particles[0].life, .5);
  }
});
test('victory bell freezes with the board and expires during level clear', () => {
  const boss = {victoryLife: 1.6};
  for (const state of ['paused','mechanicPreview']) {
    fixture(state).ctx.updateTransientEffects(.5, boss);
    assert.equal(boss.victoryLife, 1.6);
  }
  fixture('levelclear').ctx.updateTransientEffects(2, boss);
  assert.equal(boss.victoryLife, 0);
});
