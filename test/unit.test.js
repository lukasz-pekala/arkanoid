'use strict';
// Run with: node --test   (or: npm test)
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

test('pause and resume exclude waiting and countdown from both clocks', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/js/360-pause.js'), 'utf8');
  const pause = source.slice(source.indexOf('  function pauseGame()'), source.indexOf('  resumeBtn.addEventListener'));
  let now = 100, pending;
  const classList = { add() {}, remove() {} };
  const element = { classList, style: {}, replaceChildren() {}, getBoundingClientRect() { return {}; } };
  const context = vm.createContext({
    performance: { now: () => now },
    state: 'playing', runStats: { startTime: 10 }, levelStats: { startTime: 20 },
    shake: {}, keys: {}, clearTouchControls() {}, updateHud() {}, updatePauseControls() {},
    pauseMainViewEl: element, pauseRestartConfirmEl: element, pauseQuitConfirmEl: element,
    pauseOverlay: element, restartLevelBtn: element, settingsOverlay: element,
    brickLegendOverlay: element, capsuleLegendOverlay: element, collectionOverlay: element,
    helpOverlay: element, resumeCountdownEl: element, canvas: element,
    document: { activeElement: null, createElement: () => ({}) }, onscreenPauseBtn: {},
    setTimeout: fn => { pending = fn; return 1; }, clearTimeout: () => { pending = null; },
    pausedFromState: 'playing'
  });
  vm.runInContext('let pauseStartedAt = null;\n' + pause, context);
  context.pauseGame();
  now = 400;
  context.resumeGame();
  now = 500;
  context.pauseGame(); // cancel countdown without resetting the pause start
  now = 700;
  context.resumeGame();
  for (now = 800; pending; now += 100) {
    const callback = pending;
    pending = null;
    callback();
  }
  assert.equal(context.state, 'playing');
  assert.equal(context.runStats.startTime, 910);
  assert.equal(context.levelStats.startTime, 920);
});

const rng = require('../src/pure/rng.js');
const bricks = require('../src/pure/bricks.js');
const economy = require('../src/pure/economy.js');
const ach = require('../src/pure/achievements.js');
const streak = require('../src/pure/streak.js');

test('holiday launcher remains affordable before the final two gates after two coal pickups', () => {
  const { simulate, weapons } = require('../scripts/audit-gingerbread.cjs');
  const result = simulate({ coal: 2, policy: 'launcher' });
  assert.equal(weapons.rocket.costs[0], 90);
  assert.equal(result.rows[1].balance, 65);
  assert.equal(result.rows[2].balance, 9);
  assert.match(result.rows[2].buys, /launcher 90/);
});
const soundtrack = require('../src/pure/soundtrack.js');
const rally = require('../src/pure/rally.js');
const { isChristmasShimmerDate } = require('../src/pure/christmas-season.js');
const { hasPendingFinalBonuses } = require('../src/pure/final-bonuses.js');

test('holiday workshop shows the next gate reward after each clear', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const { campaignStrategy } = require('../src/pure/campaign-strategies.js');
  const source = fs.readFileSync(path.join(__dirname, '../src/js/470-spaceship-stage.js'), 'utf8');
  const intro = source.slice(source.indexOf('  function updateShopIntro()'), source.indexOf('  function openShop()'));
  const context = vm.createContext({ holidayActive: true, language: 'pl', level: 1,
    holidayName: n => `Gate ${n}`, currentCampaignRules: n => campaignStrategy(true).levelRules(n),
    shopIntroEl: { textContent: '' } });
  vm.runInContext(intro, context);
  for (const [level, reward] of [[1, 5], [2, 10], [3, 10], [4, 0]]) {
    context.level = level;
    context.updateShopIntro();
    assert.match(context.shopIntroEl.textContent, new RegExp(`Nagroda za następną bramę: ${reward} pierników`));
  }
});

test('final bonuses delay level completion until collected or gone', () => {
  const info = { life: { kind: 'bonus' }, freeze: { kind: 'impediment' } };
  const cleared = [{ alive: false }, { alive: true, type: 'wall' }];
  const falling = { type: 'life', delay: 0.2 };
  assert.equal(hasPendingFinalBonuses(cleared, [falling], info), true);
  assert.equal(hasPendingFinalBonuses([{ alive: true }], [falling], info), false);
  assert.equal(hasPendingFinalBonuses(cleared, [{ ...falling, caught: true }], info), false);
  assert.equal(hasPendingFinalBonuses(cleared, [{ type: 'freeze' }], info), false);
  assert.equal(hasPendingFinalBonuses(cleared, [], info), false);
});

