const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
execFileSync(process.execPath, [path.join(root, 'scripts/build.js')], { stdio: 'inherit' });
const built = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const end = built.lastIndexOf('})();');
assert(end >= 0, 'game closure exists');
const probe = path.join(root, 'dist/holiday-transition-audit.html');
fs.writeFileSync(probe, built.slice(0, end) + `
  window.__holidayAudit = {
    language: (lang) => setLanguage(lang),
    finish: () => {
      bricks.forEach(b => { b.alive = false; });
      const last = bricks.find(b => b.type === 'normal') || bricks[0];
      last.alive = true; last.hp = 1;
      damageBrick(last, 1, {});
      capsules = [{ x: 10, y: 30, vy: CAPSULE_FALL_SPEED, type: 'widepaddle' }];
      updateBreakout(.016);
      const waited = state === 'playing';
      for (let i = 0; i < 2000 && state === 'playing'; i++) updateBreakout(.016);
      return { waited, state, cleared: runStats.levelsCleared };
    },
    status: () => ({ state, level })
  };
` + built.slice(end));

(async () => {
  let browser;
  try {
    browser = await chromium.launch({ headless: true,
      ...(process.env.SMOKE_BROWSER ? { executablePath: process.env.SMOKE_BROWSER } : {}) });
    for (const lang of ['pl', 'en']) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(pathToFileURL(probe).href);
      await page.evaluate(lang => __holidayAudit.language(lang), lang);
      await page.locator('.campaignBtn[data-campaign="christmas"]').click();
      await page.locator('#startBtn').click();
      if (await page.locator('#mechanicPreview').evaluate(el => el.open)) await page.locator('#mechanicPreviewContinue').click();
      for (let level = 1; level <= 5; level++) {
        const result = await page.evaluate(() => __holidayAudit.finish());
        assert.deepEqual(result, { waited: true, state: 'levelclear', cleared: level });
        await page.locator('#overlay').waitFor({ state: 'visible' });
        await page.locator('#startBtn').click();
        if (level === 5) {
          if (await page.locator('#mechanicPreview').evaluate(el => el.open)) await page.locator('#mechanicPreviewContinue').click();
          assert.deepEqual(await page.evaluate(() => __holidayAudit.status()), { state: 'spaceship', level });
          break;
        }
        await page.locator('#shopOverlay').waitFor({ state: 'visible', timeout: 5000 });
        await page.locator('#shopContinueBtn').click();
        if (await page.locator('#mechanicPreview').evaluate(el => el.open)) await page.locator('#mechanicPreviewContinue').click();
        assert.deepEqual(await page.evaluate(() => __holidayAudit.status()), { state: 'playing', level: level + 1 });
      }
      assert.deepEqual(errors, []);
      console.log(`Holiday campaign transitions (${lang}): passed`);
      await page.close();
    }
    for (const [width, height, touch] of [[390, 844, true], [844, 390, true], [1860, 1314, false]]) {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      await page.goto(pathToFileURL(probe).href);
      await page.locator('.campaignBtn[data-campaign="christmas"]').click();
      await page.locator('#startBtn').click();
      if (await page.locator('#mechanicPreview').evaluate(el => el.open)) await page.locator('#mechanicPreviewContinue').click();
      const boxes = await page.evaluate(() => Object.fromEntries(['hud', 'campaignProgress', 'toastContainer', 'game'].map(id => {
        const r = document.getElementById(id).getBoundingClientRect();
        return [id, { top: r.top, bottom: r.bottom, left: r.left, right: r.right }];
      })));
      assert(boxes.hud.bottom <= boxes.campaignProgress.top + 1);
      assert(boxes.campaignProgress.bottom <= boxes.toastContainer.top + 1);
      assert(boxes.toastContainer.bottom <= boxes.game.top + 1);
      assert(boxes.game.bottom <= height + 1, `board fits ${width}x${height}`);
      await page.close();
      console.log(`Holiday status layout ${width}x${height}: passed`);
    }
  } finally {
    if (browser) await browser.close();
    fs.rmSync(probe, { force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
