const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.SMOKE_BROWSER ||
      (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined)
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
    const select = async lang => page.locator(`[data-language="${lang}"]`).evaluate(el => el.click());
    const contains = async (selector, text) => {
      const actual = await page.locator(selector).innerText();
      assert.ok(actual.toLocaleLowerCase('pl').includes(text.toLocaleLowerCase('pl')), `${selector}: missing ${text}; got ${actual}`);
    };
    await select('pl');
    await contains('#overlay', 'Zagraj w klasyczną kampanię');
    await page.locator('#helpBtn').click();
    await page.locator('#howToPlayBtn').click();
    await contains('#howToPlayOverlay', 'Rozbij wszystkie klocki');
    await contains('#howToPlayControlsText', 'Gracz 1');
    await select('en');
    await contains('#howToPlayOverlay', 'Break every brick');
    await contains('#howToPlayControlsText', 'Player 1');
    await select('pl');
    await page.locator('#howToPlayCloseBtn').click();
    await page.locator('#brickGuideMenuBtn').click();
    await contains('#brickLegendOverlay', 'Wzmocniony klocek');
    await page.locator('#brickLegendCloseBtn').click();
    await page.locator('#capsuleLegendMenuBtn').click();
    await contains('#capsuleLegendOverlay', 'PRZEWODNIK KAPSUŁ');
    await page.locator('#capsuleLegendCloseBtn').click();
    await page.locator('#collectionMenuBtn').click();
    await contains('#holidayCollection', 'Ozdoby świąteczne');
    await page.locator('#collectionCloseBtn').click();
    await page.locator('#helpBackBtn').click();
    await page.locator('#settingsBtn').click();
    await page.locator('[data-tab="graphics"]').click();
    await contains('#settingsOverlay', 'Ogranicz ruch');
    assert.equal(await page.locator('#soundtrackSelect option[value="auto"]').textContent(), 'Automatycznie');
    assert.deepEqual(errors, []);
    console.log('Language checks passed');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