test('Christmas shimmer runs from December 18 through January 1 inclusive', () => {
  for (const [year, month, day, expected] of [
    [2026, 11, 17, false], [2026, 11, 18, true], [2026, 11, 25, true],
    [2026, 11, 31, true], [2027, 0, 1, true], [2027, 0, 2, false],
    [2027, 6, 1, false]
  ]) {
    assert.equal(isChristmasShimmerDate(new Date(year, month, day, 12)), expected);
  }
});

test('holiday campaign has five playable layouts', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/js/595-holiday.js'), 'utf8');
  const patterns = source.slice(source.indexOf('  const HOLIDAY_PATTERNS'), source.indexOf('  let selectedCampaign'));
  const grid = vm.runInNewContext(patterns + '\n holidayGrid');
  for (let n = 1; n <= 5; n++) {
    const layout = grid(7, 10, n);
    assert.equal(layout.length, 7);
    assert.ok(layout.every(row => row.length === 10));
    assert.ok(layout.some(row => row.some(Boolean)));
  }
});

test('Santa voice preloads and respects mute, volume and the overlap cooldown', async () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/js/020-sound.js'), 'utf8');
  const start = source.indexOf('  const SANTA_CHEER_MP3');
  const end = source.indexOf('  const sfx =', start);
  const started = [];
  const node = () => ({ connect() {}, disconnect() {} });
  let decodes = 0;
  const audioCtx = {
    state:'running', currentTime:1,
    decodeAudioData() { decodes++; return Promise.resolve({duration:1.1}); },
    createBufferSource() { return { ...node(), start(t) { started.push(t); } }; },
    createGain() { return { ...node(), gain:{value:0} }; }
  };
  const ctx = { audioCtx, muted:false, volume:.7, masterBus:{}, ensureAudio() {}, atob:s => Buffer.from(s,'base64').toString('binary') };
  const code = source.slice(start,end).replace('__SANTA_CHEER_MP3__', 'b2s=');
  const {santaLaugh, preloadSantaCheer} = vm.runInNewContext(code + '\n({santaLaugh,preloadSantaCheer})', ctx);
  santaLaugh(); // An unready sample must not play late after the triggering catch.
  assert.equal(started.length, 0);
  await preloadSantaCheer();
  assert.equal(decodes, 1);
  santaLaugh();
  assert.equal(started.length, 1);
  santaLaugh();
  assert.equal(started.length, 1);
  audioCtx.currentTime += 3;
  ctx.muted = true; santaLaugh();
  ctx.muted = false; ctx.volume = 0; santaLaugh();
  assert.equal(started.length, 1);
  ctx.volume = .7; santaLaugh();
  assert.equal(started.length, 2);
});

test('gift fountains release at least five positive bonuses with an upward arc', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const code = fs.readFileSync(path.join(__dirname, '../src/js/596-gift-fountain.js'), 'utf8');
  let seed = 123456;
  const math = Object.create(Math);
  math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const context = { Math:math, capsules: [], holidayActive: false, weaponsOwned: {rocket:false}, spawnParticles() {} };
  const launch = vm.runInNewContext(code + '\nspawnGiftFountain', context);
  for (let i=0;i<50;i++) {
    context.capsules.length = 0;
    launch(100, 40);
    assert.ok(context.capsules.length >= 5);
    assert.ok(context.capsules.every(c => c.vy < 0 && c.gravity > 0 && c.delay >= 0));
    assert.ok(context.capsules.every(c => !['freezepaddle','naughtyCoal'].includes(c.type)));
    assert.ok(context.capsules.every(c => c.type !== 'ammoRocket'));
  }
  context.weaponsOwned.rocket = true;
  const observed = new Set();
  for (let i=0;i<100;i++) {
    context.capsules.length = 0;
    launch(100, 40);
    for (const capsule of context.capsules) observed.add(capsule.type);
  }
  for (const type of ['ammoGun','ammoRocket','explosiveball','phaseball']) assert.ok(observed.has(type), type);
});

