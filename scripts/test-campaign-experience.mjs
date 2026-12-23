import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [path.join(root, 'scripts/build.js')], {stdio: 'inherit'});
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const end = html.lastIndexOf('})();');
if (end < 0) throw Error('Game closure missing');
const probe = path.join(root, 'dist/campaign-experience-test.html');
fs.writeFileSync(probe, html.slice(0, end) + `
  window.__campaignTest = {
    start: () => startGame(1, false, true),
    close: () => closeMechanicPreview(),
    flight: () => startSpaceshipStage(),
    blur: () => window.dispatchEvent(new Event('blur')),
    restart: () => {
      runStats.peakCombo = 19; runStats.bricksBroken = 99;
      pauseGame(); confirmRestartBtn.click();
    },
    finishMenu: () => {
      state = 'gameover'; holidayGiftsCaught = 8; runStats.peakCombo = 7;
      showOverlay('Christmas saved!', '', 'Main Menu', () => returnToMenu(), false);
      renderHolidayRunSummary();
      const before = !document.getElementById('holidayRunSummary').classList.contains('hidden');
      returnToMenu();
      return before;
    },
    inspect: () => ({
      state, peak: runStats.peakCombo, broken: runStats.bricksBroken,
      runStart: runStats.startTime, levelStart: levelStats.startTime,
      cardLife: sectorCard && sectorCard.life,
      previewOpen: previewDialog.open,
      summaryHidden: document.getElementById('holidayRunSummary').classList.contains('hidden')
    })
  };
` + html.slice(end));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const inspect = () => page.evaluate(() => window.__campaignTest.inspect());
  await page.goto(pathToFileURL(probe).href);
  await page.evaluate(() => window.__campaignTest.start());
  await page.locator('#mechanicPreview[open]').waitFor();
  const before = await inspect();
  await page.waitForTimeout(300);
  const during = await inspect();
  assert.equal(during.cardLife, before.cardLife, 'sector intro must wait for preview');
  await page.locator('#mechanicPreviewContinue').click();
  const after = await inspect();
  assert.equal(after.state, 'playing');
  assert.ok(after.runStart - before.runStart >= 250, 'preview excluded from run time');
  assert.ok(after.levelStart - before.levelStart >= 250, 'preview excluded from level time');
  await page.evaluate(() => window.__campaignTest.restart());
  const restarted = await inspect();
  assert.equal(restarted.peak, 0, 'restart restores peak combo');
  assert.equal(restarted.broken, 0, 'restart restores bricks broken');
  await page.waitForFunction(() => window.__campaignTest.inspect().state === 'playing');
  await page.evaluate(() => window.__campaignTest.flight());
  await page.locator('#mechanicPreview[open]').waitFor();
  await page.evaluate(() => window.__campaignTest.blur());
  const blurred = await inspect();
  assert.equal(blurred.state, 'paused', 'focus loss pauses gift stage');
  assert.equal(blurred.previewOpen, false);
  assert.equal(await page.evaluate(() => window.__campaignTest.finishMenu()), true);
  assert.equal((await inspect()).summaryHidden, true, 'summary hidden in menu');
  assert.deepEqual(errors, []);
  console.log('Campaign experience browser checks passed');
} finally {
  await browser.close();
}
