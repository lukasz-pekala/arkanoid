const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(require.resolve('playwright', {paths:[path.resolve(__dirname,'../../..')]}));
const root = path.resolve(__dirname,'..');
const out = path.join(root,'docs','ui-spacing');
fs.mkdirSync(out,{recursive:true});
const html = fs.readFileSync(path.join(root,'dist/index.html'),'utf8').replace('})();\n</script>',
  `window.auditShop = () => { startGame(1, false, true); openShop(); };\n})();\n</script>`);
(async () => {
 const browser = await chromium.launch({headless:true,channel:'chrome'});
 for (const [label, viewport] of [['desktop',{width:1280,height:900}],['mobile',{width:390,height:844}]]) {
  const page = await browser.newPage({viewport});
  await page.route('http://spacing.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  const home=()=>page.goto('http://spacing.test/');
  const shot=async n=>{ await page.waitForTimeout(300); await page.screenshot({path:path.join(out,label+'-'+n+'.png')}); };
  await home(); await shot('menu');
  if (label === 'desktop') {
    await page.locator('#languageFlag').click();
    await page.locator('[data-language="pl"]').click();
    await shot('kampania');
    const slider = page.locator('#difficultySlider');
    await slider.focus();
    await slider.press('End');
    if (await slider.getAttribute('aria-valuetext') !== 'Bardzo trudny') throw new Error('Difficulty slider did not update');
    await page.locator('.diffBtn[data-diff="medium"]').click();
    if (await slider.inputValue() !== '1') throw new Error('Difficulty legend did not synchronize');
    await page.locator('[data-campaign="christmas"]').click();
    // Campaign buttons open their destination immediately.
    await page.locator('#holidayStory').waitFor({state:'visible'});
    await shot('kampania-swiateczna');
    await page.locator('#startBtn').click();
    await page.locator('#overlay').waitFor({state:'hidden'});
    await home();
  }
  await page.locator('#helpBtn').click(); await shot('help');
  await page.locator('#howToPlayBtn').click(); await shot('how-to');
  await home(); await page.locator('#settingsBtn').click(); await shot('settings');
  await home(); await page.locator('[data-campaign="classic"]').click();
  if (await page.locator('#mechanicPreview[open]').count()) await page.locator('#mechanicPreviewContinue').click();
  await page.locator('#onscreenPauseBtn').click(); await shot('pause');
  await home(); await page.evaluate(()=>window.auditShop()); await shot('shop');
  await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