test('snowball tiers add symmetric projectiles without widening the fan', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/js/410-weapons-firing.js'), 'utf8');
  const start = source.indexOf('  function snowballVolleyVelocities');
  const end = source.indexOf('  function fireAction', start);
  const fan = vm.runInNewContext(source.slice(start,end) + '\nsnowballVolleyVelocities');
  for (const [tier,count] of [[0,3],[1,5],[2,7]]) {
    const speeds = Array.from(fan(tier));
    assert.equal(speeds.length, count);
    assert.equal(speeds[0], -105);
    assert.equal(speeds.at(-1), 105);
    assert.equal(speeds.filter(v => v === 0).length, 1);
    for (let i=0;i<count;i++) assert.equal(speeds[i] + speeds[count-i-1], 0);
  }
});

test('only non-holiday rocket ammo drops after unlocking the launcher', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/js/410-weapons-firing.js'), 'utf8');
  const start = source.indexOf('  const EXTRA_LIFE_CHANCE');
  const end = source.indexOf('  // Playability#10', start);
  let seed = 9246;
  const math = Object.create(Math);
  math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const ctx = { Math:math, holidayActive:true, weaponsOwned:{rocket:false},
    BONUS_TYPES:['ammoGun','ammoRocket','widepaddle','quickpaddle','bigball','multiball','slowball','explosiveball','phaseball','netbarrier'] };
  const pick = vm.runInNewContext(source.slice(start,end) + '\npickBonusType', ctx);
  for (let i=0;i<10000;i++) assert.notEqual(pick(), 'ammoRocket');
  ctx.weaponsOwned.rocket = true;
  for (let i=0;i<10000;i++) assert.notEqual(pick(), 'ammoRocket');
  ctx.holidayActive = false;
  let ammo = 0;
  for (let i=0;i<20000;i++) if (pick() === 'ammoRocket') ammo++;
  assert.ok(ammo > 1800 && ammo < 2200, `unexpected count: ${ammo}`);
});

test('fast projectile paths still hit crossed bricks', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/js/500-update.js'), 'utf8');
  const start = source.indexOf('  function projectileIntersectionTime');
  const end = source.indexOf('  function clamp(', start);
  const hits = vm.runInNewContext(source.slice(start,end) + '\nprojectileIntersectionTime');
  const brick = {x: 40, y: 30, w: 20, h: 10};
  assert.equal(hits(50,60,50,10,brick), 0.4);
  assert.equal(hits(10,60,30,10,brick), null);
  assert.equal(hits(0,35,100,35,brick), 0.4);
  assert.ok(hits(50,100,50,0,{x:40,y:70,w:20,h:10}) < hits(50,100,50,0,brick));
});

test('rally guides reflect at side walls and launch aims toward the center', () => {
  assert.equal(rally.rallyLandingX(50, 20, 0, 10, 100, 5, 100), 50);
  assert.equal(rally.rallyLandingX(80, 20, 10, 10, 100, 5, 100), 35);
  assert.equal(rally.rallyLandingX(20, 20, -10, 10, 100, 5, 100), 65);
  assert.equal(rally.rallyLandingX(50, 20, 0, -10, 100, 5, 100), null);
  assert.equal(rally.rallyLandingX(50, 20, 0, 10, 100, 5, 10), null);
  const left = rally.rallyLaunchVelocity(10, 100, 400);
  const right = rally.rallyLaunchVelocity(90, 100, 400);
  assert.ok(left.vx > 0 && right.vx < 0 && left.vy < 0);
  assert.ok(Math.abs(left.vx + right.vx) < 1e-9);
  const ceiling = rally.rallyCeilingVelocity(0, -400, 20, 100);
  assert.ok(ceiling.vx > 0 && ceiling.vy > 0);
  assert.ok(Math.abs(Math.hypot(ceiling.vx, ceiling.vy) - 400) < 1e-9);
});

