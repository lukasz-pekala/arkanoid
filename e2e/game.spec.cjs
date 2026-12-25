const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');

test.beforeEach(async ({ page }) => {
  await page.route('http://game.test/**', route => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: html,
  }));
  await page.goto('http://game.test/');
});

test('classic campaign can pause, resume and return to menu', async ({ page }) => {
  await page.locator('[data-campaign="classic"]').click();
  await expect(page.locator('#mechanicPreview[open]')).toBeVisible();
  await page.locator('#mechanicPreviewContinue').click();
  await page.locator('#onscreenPauseBtn').click();
  await expect(page.locator('#pauseOverlay')).toBeVisible();
  await page.locator('#resumeBtn').click();
  await expect(page.locator('#pauseOverlay')).toBeHidden();
  await page.locator('#onscreenPauseBtn').click();
  await page.locator('#quitToMenuBtn').click();
  await page.locator('#confirmQuitBtn').click();
  await expect(page.locator('[data-campaign="classic"]')).toBeVisible();
});

test('co-op setup and holiday campaign are reachable', async ({ page }) => {
  await page.locator('.modeBtn[data-mode="coop"]').click();
  await page.locator('[data-campaign="classic"]').click();
  await expect(page.locator('#coopSetupPrompt')).toBeVisible();
  await page.goto('http://game.test/');
  await page.locator('.modeBtn[data-mode="single"]').click();
  await page.locator('[data-campaign="christmas"]').click();
  await expect(page.locator('#holidayStory')).toBeVisible();
  await page.locator('#startBtn').click();
  await expect(page.locator('#mechanicPreview[open]')).toBeVisible();
  await page.locator('#mechanicPreviewContinue').click();
});

test('settings persist after reload', async ({ page }) => {
  await page.locator('#settingsBtn').click();
  await page.locator('#settingsMuteBtn').click();
  await page.reload();
  await page.locator('#settingsBtn').click();
  await expect(page.locator('#settingsMuteBtn')).toHaveText(/unmute/i);
});

test('Polish main menu keeps both campaigns reachable on narrow screens', async ({page}) => {
  await page.locator('#languageFlag').click();
  await page.locator('#languageSelect [data-language="pl"]').click();
  for (const [width, height] of [[1366, 768], [390, 844], [320, 568], [844, 390]]) {
    await page.setViewportSize({width, height});
    const menu = page.locator('#overlay');
    await expect(menu.locator('[data-campaign]')).toHaveCount(2);
    for (const button of await menu.locator('[data-campaign]').all()) {

      await expect(button).toBeInViewport({ratio: 0.99});
      await button.click({trial: true});
    }
    expect(await menu.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  }
  await page.locator('[data-diff="veryhard"]').click();
  await expect(page.locator('#difficultySlider')).toHaveValue('3');
  await page.locator('#helpBtn').click();
  await expect(page.locator('#helpOverlay')).toBeVisible();
  await page.reload();
  await expect(page.locator('#difficultySlider')).toHaveValue('3');
  await expect(page.locator('[data-campaign="christmas"]')).toContainText('Bożonarodzeniowa');
});
