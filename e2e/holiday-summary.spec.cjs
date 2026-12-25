const {test, expect} = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const end = html.lastIndexOf('})();');
const probe = `
  window.clearGate = (reduced, gate = 4) => {
    setLanguage('pl');
    reduceMotion = reduced;
    startGame(gate, false, true);
    seenMechanics = new Set(Object.keys(mechanicGuide));
    state = 'playing';
    overlay.classList.add('hidden');
    const before = cores;
    levelStats.basePoints = 187;
    levelStats.bankPoints = 150;
    levelStats.comboTiers = {3:{count:1,points:29},4:{count:1,points:32},5:{count:30,points:1455}};
    levelStats.lifeLostThisLevel = true;
    score = levelStats.startScore + 3103;
    bricks.forEach(b => b.alive = false);
    capsules = [];
    updateBreakout(.001);
    window.results = () => ({state, reward: cores - before, score: score - levelStats.startScore});
  };
`;

test.use({hasTouch:true});
for (const mode of ['space', 'touch', 'reduced']) {
  test('holiday chapter summary – ' + mode, async ({page}) => {
    if (mode === 'touch') await page.setViewportSize({width:390, height:844});
    await page.route('http://game.test/**', route => route.fulfill({
      contentType: 'text/html; charset=utf-8', body: html.slice(0,end) + probe + html.slice(end)
    }));
    await page.goto('http://game.test/');
    // Freeze the animation clock so a slow runner cannot finish the intro before the skip.
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    await page.evaluate(reduced => window.clearGate(reduced), mode === 'reduced');
    const skip = page.locator('#chapterSkip');
    if (mode !== 'reduced') {
      await expect(skip).toBeVisible();
      if (mode === 'space') await page.keyboard.press('Space');
      else await skip.tap();
    }
    await expect(skip).toBeHidden();
    await expect(page.locator('#lcTotal')).toHaveText(/3\D?478/);
    await expect(page.locator('#chapterMap')).toBeVisible();
    await expect(page.locator('#chapterRewards')).toContainText('Korona Grincha');
    await expect(page.locator('#holidayStory')).toContainText('Przy ostatniej bramie');
    expect(await page.evaluate(() => window.results())).toEqual({state:'levelclear', score:3478, reward:10});
    const score = await page.locator('#levelClearPanel').boundingBox();
    const story = await page.locator('#holidayStory').boundingBox();
    expect(score.x + score.width <= story.x || score.y + score.height <= story.y).toBe(true);
    await page.locator('#startBtn').click();
    await expect(page.locator('#shopPanel')).toBeVisible();
    expect((await page.evaluate(() => window.results())).reward).toBe(10);
  });
}

test('final gate finishes automatically and continues into the gift flight', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('http://game.test/**', route => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: html.slice(0,end) + probe + html.slice(end)
  }));
  await page.goto('http://game.test/');
  await page.evaluate(() => window.clearGate(false, 5));
  await expect(page.locator('#chapterSkip')).toBeHidden();
  await expect(page.locator('#chapterRewards')).toContainText('Gwiazda Północy');
  await page.locator('#startBtn').click();
  await expect.poll(() => page.evaluate(() => window.results().state)).toBe('spaceship');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  expect(errors).toEqual([]);
});