test('last-target bounce preview stops at the first blocker and reflects at side walls', () => {
  const blocker = {x:40, y:20, w:20, h:10};
  const line = rally.rallyBouncePreview(50, 0, 100, 100, 5, 200, [blocker]);
  assert.equal(line.length, 1);
  assert.equal(line[0].x1, 50);
  assert.equal(line[0].y1, 95);
  assert.ok(Math.abs(line[0].x2 - 50) < 1e-8);
  assert.ok(Math.abs(line[0].y2 - 35) < 1e-8);
  assert.equal(line[0].hit, true);
  const wall = {x:40, y:50, w:20, h:10};
  const blocked = rally.rallyBouncePreview(50, 0, 100, 100, 5, 200, [blocker, wall]);
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0].hit, true);
  assert.ok(Math.abs(blocked[0].y2 - 65) < 1e-8);
  assert.deepEqual(rally.rallyBouncePreview(150, 0, 100, 100, 5, 200, [blocker]), []);
  const reflected = rally.rallyBouncePreview(90, 0, 100, 200, 5, 200, []);
  assert.ok(reflected.length >= 2);
  assert.ok(Math.abs(reflected[0].x2 - 195) < 1e-8);
  assert.ok(reflected[1].x2 < reflected[1].x1);
});

test('bank rewards require a side wall and are paid only once per return', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const code = fs.readFileSync(path.join(__dirname, '../src/js/445-bank-rally.js'), 'utf8');
  const context = { score: 0, specialMeter: 98, SPECIAL_METER_MAX: 100, levelStats: { bankPoints: 0 }, showBankGuideOnce() {}, tr: s => s, showToast() {},
    sfx: { bankWall() {}, bankReturn() {} } };
  const api = vm.runInNewContext(code + '\n;({armBankReturn, markBankWall, claimBankReturn})', context);
  const ball = { x: 5, y: 30 }, brick = { type: 'normal', x: 20, y: 30, w: 50, h: 20 };
  api.armBankReturn(ball);
  api.claimBankReturn(ball, brick);
  assert.equal(context.score, 0);
  api.armBankReturn(ball); api.markBankWall(ball, -1);
  api.claimBankReturn(ball, { ...brick, type: 'wall' });
  api.claimBankReturn(ball, brick); api.claimBankReturn(ball, brick);
  assert.equal(context.score, 50);
  assert.equal(context.levelStats.bankPoints, 50);
  assert.equal(context.specialMeter, 100);
});

test('orbital tracks share a motif and develop in stages', () => {
  const { ORBITAL_TRACKS, ORBITAL_MOTIF, orbitalScoreEvents } = soundtrack;
  assert.equal(ORBITAL_TRACKS.length, 4);
  assert.equal(new Set(ORBITAL_TRACKS.map(t => t.id)).size, 4);
  assert.equal(new Set(ORBITAL_TRACKS.map(t => t.bpm)).size, 4);
  for (const [index, track] of ORBITAL_TRACKS.entries()) {
    const events = Array.from({ length: 64 }, (_, step) => orbitalScoreEvents(index, step, 'playing'));
    assert.ok(events.slice(0, 16).every(row => row.every(e => e.voice !== 'arp')));
    assert.ok(events.slice(16).some(row => row.some(e => e.voice === 'arp')));
    assert.ok(events.slice(0, 32).every(row => row.every(e => e.voice !== 'synth')));
    assert.ok(events[32].some(e => e.voice === 'synth'));
    assert.equal(events[0].find(e => e.voice === 'lead').midi, track.tonic + 12 + ORBITAL_MOTIF[0]);
    for (const row of events) for (const e of row) {
      assert.ok(Number.isFinite(e.midi) && e.length > 0 && e.level > 0);
    }
    assert.ok(orbitalScoreEvents(index, 32, 'menu').every(e => ['pad', 'bell', 'bass'].includes(e.voice)));
  }
  assert.deepEqual(orbitalScoreEvents(-1, 0, 'playing'), []);
  assert.deepEqual(orbitalScoreEvents(0, -1, 'playing'), []);
});

test('arrangements alternate quiet passages, synth solos and holiday bells', () => {
  const { orbitalScoreEvents } = soundtrack;
  const section = (bar, holiday = false) => Array.from({ length: 8 }, (_, beat) =>
    orbitalScoreEvents(0, bar * 8 + beat, 'playing', { holiday })).flat();
  const quiet = section(8);
  assert.ok(quiet.length > 0 && quiet.every(e => !['bass', 'kick', 'hat', 'synth'].includes(e.voice)));
  assert.ok(section(10).some(e => e.voice === 'solo'));
  assert.ok(section(10).every(e => e.voice !== 'lead'));
  assert.ok(section(0, true).some(e => e.voice === 'bell'));
  assert.notDeepEqual(section(2), section(18));
  assert.deepEqual(section(2), section(50));
});

