const {test, expect} = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const end = html.lastIndexOf('})();');
const probe = `
  window.visitWorkshop = (holiday, reduced, locale = 'pl') => {
    setLanguage(locale);
    startGame(1, false, holiday);
    seenMechanics = new Set(Object.keys(mechanicGuide));
    reduceMotion = reduced;
    document.body.classList.toggle('reduceMotion', reduced);
    cores = 54;
    openShop();
    window.workshopStatus = () => ({level, ammo:weaponAmmo.gun, cores, launcher:weaponTiers.rocket});
  };
`;

test.beforeEach(async ({page}) => {
  await page.route('http://game.test/**', route => route.fulfill({
    contentType:'text/html; charset=utf-8', body:html.slice(0,end) + probe + html.slice(end)
  }));
  await page.goto('http://game.test/');
});

for (const mobile of [false, true]) {
  test('workshop purchases and next chapter – ' + (mobile ? 'mobile' : 'desktop'), async ({page}) => {
    if (mobile) await page.setViewportSize({width: 320, height: 568});
    await page.evaluate(reduced => window.visitWorkshop(true, reduced), mobile);
    const shop = page.locator('#shopPanel');
    const next = page.locator('#shopContinueBtn');
    await expect(next).toHaveText('Rozpocznij następny rozdział');
    await expect(next).toBeInViewport({ratio: 0.99});
    await expect(shop).not.toContainText('snowballs');
    await expect(shop.locator('[data-shop-art="field"] button')).toBeDisabled();
    const unlock = shop.locator('[data-shop-art="rocket"] button');
    await expect(unlock).toContainText('+3 śnieżki');
    await unlock.click();
    await expect(unlock).toContainText('+5 śnieżek');
    await expect(unlock).toBeDisabled();
    await expect(shop.locator('[data-shop-art="rocket"]')).toBeFocused();
    await expect(page.locator('#shopCoresVal')).toHaveText('24');
    await shop.locator('[data-shop-art="ammo"] button').first().click();
    await expect(page.locator('#shopCoresVal')).toHaveText('4');
    expect(await page.evaluate(() => window.workshopStatus())).toEqual({level:1, ammo:43, cores:4, launcher:1});
    expect(await page.locator('#shopScroll').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await expect(next).toBeInViewport({ratio: 0.99});
    await next.click();
    await expect(shop).toBeHidden();
    expect((await page.evaluate(() => window.workshopStatus())).level).toBe(2);
  });
}

test('classic depot keeps sector navigation and original weapons', async ({page}) => {
  await page.evaluate(() => window.visitWorkshop(false, false));
  await expect(page.locator('#shopContinueBtn')).toHaveText('Rozpocznij następny sektor');
  await expect(page.locator('#workshopScene')).toBeHidden();
  await expect(page.locator('#shopPanel [data-shop-art]')).toHaveCount(0);
});

test('English workshop shows the correct reward and chapter action', async ({page}) => {
  await page.evaluate(() => window.visitWorkshop(true, false, 'en'));
  await expect(page.locator('[data-shop-art="rocket"] button')).toContainText('+3 snowballs');
  await expect(page.locator('#shopContinueBtn')).toHaveText('Start next chapter');
  await expect(page.locator('#shopCoresVal')).toHaveText('54');
});
