const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../../..')] }));
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'docs', 'holiday-story');
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8').replace(
  '})();\n</script>',
  `window.captureStory = (chapter) => {
    setLanguage('pl');
    if (chapter === 0) { document.querySelector('[data-campaign="christmas"]').click(); return; }
    startGame(1, false, true);
    level = chapter;
    state = 'levelclear';
    updateHud();
    const tiers = {3:{count:0,points:0},4:{count:0,points:0},5:{count:0,points:0}};
    showLevelClear(42, 320, {base:320,bank:0,tiers}, 0, '', 100,
      {isNewBestTime:false,isNewBestScore:false}, 'Visit workshop', () => openShop());
  };\n})();\n</script>`);
(async () => {
  const browser = await chromium.launch({headless:true, channel:"chrome"});
  const page = await browser.newPage({viewport:{width:1280,height:900}, deviceScaleFactor:1});
  await page.route('http://story.test/**', route => route.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  for (const [chapter, name] of [[0,'01-intro'],[1,'02-warehouse'],[4,'03-grinch'],[5,'04-flight']]) {
    await page.goto('http://story.test/');
    await page.evaluate(n => window.captureStory(n), chapter);
    await page.waitForTimeout(1100);
    await page.locator('#holidayStory').waitFor({state:'visible'});
    if (chapter && await page.locator('#specialMeterWrap').isVisible()) throw new Error('Gameplay meter visible on chapter screen');
    await page.screenshot({path:path.join(out, name + '.png')});
  }
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://story.test/');
  await page.evaluate(() => window.captureStory(2));
  await page.waitForTimeout(1100);
  await page.locator('#holidayStory').waitFor({state:'visible'});
  if (await page.locator('#specialMeterWrap').isVisible()) throw new Error('Gameplay meter visible on mobile');
  await page.screenshot({path:path.join(out, '05-mobile.png')});
  await page.locator('#startBtn').click();
  await page.setViewportSize({width:360,height:640});
  await page.goto('http://story.test/');
  await page.evaluate(() => window.captureStory(4));
  await page.locator('#startBtn').click();
  await browser.close();
})().catch(e => { console.error(e); process.exitCode = 1; });