test('mulberry32 is deterministic and in [0,1)', () => {
  const a = rng.mulberry32(12345), b = rng.mulberry32(12345);
  const seqA = [a(), a(), a()];
  assert.deepEqual(seqA, [b(), b(), b()]);
  assert.deepEqual(seqA, [0.9797282677609473, 0.3067522644996643, 0.484205421525985]); // golden: changing this breaks every saved level/daily
  const c = rng.mulberry32(1);
  for (let i = 0; i < 1000; i++) { const v = c(); assert.ok(v >= 0 && v < 1); }
});

test('levelSeed: formula, mode and difficulty separation, daily override', () => {
  assert.equal(rng.levelSeed(7, { difficulty: 'hard', gameMode: 'single' }), 7 * 7919 + 3 * 104729 + 500000);
  assert.notEqual(rng.levelSeed(7, { difficulty: 'hard', gameMode: 'single' }), rng.levelSeed(7, { difficulty: 'hard', gameMode: 'coop' }));
  assert.notEqual(rng.levelSeed(7, { difficulty: 'easy' }), rng.levelSeed(7, { difficulty: 'hard' }));
  assert.equal(rng.levelSeed(3, { dailyChallengeActive: true, dailySeedNum: 20261221 }), 20261221 * 1000003 + 3 * 7919);
  assert.equal(rng.levelSeed(1), 7919); // no opts at all must not throw
});

test('daily date key and seed number', () => {
  const d = new Date(2026, 0, 5); // local time, month is 0-based
  assert.equal(rng.dailyDateKey(d), '2026-01-05');
  assert.equal(rng.dailySeedNumber(d), 20260105);
});

test('brickGrid: dimensions, never empty, patterns cycle every 8 levels', () => {
  for (let n = 1; n <= 16; n++) {
    const g = bricks.brickGrid(5, 10, n);
    assert.equal(g.length, 5);
    assert.ok(g.every(r => r.length === 10));
    assert.ok(g.flat().some(Boolean), `level ${n} has at least one brick`);
  }
  assert.deepEqual(bricks.brickGrid(5, 10, 3), bricks.brickGrid(5, 10, 3 + bricks.LEVEL_PATTERNS.length));
  assert.ok(bricks.brickGrid(5, 10, 1).flat().every(Boolean)); // level 1 = full grid
});

test('bossBrickGrid is left-right symmetric', () => {
  const g = bricks.bossBrickGrid();
  assert.equal(g.length, 7);
  for (const row of g) assert.deepEqual(row, [...row].reverse());
});

test('economy cost curves', () => {
  assert.equal(economy.computeUpgradeCost({ base: 100, growth: 1.5 }, 0), 100);
  assert.equal(economy.computeUpgradeCost({ base: 100, growth: 1.5 }, 3), 338);
  assert.equal(economy.computeExtraLifeCost(0, 200, 2), 200);
  assert.equal(economy.computeExtraLifeCost(2, 200, 2), 800);
});

test('cosmetic unlocks follow achievements', () => {
  assert.deepEqual(ach.computeCosmeticUnlockIds({}), ['default']);
  assert.deepEqual(ach.computeCosmeticUnlockIds(null), ['default']);
  assert.deepEqual(ach.computeCosmeticUnlockIds({ firstGold: true, combo20: true }), ['default', 'aurum', 'ember']);
  assert.deepEqual(ach.computeCosmeticUnlockIds({ unrelated: true }), ['default']);
});

test('every cosmetic requirement is a known achievement badge', () => {
  for (const def of Object.values(ach.COSMETIC_DEFS)) {
    if (def.requires) assert.ok(def.requires in ach.ACHIEVEMENT_BADGES, def.requires);
  }
});

