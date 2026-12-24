const {test, expect} = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

// Keep the clock deterministic and exercise the real renderer and results panel.
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const end = html.lastIndexOf('})();');
const probe = `
  window.testVictory = (scenario) => {
    reduceMotion = scenario === 'reduced';
    startGame(4, false, true);
    seenMechanics = new Set(Object.keys(mechanicGuide));
    state = 'playing';
    overlay.classList.add('hidden');
    const tick = n => { for (let i=0; i<n; i++) update(.025); draw(); };
    tick(10); // Include the entrance card.
    const boss = bricks.find(b => b.isBoss);
    if (scenario !== 'quit') for (const b of bricks) b.alive = b.isBoss;
    boss.hp = 1;
    capsuleSpawnCooldown = 1;
    damageBrick(boss, 1);
    tick(1);
    const hidden = () => overlay.classList.contains('hidden');
    const before = {state, hidden:hidden(), score};
    if (scenario === 'quit') pauseGame();
    if (scenario === 'menu' || scenario === 'quit') returnToMenu();
    tick(40);
    const midway = hidden();
    tick(40);
    return {before, midway, state, score, life:boss.victoryLife, pending:!!boss.showResults};
  };
`;

for (const scenario of ['normal', 'reduced', 'menu', 'quit']) {
  test('winter boss victory – ' + scenario, async ({page}) => {
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.route('http://game.test/**', route => route.fulfill({
      contentType: 'text/html; charset=utf-8', body: html.slice(0,end) + probe + html.slice(end)
    }));
    await page.goto('http://game.test/');
    const result = await page.evaluate(s => window.testVictory(s), scenario);
    expect(result.before.state).toBe(scenario === 'quit' ? 'playing' : 'levelclear');
    expect(result.before.hidden).toBe(scenario !== 'reduced');
    expect(result.midway).toBe(scenario === 'normal');
    expect(result.life).toBe(0);
    expect(result.pending).toBe(false);
    if (scenario === 'menu' || scenario === 'quit') {
      expect(result.state).toBe('menu');
      await expect(page.locator('#levelClearPanel')).toBeHidden();
      await expect(page.locator('#menuConfigPanel')).toBeVisible();
    } else {
      expect(result.score).toBe(result.before.score);
      await expect(page.locator('#levelClearPanel')).toBeVisible();
    }
  });
}
