#!/usr/bin/env node
// Headless-browser smoke test: loads the built game and plays the core loop
// menu → start mission → pause → resume → pause → quit to menu, asserting the
// overlay state machine after each step and failing on any JS exception.
//
// No dependencies: it talks to Edge/Chrome/Chromium over the DevTools Protocol
// with Node's built-in WebSocket. A browser must be installed locally
// (SMOKE_BROWSER can point at one); with none found the test skips locally but
// fails in CI, so a browser-less runner can't silently green-light a build.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv.includes('--no-build')) {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build.js')], { stdio: 'inherit' });
}
const distHtml = path.join(ROOT, 'dist', 'index.html');
if (!fs.existsSync(distHtml)) { console.error('smoke: dist/index.html missing — run npm run build'); process.exit(1); }

function findBrowser() {
  const candidates = [];
  if (process.env.SMOKE_BROWSER) candidates.push(process.env.SMOKE_BROWSER);
  if (process.platform === 'win32') {
    candidates.push(
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    );
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', '/usr/bin/google-chrome-stable');
    for (const name of ['google-chrome', 'chromium', 'chromium-browser', 'msedge', 'chrome']) {
      for (const dir of (process.env.PATH || '').split(path.delimiter)) candidates.push(path.join(dir, name));
    }
  }
  return candidates.find(p => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || null;
}

const browserExe = findBrowser();
if (!browserExe) {
  const msg = 'smoke: no Edge/Chrome/Chromium found (set SMOKE_BROWSER to override)';
  if (process.env.CI) { console.error(msg); process.exit(1); }
  console.warn(`${msg} — skipping`);
  process.exit(0);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-smoke-'));
const child = spawn(browserExe, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--mute-audio', '--window-size=1100,800', '--remote-debugging-port=0',
  `--user-data-dir=${profileDir}`, 'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });

let wsUrl = null;
child.stderr.on('data', d => {
  const m = /DevTools listening on (ws:\/\/\S+)/.exec(String(d));
  if (m) wsUrl = m[1];
});

const exceptions = [];
const consoleErrors = [];
let fail = null;
const step = name => console.log(`smoke: ${name} …`);

async function main() {
  for (let i = 0; i < 100 && !wsUrl; i++) await sleep(100);
  if (!wsUrl) throw new Error('browser did not report a DevTools websocket URL');

  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let nextId = 1;
  const pending = new Map();
  let sessionId = null;
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message)); else res(msg.result);
      return;
    }
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') {
      exceptions.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || 'unknown exception');
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map(a => a.value ?? a.description ?? '').join(' '));
    }
  };
  const send = (method, params = {}, useSession = true) => new Promise((res, rej) => {
    const id = nextId++;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params, ...(useSession && sessionId ? { sessionId } : {}) }));
  });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }, false);
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }, false));
  await send('Page.enable');
  await send('Runtime.enable');
  const auditHtml = path.join(ROOT, 'dist', 'visual-audit.html');
  const html = fs.readFileSync(distHtml, 'utf8');
  const end = html.lastIndexOf('})();');
  if (end < 0) throw new Error('Game closure not found');
  fs.writeFileSync(auditHtml, html.slice(0,end) +
    `let auditTarget = null; window.__campaignTest = {
    clear: () => { ball.launched = true; bricks.forEach(b => b.alive = false); },
    lastGift: () => { bricks.forEach(b => b.alive = false); resetBall(); spawnGiftFountain(W/2, 100); },
    removeGifts: () => { capsules = capsules.filter(c => !c.giftFountain); },
    tryLaunch: () => { launchBall(); return ball.launched; },
    status: () => ({state, level, sceneMode, holidayActive, cores, x: ships.red.x, y: ships.red.y}),
    lose: () => { lives = 1; score = 99999; ball.launched = true; ball.y = H + 100; extraBalls = []; },
    finish: () => { spaceshipTimer = 0.01; },
    catchProbe: offset => {
      const s=ships.red, before=holidayGiftsCaught;
      asteroids=[{x:s.x+offset,y:s.y,r:5,vy:0}]; spaceshipSpawnTimer=10;
      updateHolidayFlight(0);
      return holidayGiftsCaught-before;
    },
    resetGifts: () => { holidayGiftsCaught=0; asteroids=[]; },
    fund: () => { cores = 34; renderShop(); },
    rocketStatus: () => ({ owned: weaponsOwned.rocket, ammo: weaponAmmo.rocket, cores }),
    prepareTarget: () => {
      const p = paddles.red;
      auditTarget = { ...bricks.find(b => b.type === 'normal'), x:p.x+p.width/2-20,
        y:PADDLE_Y-95, w:40, h:20, hp:3, maxHp:3, type:'normal',
        alive:true, frozen:false, isBoss:false, spawnProgress:1 };
      bricks.push(auditTarget);
    },
    targetAlive: () => auditTarget && auditTarget.alive,
    fireSnow: (tier=1) => {
      projectiles = []; weaponTiers.rocket = tier;
      paddles.red.equippedWeapon = 'rocket'; paddles.red.fireCooldown = 0;
      weaponAmmo.rocket = 2; // Keep one volley to exercise the reload animation.
      fireAction('red');
      return { shots: projectiles.filter(p => p.snowball).map(p=>p.vx), ammo: weaponAmmo.rocket };
    },
    moveUp: () => { keys['arrowup'] = true; mouseX = W * .8; },
    reset: () => { gameMode = 'single'; difficulty = 'medium'; holidayActive = false; },
    layout: (n, diff, mode, holiday) => {
      difficulty = diff; gameMode = mode; holidayActive = holiday;
      buildLevel(n);
      return bricks.map(b => [b.x,b.y,b.type,b.hp,b.frozen,b.isBoss]);
    },
    previewMismatch: (n,diff,mode) => {
      difficulty = diff; gameMode = mode; holidayActive = false;
      const preview = previewLevelLayout(n);
      buildLevel(n);
      const actual = Array(preview.rows * preview.cols).fill(null);
      for (const b of bricks) {
        const col = Math.round((b.x - BRICK_LEFT) / (BRICK_W + BRICK_GAP));
        const row = Math.round((b.y - BRICK_TOP) / (BRICK_H + BRICK_GAP));
        actual[row * preview.cols + col] = {type:b.isBoss ? 'boss' : b.type, frozen:b.frozen};
      }
      return actual.flatMap((cell, i) => JSON.stringify(cell) === JSON.stringify(preview.cells[i])
        ? [] : [{i,actual:cell,preview:preview.cells[i]}]);
    }
  };\n` + html.slice(end));

  await send('Page.navigate', { url: pathToFileURL(auditHtml).href });

  async function evalJs(expression) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('page JS threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }
  async function waitFor(expression, label, timeoutMs = 8000) {
    const t0 = Date.now();
    for (;;) {
      if (await evalJs(expression)) return;
      if (Date.now() - t0 > timeoutMs) throw new Error(`timeout waiting for: ${label}`);
      await sleep(120);
    }
  }
  const visible = id => `!document.getElementById('${id}').classList.contains('hidden')`;
  const hidden = id => `document.getElementById('${id}').classList.contains('hidden')`;
  async function pressEscape() {
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    }
  }


  await waitFor(visible('overlay'), 'menu');
  const layoutAudit = await evalJs(`(() => {
    const issues = [];
    for (const diff of ['easy','medium','hard','veryhard']) {
      for (const mode of ['single','coop']) {
        for (const holiday of [false,true]) {
          for (let n=1;n<=(holiday ? 5 : 20);n++) {
            const a = window.__campaignTest.layout(n,diff,mode,holiday);
            const b = window.__campaignTest.layout(n,diff,mode,holiday);
            if (JSON.stringify(a)!==JSON.stringify(b)) issues.push('nondeterministic '+[n,diff,mode,holiday]);
            if (!a.some(row=>row[2]!=='wall')) issues.push('no target '+[n,diff,mode,holiday]);
            const bosses = a.filter(row=>row[5]);
            const needsBoss = holiday ? n===4 : n%5===0;
            if (bosses.length !== Number(needsBoss)) issues.push('boss count '+[n,diff,mode,holiday]);
            if (bosses.some(row=>row[4])) issues.push('frozen boss '+[n,diff,mode,holiday]);
            if (!holiday) {
              const differences = window.__campaignTest.previewMismatch(n,diff,mode);
              if (differences.length) issues.push('preview mismatch '+[n,diff,mode]+': '+JSON.stringify(differences));
            }
          }
        }
      }
    }
    window.__campaignTest.reset();
    return issues;
  })()`);
  if (layoutAudit.length) throw new Error(layoutAudit.join(', '));
  console.log('Seed audit passed for 200 mode/difficulty/level combinations; 160 normal previews match');
  const dismissPreview = async () => {
    await evalJs("if (document.getElementById('mechanicPreview').open) document.getElementById('mechanicPreviewContinue').click()");
  };
  await evalJs(`document.querySelector('[data-language="pl"]').click(); document.querySelector('.campaignBtn[data-campaign="christmas"]').click();`);
  await sleep(200);
  await evalJs("document.getElementById('startBtn').click()");
  await waitFor(hidden('overlay'), 'holiday start');
  await dismissPreview();
  await evalJs("window.__campaignTest.lose()");
  await waitFor(visible('overlay'), 'holiday game over');
  if (await evalJs("!document.getElementById('scoreEntry').classList.contains('hidden')"))
    throw new Error('Holiday score offered to regular leaderboard');
  await evalJs("document.getElementById('startBtn').click()");
  await waitFor(hidden('overlay'), 'holiday retry');
  await dismissPreview();
  if (!await evalJs('window.__campaignTest.status().holidayActive'))
    throw new Error('Retry switched out of holiday mode');
  for (let n=1;n<=5;n++) {
    await waitFor(hidden('overlay'), 'level started');
    const before = await evalJs('window.__campaignTest.status()');
    if (before.level !== n || before.state !== 'playing') throw new Error('Wrong level: '+JSON.stringify(before));
    if (n === 2) {
      await evalJs('window.__campaignTest.prepareTarget()');
      for (const [tier,count] of [[2,5],[3,7]]) {
        const volley = await evalJs('window.__campaignTest.fireSnow('+tier+')');
        if (volley.shots.length !== count || volley.shots.filter(v=>v===0).length !== 1 || volley.ammo !== 1)
          throw new Error('Snowball tier '+tier+' failed: '+JSON.stringify(volley));
      }
      const volley = await evalJs('window.__campaignTest.fireSnow()');
      if (JSON.stringify(volley.shots) !== JSON.stringify([-105,0,105]) || volley.ammo !== 1)
        throw new Error('Snowball volley failed: ' + JSON.stringify(volley));
      await sleep(80);
      const snowShot = await send('Page.captureScreenshot', { format:'png' });
      fs.writeFileSync(path.join(ROOT, 'dist', 'snow-volley-audit.png'), Buffer.from(snowShot.data,'base64'));
      await waitFor('!window.__campaignTest.targetAlive()', 'snowball impact');
      const impact = await send('Page.captureScreenshot', { format:'png' });
      fs.writeFileSync(path.join(ROOT, 'dist', 'snow-impact-audit.png'), Buffer.from(impact.data,'base64'));
    }
    if (n === 4) {
      await sleep(1800);
      const screenshot = await send('Page.captureScreenshot', { format:'png' });
      fs.writeFileSync(path.join(ROOT, 'dist', 'holiday-boss-audit.png'), Buffer.from(screenshot.data, 'base64'));
    }
    if (n === 1) {
      await evalJs('window.__campaignTest.lastGift()');
      await sleep(250);
      if (await evalJs('window.__campaignTest.status().state') !== 'playing')
        throw new Error('Final gift rewards were cut short');
      if (await evalJs('window.__campaignTest.tryLaunch()'))
        throw new Error('Ball launched while collecting final gifts');
      await evalJs('window.__campaignTest.removeGifts()');
    } else await evalJs('window.__campaignTest.clear()');
    await waitFor(visible('overlay'), 'level clear');
    await evalJs("document.getElementById('startBtn').click()");
    await dismissPreview();
    if (n<5) {
      await waitFor(visible('shopOverlay'), 'workshop');
      const info = await evalJs("document.getElementById('shopIntro').textContent");
      if (!info.includes('opcjonalne')) throw new Error('Missing workshop guidance: '+info);
      if (n === 1) {
        const firstReward = await evalJs('window.__campaignTest.status().cores');
        if (firstReward !== 20) throw new Error('First gate reward missing: ' + firstReward);
        const shopCopy = await evalJs("({currency:document.getElementById('shopCurrencyLabel').textContent, recommended:!!document.querySelector('.holidayRecommended'), notes:document.querySelectorAll('.holidayShopNote').length})");
        if (!shopCopy.currency.includes('pierniki') || !shopCopy.recommended || !shopCopy.notes)
          throw new Error('Holiday shop guidance missing: ' + JSON.stringify(shopCopy));
        await evalJs("window.__campaignTest.fund()");
        await evalJs(`[...document.querySelectorAll('#shopItems .shopItem')].find(card => card.querySelector('h3')?.textContent === 'Wyrzutnia śnieżek').querySelector('button').click()`);
        const purchase = await evalJs("window.__campaignTest.rocketStatus()");
        if (!purchase.owned || purchase.ammo !== 1 || purchase.cores !== 4)
          throw new Error('Unlock did not include ammunition: ' + JSON.stringify(purchase));
        await waitFor("document.getElementById('toastContainer').textContent.includes('Odblokowano: Wyrzutnia śnieżek')", 'Polish unlock message');
        for (const [width, height] of [[390,844],[844,390]]) {
          await send('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:1,mobile:false});
          const layout = await evalJs(`(() => {
            const rect = id => {const r=document.getElementById(id).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height};};
            return {scroll:rect('shopScroll'), button:rect('shopContinueBtn'), panel:rect('shopPanel')};
          })()`);
          if (layout.scroll.bottom > layout.button.top + 1 || layout.button.bottom > height || layout.scroll.height < 50)
            throw new Error('Workshop layout overlaps or is clipped: '+JSON.stringify(layout));
          const view = await send('Page.captureScreenshot', {format:'png'});
          fs.writeFileSync(path.join(ROOT,'dist','shop-'+width+'.png'),Buffer.from(view.data,'base64'));
        }
        await send('Emulation.clearDeviceMetricsOverride');
        const screenshot = await send('Page.captureScreenshot', { format:'png' });
        fs.writeFileSync(path.join(ROOT, 'dist', 'holiday-shop-audit.png'), Buffer.from(screenshot.data, 'base64'));
        await evalJs("document.querySelector('[data-language=\"en\"]').click()");
        const english = await evalJs("document.getElementById('shopIntro').textContent");
        if (!english.includes('Purchases are optional')) throw new Error('Workshop language did not change: '+english);
        await evalJs("document.querySelector('[data-language=\"pl\"]').click()");
      }
      await evalJs("document.getElementById('shopContinueBtn').click()");
      await dismissPreview();
    }
  }
  await waitFor("window.__campaignTest.status().state === 'spaceship'", 'gift catch');
  await dismissPreview();
  const probes = await evalJs('[window.__campaignTest.catchProbe(-39),window.__campaignTest.catchProbe(20),window.__campaignTest.catchProbe(50)]');
  if (JSON.stringify(probes) !== JSON.stringify([1,1,0])) throw new Error('Sleigh collection bounds incorrect: '+JSON.stringify(probes));
  await evalJs('window.__campaignTest.resetGifts()');
  const first = await evalJs('window.__campaignTest.status()');
  await evalJs('window.__campaignTest.moveUp()');
  await sleep(250);
  const after = await evalJs('window.__campaignTest.status()');
  if (after.y !== first.y) throw new Error('Sleigh moved vertically');
  if (after.x <= first.x) throw new Error('Vertical key blocked horizontal mouse steering');
  await evalJs('window.__campaignTest.finish()');
  await waitFor(visible('overlay'), 'holiday ending');
  await waitFor("document.getElementById('overlayMessage').textContent.includes('Zebrane prezenty: 0')", 'Polish gift result');
  await evalJs("document.querySelector('[data-language=\"en\"]').click()");
  await waitFor("document.getElementById('overlayMessage').textContent.includes('Gifts caught: 0')", 'English gift result');
  if (exceptions.length) throw new Error(exceptions.join('\n'));
  console.log('Holiday campaign: five level transitions, four workshops and gift-catch ending passed');

}
try { await main(); } catch (e) { fail=e; console.error(e); }
finally {
  try { child.kill(); } catch {}
  try { fs.unlinkSync(path.join(ROOT, 'dist', 'visual-audit.html')); } catch {}
}
process.exitCode = fail ? 1 : 0;