test('daily streak: same day idempotent, next day extends, gaps restart', () => {
  assert.deepEqual(streak.nextDailyStreak({}, '2026-12-21'), { last: '2026-12-21', streak: 1, best: 1 });
  assert.deepEqual(streak.nextDailyStreak({ last: '2026-12-21', streak: 1, best: 1 }, '2026-12-21'), { last: '2026-12-21', streak: 1, best: 1 });
  assert.deepEqual(streak.nextDailyStreak({ last: '2026-12-21', streak: 1, best: 1 }, '2026-12-22'), { last: '2026-12-22', streak: 2, best: 2 });
  // month boundary + leap day are consecutive calendar days
  assert.deepEqual(streak.nextDailyStreak({ last: '2026-12-31', streak: 4, best: 9 }, '2027-01-01'), { last: '2027-01-01', streak: 5, best: 9 });
  assert.equal(streak.streakDayDiff('2028-02-28', '2028-02-29'), 1);
  assert.equal(streak.streakDayDiff('2028-02-29', '2028-03-01'), 1);
  // a skipped day (or a backwards clock) restarts at 1 but never lowers best
  assert.deepEqual(streak.nextDailyStreak({ last: '2026-12-21', streak: 3, best: 7 }, '2026-12-23'), { last: '2026-12-23', streak: 1, best: 7 });
  assert.deepEqual(streak.nextDailyStreak({ last: '2026-12-21', streak: 3, best: 7 }, '2026-12-20'), { last: '2026-12-20', streak: 1, best: 7 });
  // garbage previous records degrade to a fresh streak instead of throwing
  assert.deepEqual(streak.nextDailyStreak(null, '2026-12-21'), { last: '2026-12-21', streak: 1, best: 1 });
  assert.deepEqual(streak.nextDailyStreak({ last: 42, streak: 'x' }, '2026-12-21'), { last: '2026-12-21', streak: 1, best: 1 });
  assert.equal(streak.streakDayDiff('nonsense', '2026-12-21'), null);
});

test('build assembles a valid single-file game', () => {
  execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'build.js'), '--check'], { stdio: 'pipe' });
});

test('every @include in src/js points at an existing pure module', () => {
  const fs = require('node:fs');
  const dir = path.join(__dirname, '..', 'src', 'js');
  for (const f of fs.readdirSync(dir)) {
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/\/\/@include (pure\/[\w.-]+\.js)/g)) {
      assert.ok(fs.existsSync(path.join(__dirname, '..', 'src', m[1])), `${f} includes missing ${m[1]}`);
    }
  }
});

test('daily mutators: deterministic, valid, varied, and sane', () => {
  const mut = require('../src/pure/mutators.js');
  assert.equal(mut.pickMutator(20261221), mut.pickMutator(20261221));
  const seen = new Set();
  for (let d = 0; d < 365; d++) {
    const seed = 20260101 + d; // not real dates, just many distinct seeds
    const i = mut.pickMutatorIndex(seed);
    assert.ok(Number.isInteger(i) && i >= 0 && i < mut.MUTATORS.length);
    seen.add(i);
  }
  assert.equal(seen.size, mut.MUTATORS.length, 'every mutator gets picked sometimes');
  for (const m of mut.MUTATORS) {
    assert.ok(m.id && m.label && m.desc);
    assert.ok(m.ball > 0 && m.paddle > 0 && Number.isInteger(m.lives) && m.lives >= 1);
  }
  assert.equal(new Set(mut.MUTATORS.map(m => m.id)).size, mut.MUTATORS.length, 'ids unique');
  assert.ok(mut.pickMutatorIndex(0) >= 0 && mut.pickMutatorIndex(-5) >= 0 && mut.pickMutatorIndex(2 ** 40) >= 0);
});

test('holiday cannon upgrades fire one, two and three snowballs with matching ammo costs', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const read = name => fs.readFileSync(path.join(__dirname, '../src/js', name), 'utf8');
  const helpers = read('300-owned-weapon-helpers.js').split('  function weaponTierIndex')[0];
  const firing = read('410-weapons-firing.js');
  const action = firing.slice(0, firing.indexOf('  function releaseHeldBall'));
  const defs = { cannon: { ammoPool: 'gun', ammoPerShot: 1, cooldown: [0.3, 0.24, 0.195] } };
  const ctx = {
    holidayActive: true, weaponTiers: { cannon: 1 }, WEAPON_DEFS: defs,
    state: 'playing', ball: {}, paddles: { red: { x: 10, width: 40, equippedWeapon: 'cannon', fireCooldown: 0 } },
    weaponAmmo: { gun: 10 }, projectiles: [], PADDLE_Y: 500, PROJECTILE_SPEED: 400,
    spawnSnow() {}, updateHud() {}, flashWeaponDenied() { ctx.denied = true; },
    sfx: { snowLaunch() {}, fire() {}, weaponDenied() {} }
  };
  vm.createContext(ctx);
  vm.runInContext(helpers + `function weaponTierIndex(type) { return Math.max(0, weaponTiers[type] - 1); }\n` + action, ctx);
  for (let tier = 1; tier <= 3; tier++) {
    ctx.weaponTiers.cannon = tier;
    ctx.paddles.red.fireCooldown = 0;
    ctx.projectiles.length = 0;
    ctx.weaponAmmo.gun = 10;
    ctx.fireAction('red');
    assert.equal(ctx.projectiles.length, tier);
    assert.equal(ctx.weaponAmmo.gun, 10 - tier);
    assert.ok(ctx.projectiles.every(p => p.snowball && p.vx === 0));
    assert.equal(ctx.projectiles.reduce((sum, p) => sum + p.x, 0) / tier, 30);
  }
  ctx.paddles.red.fireCooldown = 0;
  ctx.projectiles.length = 0;
  ctx.weaponAmmo.gun = 2;
  ctx.fireAction('red');
  assert.equal(ctx.projectiles.length, 0);
  assert.equal(ctx.weaponAmmo.gun, 2);
  assert.equal(ctx.denied, true);
  ctx.holidayActive = false;
  ctx.fireAction('red');
  assert.equal(ctx.projectiles.length, 1);
  assert.equal(ctx.weaponAmmo.gun, 1);
  assert.equal(ctx.projectiles[0].snowball, undefined);
});

