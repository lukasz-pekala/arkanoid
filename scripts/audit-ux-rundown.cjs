const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
execFileSync(process.execPath, [path.join(root, 'scripts/build.js')], { stdio: 'inherit' });

(async () => {
  const browser = await chromium.launch({ headless: true,
    ...(process.env.SMOKE_BROWSER ? { executablePath: process.env.SMOKE_BROWSER } : {}) });
  try {
    for (const [width, height, touch] of [[390, 844, true], [844, 390, true], [1280, 720, false]]) {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href);
      await page.locator('#settingsBtn').click();
      await page.locator('#settingsPanel').waitFor({ state: 'visible' });
      await page.locator('#settingsCloseBtn').click();
      await page.locator('#dailyChallengeBtn').click();
      await page.locator('#overlay').waitFor({ state: 'hidden' });
      const preview = page.locator('#mechanicPreview');
      if (await preview.evaluate(el => el.open)) {
        const button = page.locator('#mechanicPreviewContinue');
        await button.scrollIntoViewIfNeeded();
        assert(await button.isVisible(), 'mechanic preview has a continuation control');
        await button.click();
      }
      if (!touch) {
        await page.keyboard.press('Escape');
        await page.locator('#pauseOverlay').waitFor({ state: 'visible' });
        await page.locator('#resumeBtn').click();
        await page.locator('#resumeCountdown').waitFor({ state: 'hidden' });
      } else {
        await page.locator('#onscreenPauseBtn').click();
        await page.locator('#pauseOverlay').waitFor({ state: 'visible' });
      }
      assert.deepEqual(errors, [], 'no uncaught browser errors');
      console.log(`UX ${width}x${height}: settings, daily preview and pause passed`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
