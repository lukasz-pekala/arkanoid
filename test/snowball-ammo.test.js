const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function fixture(holidayActive, tier) {
  const context = {
    holidayActive, weaponTiers: { cannon: tier, rocket: tier },
    weaponAmmo: { gun: 30, rocket: 10 },
    WEAPON_DEFS: {
      cannon: { ammoPool: 'gun', ammoPerShot: 1, cooldown: [1, 1, 1] },
      rocket: { ammoPool: 'rocket', ammoPerShot: 1, isRocket: true, cooldown: [1, 1, 1] }
    },
    state: 'playing', ball: {}, paddles: { red: { x: 0, width: 100, equippedWeapon: 'rocket', fireCooldown: 0 } },
    projectiles: [], PADDLE_Y: 500, PROJECTILE_SPEED: 400,
    spawnSnow() {}, updateHud() {}, flashWeaponDenied() {},
    sfx: { snowLaunch() {}, rocketLaunch() {}, fire() {}, weaponDenied() {} }
  };
  const helpers = fs.readFileSync('src/js/300-owned-weapon-helpers.js', 'utf8');
  const firing = fs.readFileSync('src/js/410-weapons-firing.js', 'utf8');
  vm.runInNewContext(helpers + firing + '\nthis.fire = fireAction;', context);
  return context;
}

test('holiday fan and cannon spend one shared round per snowball', () => {
  for (let tier = 1; tier <= 3; tier++) {
    const c = fixture(true, tier);
    c.fire('red');
    const fan = 3 + 2 * (tier - 1);
    assert.equal(c.projectiles.length, fan);
    assert.equal(c.weaponAmmo.gun, 30 - fan);
    assert.equal(c.weaponAmmo.rocket, 10);
    c.paddles.red.equippedWeapon = 'cannon';
    c.paddles.red.fireCooldown = 0;
    c.fire('red');
    assert.equal(c.weaponAmmo.gun, 30 - fan - tier);
    assert.equal(c.projectiles.length, fan + tier);
  }
});

test('insufficient shared ammo prevents a volley; regular rockets remain separate', () => {
  const holiday = fixture(true, 2);
  holiday.weaponAmmo.gun = 4;
  holiday.fire('red');
  assert.equal(holiday.projectiles.length, 0);
  assert.equal(holiday.weaponAmmo.gun, 4);
  const regular = fixture(false, 1);
  regular.ROCKET_LAUNCH_SPEED = 100;
  regular.sfx.rocketFlightStart = () => null;
  regular.spawnParticles = () => {};
  regular.fire('red');
  assert.equal(regular.weaponAmmo.gun, 30);
  assert.equal(regular.weaponAmmo.rocket, 9);
});
