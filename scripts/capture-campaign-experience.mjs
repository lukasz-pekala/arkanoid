import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [path.join(root, 'scripts/build.js')], {stdio: 'inherit'});
const out = path.join(root, 'docs/campaign-experience');
fs.mkdirSync(out, {recursive: true});
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const end = html.lastIndexOf('})();');
if (end < 0) throw Error('Game closure missing');
const probe = path.join(root, 'dist/campaign-experience-preview.html');
fs.writeFileSync(probe, html.slice(0, end) + `
  window.__campaignCapture = {
    start: () => startGame(1, false, true),
    close: () => closeMechanicPreview(),
    level: n => {
      closeMechanicPreview();
      level = n; runStats.levelsCleared = n - 1; buildLevel(n); state = 'playing'; updateHud();
      for (const b of bricks) b.spawnProgress = 1;
      ball.launched = true; ball.x = W * .55; ball.y = H * .60;
      ball.vx = 240; ball.vy = -310; sectorCard = null;
    },
    finish: () => {
      closeMechanicPreview();
      level = 5; runStats.levelsCleared = 5; runStats.peakCombo = 12;
      holidayGiftsCaught = 18; score = 2480; state = 'gameover';
      showOverlay('Christmas saved!', language === 'pl' ? 'Wynik końcowy: 2 480.' : 'Final score: 2,480.', 'Main Menu', () => returnToMenu(), false);
      renderHolidayRunSummary(); overlay.classList.add('holidayFinish'); celebrateHolidayFinish();
      updateHud();
    }
  };
` + html.slice(end));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true
});
try {
  const page = await browser.newPage({viewport: {width: 1200, height: 900}});
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(probe).href);
  await page.waitForFunction(() => !!window.__campaignCapture);
  await page.evaluate(() => window.__campaignCapture.start());
  await page.locator('#mechanicPreview[open]').waitFor();
  await page.screenshot({path: path.join(out, '47-mechanic-preview.png')});
  await page.evaluate(() => window.__campaignCapture.close());
  await page.evaluate(() => window.__campaignCapture.level(3));
  await page.locator('#mechanicPreview[open]').waitFor();
  await page.locator('#mechanicPreviewContinue').click();
  await page.screenshot({path: path.join(out, '48-campaign-progress.png')});
  await page.evaluate(() => window.__campaignCapture.finish());
  await page.waitForTimeout(500);
  await page.screenshot({path: path.join(out, '49-run-summary.png')});
  if (errors.length) throw Error(errors.join('\n'));
} finally {
  await browser.close();
}
