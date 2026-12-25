const {test, expect} = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const end = html.lastIndexOf('})();');
// Exercise the same loss and flight transitions as the game without playing five boards.
const setup = `
  window.winterScreen = (kind) => {
    startGame(kind === 'finish' ? 5 : 2, false, true);
    seenMechanics = new Set(Object.keys(mechanicGuide));
    state = 'playing';
    overlay.classList.add('hidden');
    score = 3478;
    runStats.peakCombo = 15;
    runStats.levelsCleared = level - 1;
    holidayProgress().ornaments = [1,2,3,4];
    updateHud();
    if (kind === 'loss') {
      lives = 1;
      Object.assign(ball, {held:null, launched:true, y:H+60, vy:220});
      updateBreakout(.016);
    } else if (kind === 'finish') {
      runStats.levelsCleared = 5;
      holidayProgress().ornaments.push(5);
      startSpaceshipStage();
      holidayGiftsCaught = 13;
      spaceshipTimer = 0;
      updateHolidayFlight(.01);
    } else if (kind === 'shop') openShop();
    else pauseGame();
  };
`;

test.beforeEach(async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('galaxyBreakersLanguage','pl'));
  await page.route('http://game.test/**', route => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: html.slice(0,end) + setup + html.slice(end)
  }));
  await page.goto('http://game.test/');
});

test('winter intro and mechanic demos can be skipped independently', async ({page}) => {
  await page.locator('[data-campaign="christmas"]').click();
  await expect(page.locator('body')).toHaveClass(/winterUI/);
  await page.keyboard.press('Space');
  await expect(page.locator('#winterStorySkip')).toBeHidden();
  await expect(page.locator('#holidayStory')).toBeVisible();
  await page.locator('#startBtn').click();
  await expect(page.locator('#mechanicPreview[open]')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('#mechanicPreview')).toBeHidden();
  await page.locator('#onscreenPauseBtn').click();
  await expect(page.locator('#winterPauseSummary')).toBeVisible();
  await page.locator('#pauseSettingsBtn').click();
  await page.locator('[data-tab="graphics"]').click();
  await expect(page.locator('#reduceMotionToggle')).toBeVisible();
  await page.locator('#settingsCloseBtn').click();
  await page.locator('#quitToMenuBtn').click();
  await page.locator('#confirmQuitBtn').click();
  await expect(page.locator('body')).not.toHaveClass(/winterUI/);
  await page.locator('[data-campaign="classic"]').click();
  await expect(page.locator('#mechanicPreview[open]')).toBeVisible();
});

test('holiday guide and workshop collection keep their return paths', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.winterScreen('pause'));
  await page.locator('#pauseHelpBtn').click();
  await page.locator('#howToPlayBtn').click();
  await expect(page.locator('#howToPlayPanel')).toContainText(/piernik/i);
  await page.locator('#howToPlayCloseBtn').click();
  await page.locator('#helpBackBtn').click();
  await expect(page.locator('#pauseOverlay')).toBeVisible();
  await page.reload();
  await page.evaluate(() => window.winterScreen('shop'));
  await page.locator('#shopCollectionBtn').click();
  await expect(page.locator('#holidayCollection [data-gate]')).toHaveCount(5);
  await page.locator('#holidayCollection [data-gate="2"]').click();
  await expect(page.locator('#ornamentDetail')).toContainText(/piernik/i);
  await page.locator('#collectionCloseBtn').click();
  await expect(page.locator('#shopContinueBtn')).toBeVisible();
});

for (const kind of ['loss','finish']) {
  test('winter results with reduced motion: ' + kind, async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.setViewportSize({width:360,height:740});
    await page.reload();
    await page.evaluate(k => window.winterScreen(k), kind);
    await expect(page.locator('#winterTotal')).toHaveText(/3\D?478/);
    await expect(page.locator('#winterStorySkip')).toBeHidden();
    await expect(page.locator('#chapterMap')).toBeVisible();
    const download = page.waitForEvent('download');
    await page.locator('#shareScorecardBtn').click();
    expect((await download).suggestedFilename()).toMatch(/\.png$/);
    await page.locator(kind === 'loss' ? '#mainMenuBtn' : '#startBtn').click();
    await expect(page.locator('#menuConfigPanel')).toBeVisible();
    await expect(page.locator('body')).not.toHaveClass(/winterUI/);
  });
}