test('first Christmas gate funds a useful purchase after two coal pickups', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const read = file => fs.readFileSync(path.join(__dirname, '../src/js', file), 'utf8');
  const holiday = read('595-holiday.js');
  const patterns = holiday.slice(holiday.indexOf('  const HOLIDAY_PATTERNS'), holiday.indexOf('  let selectedCampaign'));
  const grid = vm.runInNewContext(patterns + '\n holidayGrid')(5, 10, 1);
  const bricks = grid.flat().filter(Boolean).length;
  const { campaignStrategy } = require('../src/pure/campaign-strategies');
  const rewards = Array.from({ length: 5 }, (_, i) => campaignStrategy(true).levelRules(i + 1).reward);
  const reward = rewards[0];
  assert.deepEqual(Array.from(rewards), [20, 5, 10, 10, 0]);
  assert.equal(bricks, 34);
  assert.ok(bricks + reward - 2 * 10 >= 30);
});

test('campaign strategies preserve classic cycles and holiday progression', () => {
  const { campaignStrategy } = require('../src/pure/campaign-strategies');
  const classic = campaignStrategy(false);
  const holiday = campaignStrategy(true);
  const difficulty = { impedimentChance: 0.08 };
  assert.equal(classic.levelRules(3, difficulty, 3).next, 'flight');
  assert.equal(classic.levelRules(5, difficulty, 3).boss, true);
  assert.equal(classic.levelRules(2, difficulty, 3).next, 'continue');
  assert.equal(classic.levelRules(1, difficulty, 3).ice, 0.048);
  const levels = Array.from({ length: 5 }, (_, i) => holiday.levelRules(i + 1));
  assert.deepEqual(levels.map(r => r.next), ['shop', 'shop', 'shop', 'shop', 'gifts']);
  assert.deepEqual(levels.map(r => r.ice), [0.2, 0.3, 0.5, 0.3, 0.6]);
  assert.equal(levels[2].minGold, 2);
  assert.equal(levels[3].bossHp, 10);
  assert.equal(levels[3].firstHazard, 4);
  assert.equal(levels[4].softenEndgame, true);
  assert.throws(() => holiday.levelRules(6), RangeError);
  levels[0].ice = 1;
  assert.equal(holiday.levelRules(1).ice, 0.2);
});

test('holiday pickup illustrations support the key symbols and feedback is localized', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/js/596-holiday-pickup-art.js'), 'utf8');
  const context = { language: 'pl', PERK_DURATION: 11.25, IMPEDIMENT_DURATION: 9 };
  vm.runInNewContext(source, context);
  const canvas = new Proxy({}, { get: (obj, key) => obj[key] || (() => {}), set: (obj, key, val) => (obj[key] = val, true) });
  for (const type of ['extralife','ammoRocket','naughtyCoal','christmasStar','widepaddle']) {
    assert.equal(context.drawHolidayPickupArt(canvas, type), true);
  }
  assert.equal(context.drawHolidayPickupArt(canvas, 'unknown'), false);
  assert.match(context.holidayPickupFeedback('widepaddle'), /11.25 s/);
  context.language = 'en';
  assert.match(context.holidayPickupFeedback('extralife'), /Extra life/);
});
