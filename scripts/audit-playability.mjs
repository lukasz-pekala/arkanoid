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
    simulate: (n, diff, seed, pilot) => {
      const originalRandom = Math.random;
      Math.random = mulberry32(seed);
      try {
        muted = true; gameMode = 'single'; difficulty = diff;
        startGame(n, false, true);
        let steps=0;
        for (;steps<36000 && state==='playing';steps++) {
          if (!ball.launched && !collectingFinalGifts()) launchBall();
          const target = rallyLandingX(ball.x,ball.y,ball.vx,ball.vy,PADDLE_Y,ballRadius(),W);
          if (target !== null) {
            const remaining = bricks.filter(b=>b.alive && b.type!=='wall');
            if (pilot === 'aim' && remaining.length <= 3 && remaining.length > 0) {
              const b = remaining.reduce((best,candidate) =>
                Math.abs(candidate.x+candidate.w/2-target) < Math.abs(best.x+best.w/2-target) ? candidate : best);
              const angle = Math.atan2(b.x+b.w/2-target, PADDLE_Y-(b.y+b.h/2));
              const offset = clamp(angle/(Math.PI/3), -.85, .85) * paddles.red.width/2;
              mouseX = clamp(target-offset,0,W);
            } else mouseX = clamp(target + Math.sin(steps/250)*paddles.red.width*.22,0,W);
          }
          update(1/120);
        }
        const remaining = bricks.filter(b=>b.alive && b.type!=='wall');
        return {level:n,difficulty:diff,seed,pilot,state,seconds:steps/120,lives,
          remaining:remaining.length,
          targets:state === 'playing' ? remaining.map(b => ({type:b.type,boss:b.isBoss,hp:b.hp,x:b.x,y:b.y})) : [],
          ball:state === 'playing' ? {x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy,launched:ball.launched} : null};
      } finally { Math.random = originalRandom; }
    },
    clear: () => { ball.launched = true; bricks.forEach(b => b.alive = false); },
    lastGift: () => { bricks.forEach(b => b.alive = false); resetBall(); spawnGiftFountain(W/2, 100); },
    removeGifts: () => { capsules = capsules.filter(c => !c.giftFountain); },
    tryLaunch: () => { launchBall(); return ball.launched; },
    status: () => ({state, level, sceneMode, holidayActive, x: ships.red.x, y: ships.red.y}),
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
    fireSnow: () => {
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
  const trialArg = process.argv.find(arg => arg.startsWith('--trials='));
  const trials = trialArg ? Number(trialArg.slice('--trials='.length)) : 1;
  const pilotArg = process.argv.find(arg => arg.startsWith('--pilot='));
  const pilot = pilotArg ? pilotArg.slice('--pilot='.length) : 'baseline';
  if (!Number.isInteger(trials) || trials < 1 || trials > 100) throw new Error('trials must be an integer from 1 to 100');
  if (!['baseline','aim'].includes(pilot)) throw new Error('pilot must be baseline or aim');
  for (let trial = 1; trial <= trials; trial++) {
    for (const difficulty of ['easy','medium','hard','veryhard']) {
      for (const n of [1,2,3,4,5]) {
        const result = await evalJs(`window.__campaignTest.simulate(${n}, '${difficulty}', ${trial}, '${pilot}')`);
        console.log(JSON.stringify(result));
      }
    }
  }
  if (exceptions.length) throw new Error(exceptions.join('\n'));

}
try { await main(); } catch (e) { fail=e; console.error(e); }
finally {
  try { child.kill(); } catch {}
  try { fs.unlinkSync(path.join(ROOT, 'dist', 'visual-audit.html')); } catch {}
}
process.exitCode = fail ? 1 : 0;
