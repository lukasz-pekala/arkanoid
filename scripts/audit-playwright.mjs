import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [path.join(root, 'scripts', 'build.js')], {stdio:'inherit'});
const output = path.join(root, 'dist', 'playwright-audit');
fs.mkdirSync(output, {recursive:true});
// Instrument a temporary build only. The shipped game never exposes these hooks.
const built = fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
const closureEnd = built.lastIndexOf('})();');
if (closureEnd < 0) throw new Error('Game closure not found');
const visualFile = path.join(output, 'visual-test.html');
fs.writeFileSync(visualFile, built.slice(0,closureEnd) + `
  let iceProbe = null;
  window.__visualTest = {
    shop: () => { level = 1; openShop(); },
    clearLevel: () => { bricks.forEach(b => { b.alive = false; }); capsules = []; updateBreakout(.001); },
    fundShop: () => { cores = 100; renderShop(); },
    normalShop: () => { holidayActive = false; level = 5; cores = 100; openShop(); },
    levelSelect: () => { renderLevelSelect(); levelSelectOverlay.classList.remove('hidden'); },
    coopFlight: (holiday) => { holidayActive = holiday; startSpaceshipStage(); },
    greenPosition: () => ({x:ships.green.x,y:ships.green.y}),
    audioProbe: async () => {
      ensureAudio();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      await preloadSantaCheer();
      if (!santaCheerBuffer) return {decoded:false};
      const samples = santaCheerBuffer.getChannelData(0);
      let peak = 0;
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
      const original = audioCtx.createBufferSource.bind(audioCtx);
      let starts = 0;
      audioCtx.createBufferSource = () => {
        const source = original(), start = source.start.bind(source);
        source.start = (...args) => { starts++; return start(...args); };
        return source;
      };
      const oldMuted = muted, oldVolume = volume;
      muted = false; volume = .7; lastSantaLaughAt = -Infinity;
      santaLaugh(); santaLaugh();
      muted = true; lastSantaLaughAt = -Infinity; santaLaugh();
      muted = false; volume = 0; santaLaugh();
      muted = oldMuted; volume = oldVolume; audioCtx.createBufferSource = original;
      return {decoded:true, duration:santaCheerBuffer.duration, peak, starts};
    },
    toastProbe: () => { showToast('Boss Brick defeated!', true, '👑', 5000); },
    readyBurst: () => { specialMeter = SPECIAL_METER_MAX; updateHud(); },
    rocketStatus: () => ({ owned: weaponsOwned.rocket, ammo: weaponAmmo.rocket }),
    boss: () => { shopOverlay.classList.add('hidden'); level = 4; buildLevel(level); state = 'playing'; updateHud(); },
    breakIce: () => {
      const brick = bricks.find(b => b.alive && b.type === 'normal' && !b.isBoss);
      if (!brick) throw new Error('No ordinary brick for ice VFX probe');
      particles.length = 0; brick.frozen = true; brick.hp = 1;
      damageBrick(brick, 1, {});
      iceProbe = particles.find(p => p.kind === 'snow');
      return { snow: particles.filter(p => p.kind === 'snow').length,
        shards: particles.filter(p => p.kind === 'shard').length,
        y: iceProbe && iceProbe.y, life: iceProbe && iceProbe.life };
    },
    iceState: () => iceProbe && ({y:iceProbe.y, life:iceProbe.life}),
    aimPreview: () => {
      const target = bricks.find(b => b.type === 'normal' && !b.isBoss);
      if (!target) throw new Error('No target for bounce preview');
      bricks.forEach(b => { b.alive = false; });
      Object.assign(target, {alive:true,x:W/2-target.w/2,y:160,frozen:false,spawnProgress:1});
      const p = paddles.red;
      p.x = W/2-p.width/2; p.equippedWeapon = 'cannon'; mouseX = W/2;
      ballStatus.phase = 0;
      ballStatus.explosiveCharges = 0;
      Object.assign(ball,{x:W/2,y:PADDLE_Y-180,vx:0,vy:200,launched:true,held:null});
      state = 'playing'; salvageBeacon = true;
      const landing = rallyLandingX(ball.x,ball.y,ball.vx,ball.vy,PADDLE_Y,ballRadius(),W);
      const segments = rallyBouncePreview(landing,p.x,p.width,PADDLE_Y,ballRadius(),W,[target]);
      const probe = {x:landing,y:PADDLE_Y-ballRadius(),vx:0,vy:-300};
      const previousHp = target.hp, previousMaxHp = target.maxHp;
      target.hp = target.maxHp = 5; target.hitCooldown = 0;
      for (let i=0;i<300 && target.hp === 5;i++) stepBallThroughBricks(probe,0,-300/120,ballRadius());
      const actualY = target.hp < 5 ? probe.y : null;
      target.hp = previousHp; target.maxHp = previousMaxHp; target.hitCooldown = 0;
      return {segments,actualY};
    },
    flight: () => { level = 5; startSpaceshipStage(); }
  };
` + built.slice(closureEnd));
const browserPath = process.env.SMOKE_BROWSER ||
  (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : undefined);
const browser = await chromium.launch({headless:true, args:['--mute-audio'], ...(browserPath ? {executablePath:browserPath} : {})});
let errors = [];
try {
  for (const [width,height,touch] of [[390,844,true],[844,390,true],[1280,720,false]]) {
    const context = await browser.newContext({viewport:{width,height}, hasTouch:touch, isMobile:touch});
    const page = await context.newPage();
    await page.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.fillText;
      window.__canvasLabels = new Set();
      CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
        if (typeof text === 'string') window.__canvasLabels.add(text);
        return original.call(this, text, ...args);
      };
    });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(pathToFileURL(visualFile).href);
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="pl"]').click();
    for (const [selector,attribute,value] of [
      ['#settingsBtn','aria-label','Ustawienia'], ['#muteBtn','aria-label','Wycisz dźwięk'],
      ['#onscreenPauseBtn','aria-label','Pauza'], ['#weaponSwapBtn','aria-label','Zmień broń'],
      ['#languageFlag','aria-label','Język'], ['#initialsInput','placeholder','Twoje imię']
    ]) {
      if (await page.locator(selector).getAttribute(attribute) !== value)
        throw new Error(`Missing Polish ${attribute} on ${selector} at ${width}`);
    }
    if (!await page.locator('#storageWarning').textContent().then(s => s.includes('Ta przeglądarka nie pozwala')))
      throw new Error(`Storage warning was not translated at ${width}`);
    await page.screenshot({path:path.join(output,`menu-${width}.png`)});
    await page.locator('#settingsBtn').click();
    await page.locator('#settingsMuteBtn').click();
    if (await page.locator('#muteBtn').getAttribute('aria-label') !== 'Włącz dźwięk')
      throw new Error(`Muted state is not announced in Polish at ${width}`);
    await page.locator('#settingsMuteBtn').click();
    if (await page.locator('#muteBtn').getAttribute('aria-label') !== 'Wycisz dźwięk')
      throw new Error(`Unmuted state is not announced in Polish at ${width}`);
    await page.locator('[data-tab="graphics"]').click();
    const largest = page.locator('.textSizeBtn[data-scale="larger"]');
    await largest.click();
    if (await largest.getAttribute('aria-pressed') !== 'true' || await largest.getAttribute('aria-label') !== 'Największy tekst')
      throw new Error(`Text-size setting has incorrect accessibility state at ${width}`);
    await page.screenshot({path:path.join(output,`settings-large-${width}.png`)});
    await page.locator('#settingsCloseBtn').click();
    await page.locator('#helpBtn').click();
    await page.locator('#howToPlayBtn').click();
    if (touch && !await page.locator('#howToPlayControlsText').textContent().then(s => s.includes('Przesuwaj suwak')))
      throw new Error(`Touch controls are not in Polish at ${width}`);
    if (width <= 640 || height <= 500) {
      const flag = await page.locator('#languageFlag').boundingBox();
      const panel = await page.locator('#howToPlayPanel').boundingBox();
      if (!flag || !panel || flag.y + flag.height > panel.y + 1)
        throw new Error(`Language control covers the help panel at ${width}`);
    }
    const burstKey = page.locator('#howToPlayList .howToPlayRow').filter({hasText:'Impuls ratunkowy'}).locator('kbd');
    if (await burstKey.textContent() !== 'V') throw new Error(`Burst key missing from help at ${width}`);
    await burstKey.scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(output,`help-large-${width}.png`)});
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="en"]').click();
    if (await page.locator('#settingsBtn').getAttribute('aria-label') !== 'Settings' ||
        await page.locator('#muteBtn').getAttribute('aria-label') !== 'Mute sound')
      throw new Error(`Accessible labels did not switch back to English at ${width}`);
    if (!await page.locator('#howToPlayList').textContent().then(s => s.includes('At 100%, press V or click')))
      throw new Error(`Help did not switch back to English at ${width}`);
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="pl"]').click();
    if (!await page.locator('#howToPlayList').textContent().then(s => s.includes('Przy 100% naciśnij V lub kliknij')))
      throw new Error(`Burst help was not translated at ${width}`);
    await page.locator('#howToPlayCloseBtn').click();
    await page.locator('#capsuleLegendMenuBtn').click();
    if (await page.locator('#capsuleLegendList .capsuleSwatch canvas').count() < 12)
      throw new Error(`Pickup guide is missing its in-game symbols at ${width}`);
    await page.evaluate(() => document.body.classList.add('stretchCanvas'));
    const iconBox = await page.locator('#capsuleLegendList .capsuleSwatch canvas').first().boundingBox();
    if (!iconBox || Math.abs(iconBox.width - 24 * 1.3) > 2 || Math.abs(iconBox.height - 24 * 1.3) > 2)
      throw new Error(`Pickup guide symbol changed size with stretch mode at ${width}: ${JSON.stringify(iconBox)}`);
    await page.evaluate(() => document.body.classList.remove('stretchCanvas'));
    await page.screenshot({path:path.join(output,`capsule-guide-${width}.png`)});
    await page.locator('#capsuleLegendCloseBtn').click();
    await page.locator('#collectionMenuBtn').click();
    await page.locator('#collectionAchievements').getByText('Rozbito pierwszy złoty klocek').waitFor();
    await page.locator('#collectionCosmetics').getByText('Aurum (rozbij złoty klocek) — zablokowano').waitFor();
    if (!await page.locator('#collectionAchievementCount').textContent().then(s => s.includes('Zdobyto:')))
      throw new Error(`Collection count is not translated at ${width}`);
    await page.screenshot({path:path.join(output,`collection-large-${width}.png`)});
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="en"]').click();
    await page.locator('#collectionAchievements').getByText('First Gold Brick broken').waitFor();
    await page.locator('#collectionCosmetics').getByText('Aurum (clear a Gold brick) — locked').waitFor();
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="pl"]').click();
    await page.locator('#collectionCloseBtn').click();
    await page.locator('#helpBackBtn').click();
    if (!touch) {
      await page.evaluate(() => window.__visualTest.levelSelect());
      if (!await page.locator('#lsdBrief').textContent().then(s => s.includes('Plansza treningowa')))
        throw new Error('Polish level briefing is missing');
      await page.locator('#levelSelectList .lsRow').nth(1).click();
      if (!await page.locator('#lsdTitle').textContent().then(s => s.startsWith('Sektor 2:')))
        throw new Error('Polish locked sector title is missing');
      await page.locator('#languageFlag').click();
      await page.locator('#languageSelect [data-language="en"]').click();
      if (!await page.locator('#lsdTitle').textContent().then(s => s.startsWith('Sector 2:')))
        throw new Error('Changing language reset or failed to translate the selected sector');
      await page.locator('#languageFlag').click();
      await page.locator('#languageSelect [data-language="pl"]').click();
      await page.locator('#levelSelectCloseBtn').click();
    }
    await page.locator('#settingsBtn').click();
    await page.locator('[data-tab="graphics"]').click();
    await page.locator('.textSizeBtn[data-scale="normal"]').click();
    if (!touch) {
      await page.locator('[data-tab="controls"]').click();
      await page.locator('#rebindFireBtn').click();
      await page.keyboard.press('z');
      if (await page.locator('#rebindFireBtn').textContent() !== 'Z')
        throw new Error('Fire key was not rebound');
    }
    await page.locator('#settingsCloseBtn').click();
    await page.locator('#holidayBtn').scrollIntoViewIfNeeded();
    await page.locator('#holidayBtn').click();
    await page.getByText('Rozpocznij świąteczną misję').waitFor();
    await page.screenshot({path:path.join(output,`briefing-${width}.png`)});
    await page.locator('#startBtn').click();
    await page.locator('#overlay').waitFor({state:'hidden'});
    if (touch) {
      const arrow = await page.locator('#paddleSliderTrack').evaluate(el => getComputedStyle(el, '::before').content);
      if (!arrow.includes('‹')) throw new Error(`Touch slider direction cue is missing at ${width}`);
    }
    if (!await page.locator('#livesRow').getAttribute('aria-label').then(s => s.startsWith('Życia:')))
      throw new Error(`Lives are not announced in Polish at ${width}`);
    if (!touch) {
      await page.waitForFunction(() => window.__canvasLabels.has('Z'));
    }
    const game = page.locator('#game');
    const before = await game.boundingBox();
    if (!before || before.x < 0 || before.y < 0 || before.x+before.width > width+1 || before.y+before.height > height+1)
      throw new Error(`Game outside viewport ${width}: ${JSON.stringify(before)}`);
    await page.screenshot({path:path.join(output,`game-${width}.png`)});
    if (!touch) {
      await page.evaluate(() => window.__visualTest.readyBurst());
      await page.evaluate(() => window.__visualTest.toastProbe());
      await page.waitForFunction(() => [...document.querySelectorAll('#toastContainer .toast')].some(el => el.textContent.includes('Pokonano bossa!')));
      if (await page.locator('#specialMeterHelp kbd').textContent() !== 'V' ||
          !await page.locator('#specialMeterHelp').textContent().then(s => s.includes('Naciśnij V lub kliknij')))
        throw new Error('Polish burst hint or key label is missing');
      await page.locator('#languageFlag').click();
      await page.locator('#languageSelect [data-language="en"]').click();
      if (!await page.locator('#specialMeterHelp').textContent().then(s => s.includes('Press V or click to activate')))
        throw new Error('Burst hint did not switch to English');
      await page.locator('#languageFlag').click();
      await page.locator('#languageSelect [data-language="pl"]').click();
      if (!await page.locator('#specialMeterWrap').getAttribute('title').then(s => s.startsWith('Rozbijaj')))
        throw new Error('Burst tooltip did not switch to Polish');
    }
    await page.locator('#onscreenPauseBtn').click();
    await page.locator('#pauseOverlay').waitFor({state:'visible'});
    const paused = await game.boundingBox();
    if (['x','y','width','height'].some(k => Math.abs(paused[k]-before[k]) > 1))
      throw new Error(`Game moved during pause ${width}`);
    await page.screenshot({path:path.join(output,`pause-${width}.png`)});
    await page.locator('#restartLevelBtn').click();
    if (!await page.locator('#pauseRestartConfirm').textContent().then(s => s.includes('Powtórzyć poziom?')))
      throw new Error(`Restart confirmation was not translated at ${width}`);
    await page.locator('#cancelRestartBtn').click();
    await page.locator('#quitToMenuBtn').click();
    if (!await page.locator('#pauseQuitConfirm').textContent().then(s => s.includes('Wyjść do menu?')))
      throw new Error(`Quit confirmation was not translated at ${width}`);
    await page.locator('#cancelQuitBtn').click();
    await page.locator('#resumeBtn').click();
    await page.locator('#resumeCountdown').waitFor({state:'visible'});
    await page.screenshot({path:path.join(output,`countdown-${width}.png`)});
    await page.locator('#resumeCountdown').waitFor({state:'hidden'});
    await page.evaluate(() => window.__visualTest.clearLevel());
    await page.locator('#levelClearPanel').waitFor({state:'visible'});
    await page.getByRole('button', {name:'Odwiedź warsztat'}).waitFor();
    await page.waitForTimeout(1000);
    const breakdown = await page.evaluate(() => {
      const number = id => Number(document.getElementById(id).textContent.replace(/[^\d]/g,''));
      return {base:number('lcBase'), dodge:number('lcDodge'), life:number('lcLife'), total:number('lcTotal')};
    });
    if (breakdown.base + breakdown.dodge + breakdown.life !== breakdown.total)
      throw new Error(`Result breakdown does not add up at ${width}: ${JSON.stringify(breakdown)}`);
    await page.screenshot({path:path.join(output,`level-result-${width}.png`)});
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="en"]').click();
    await page.getByRole('button', {name:'Visit workshop'}).waitFor();
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="pl"]').click();
    await page.getByRole('button', {name:'Odwiedź warsztat'}).click();
    await page.locator('#shopOverlay').waitFor({state:'visible'});
    const shopArea = await page.locator('#shopScroll').boundingBox();
    const shopButton = await page.locator('#shopContinueBtn').boundingBox();
    if (!shopArea || !shopButton || shopArea.y+shopArea.height > shopButton.y+1 ||
        shopButton.y+shopButton.height > height+1)
      throw new Error(`Workshop overlaps or is clipped at ${width}`);
    // Bounding boxes alone miss fixed, higher-z-index controls covering a modal.
    for (const selector of ['#shopContinueBtn', '#shopItems .shopItem']) {
      const target = page.locator(selector).first();
      if (!await target.count()) throw new Error(`Missing workshop target ${selector}`);
      const uncovered = await target.evaluate(el => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2, y = Math.max(r.top, 0) + Math.min(r.height, window.innerHeight - Math.max(r.top, 0)) / 2;
        const top = document.elementFromPoint(x,y);
        return !!top && (top === el || el.contains(top));
      });
      if (!uncovered) throw new Error(`Workshop target ${selector} is covered at ${width}`);
    }
    await page.screenshot({path:path.join(output,`shop-${width}.png`)});
    await page.evaluate(() => window.__visualTest.fundShop());
    const launcher = page.locator('#shopItems .shopItem').filter({hasText:'Wyrzutnia śnieżek'});
    await launcher.locator('button').click();
    const purchase = await page.evaluate(() => window.__visualTest.rocketStatus());
    if (!purchase.owned || purchase.ammo < 1)
      throw new Error(`Snowball launcher purchase failed at ${width}: ${JSON.stringify(purchase)}`);
    await page.locator('#shopItems .shopItem').filter({hasText:'Salwy śnieżek'}).getByText('Teraz: 1 szt.').waitFor();
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="en"]').click();
    await page.locator('#shopItems .shopItem').filter({hasText:'Snowball volleys'}).getByText('Current: 1 volley').waitFor();
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="pl"]').click();
    await launcher.getByText('Teraz: 3 śnieżki w salwie').waitFor();
    await launcher.locator('button').click();
    await launcher.getByText('Teraz: 5 śnieżek w salwie').waitFor();
    await page.evaluate(() => window.__visualTest.fundShop());
    await launcher.locator('button').click();
    await launcher.getByText('Teraz: 7 śnieżek w salwie').waitFor();
    await page.locator('#shopContinueBtn').click();
    await page.locator('#shopOverlay').waitFor({state:'hidden'});
    if (!await page.locator('#specialMeterWrap').isVisible())
      throw new Error(`Gameplay HUD did not return after workshop at ${width}`);
    await page.evaluate(() => window.__visualTest.boss());
    await page.waitForTimeout(1700);
    await page.screenshot({path:path.join(output,`boss-${width}.png`)});
    if (width === 1280) {
      const ice = await page.evaluate(() => window.__visualTest.breakIce());
      if (!ice.snow || !ice.shards) throw new Error(`Missing ice or snow particles: ${JSON.stringify(ice)}`);
      await page.waitForTimeout(200);
      const next = await page.evaluate(() => window.__visualTest.iceState());
      if (!next || next.y <= ice.y || next.life >= ice.life)
        throw new Error(`Snow particles did not fall and age: ${JSON.stringify({ice,next})}`);
      await page.screenshot({path:path.join(output,'ice-shatter-1280.png')});
    }
    const preview = await page.evaluate(() => window.__visualTest.aimPreview());
    if (!preview.segments.length || !preview.segments.at(-1).hit || preview.actualY === null ||
        Math.abs(preview.segments.at(-1).y2-preview.actualY) > 2)
      throw new Error(`Bounce preview differs from actual collision: ${JSON.stringify(preview)}`);
    await page.waitForTimeout(100);
    await page.screenshot({path:path.join(output,`bounce-preview-${width}.png`)});
    await page.evaluate(() => window.__visualTest.flight());
    await page.waitForTimeout(250);
    const hud = await page.locator('#hud').boundingBox();
    const timer = await page.locator('#stageTimer').boundingBox();
    const flight = await game.boundingBox();
    if (!hud || !timer || !flight || timer.y < hud.y+hud.height-1 ||
        flight.y < timer.y+timer.height-1 || flight.y+flight.height > height+1)
      throw new Error(`Gift-stage layout overlaps at ${width}: ${JSON.stringify({hud,timer,flight})}`);
    await page.screenshot({path:path.join(output,`flight-${width}.png`)});
    if (width === 1280) {
      const audio = await page.evaluate(() => window.__visualTest.audioProbe());
      if (!audio.decoded || audio.duration < .8 || audio.duration > 1.3 || audio.peak < .05 || audio.starts !== 1)
        throw new Error(`Santa cheer failed decode or playback controls: ${JSON.stringify(audio)}`);
    }
    await context.close();
    console.log(`Playwright ${width}x${height}: menu, briefing, game, pause, workshop, boss and gift stage passed`);
  }
  {
    const context = await browser.newContext({viewport:{width:800,height:600}});
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(pathToFileURL(visualFile).href);
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="pl"]').click();
    await page.locator('.modeBtn[data-mode="coop"]').click();
    await page.locator('#startBtn').click();
    await page.locator('#coopSetupPrompt').waitFor({state:'visible'});
    if (await page.locator('#coopSetupRedSteer kbd').count() !== 4 ||
        await page.locator('#coopSetupGreenFire kbd').textContent() !== 'K' ||
        !await page.locator('#coopSetupGreenSteer').textContent().then(s => s.includes('Mysz lub')))
      throw new Error('Polish co-op instructions are incomplete');
    await page.screenshot({path:path.join(output,'coop-800.png')});
    await page.locator('#languageFlag').click();
    await page.locator('#languageSelect [data-language="en"]').click();
    if (!await page.locator('#coopSetupGreenSteer').textContent().then(s => s.includes('Mouse or')))
      throw new Error('Co-op instructions did not switch to English');
    await page.locator('#coopSetupContinueBtn').click();
    await page.locator('#overlay').waitFor({state:'hidden'});
    for (const holiday of [true,false]) {
      await page.evaluate(h => window.__visualTest.coopFlight(h), holiday);
      const before = await page.evaluate(() => window.__visualTest.greenPosition());
      await page.keyboard.down('l');
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => window.__visualTest.greenPosition());
      await page.keyboard.up('l');
      if (after.x <= before.x + 10 || (holiday && Math.abs(after.y-before.y) > 1))
        throw new Error(`Co-op keyboard flight failed (${holiday ? 'holiday' : 'regular'}): ${JSON.stringify({before,after})}`);
    }
    await page.evaluate(() => window.__visualTest.normalShop());
    const rocket = page.locator('#shopItems .shopItem').filter({hasText:'Rocket Launcher'});
    await rocket.getByText('Unlocks at: 95px blast radius').waitFor();
    await rocket.locator('button').click();
    await rocket.getByText('Current: 95px blast radius').waitFor();
    await rocket.getByText('Next tier: 120px blast radius').waitFor();
    if (!(await page.evaluate(() => window.__visualTest.rocketStatus())).owned)
      throw new Error('Normal rocket launcher purchase failed');
    await context.close();
    console.log('Playwright 800x600: co-op onboarding and language switch passed');
  }
  if (errors.length) throw new Error(errors.join('\n'));
} finally { await browser.close(); try { fs.unlinkSync(visualFile); } catch {} }
