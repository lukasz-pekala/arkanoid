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
    'window.__auditShake = () => triggerShake(16, 0.5);\n' + html.slice(end));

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

  const dir = path.join(ROOT, 'dist', 'pause-audit');
  fs.mkdirSync(dir, { recursive: true });
  const capture = async name => {
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(shot.data, 'base64'));
  };
  const rect = () => evalJs(`(() => {
    const r=document.getElementById('game').getBoundingClientRect();
    return [r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10);
  })()`);
  for (const [width,height] of [[1047,768],[390,844]]) {
    await send('Emulation.setDeviceMetricsOverride', { width,height,deviceScaleFactor:1,mobile:width<500 });
    await send('Emulation.setTouchEmulationEnabled', { enabled: width<500 });
    await send('Page.navigate', { url: pathToFileURL(auditHtml).href });
    await waitFor(visible('overlay'), 'menu');
    await evalJs(`document.querySelector('[data-language="pl"]').click()`);
    await evalJs('document.activeElement?.blur()');
    await sleep(350); await capture(width+'-menu');
    await evalJs(`document.querySelector('[data-mode="single"]').click(); document.getElementById('startBtn').click()`);
    await waitFor(hidden('overlay'), 'game');
    await sleep(500);
    const before = await rect();
    await capture(width+'-game');
    await evalJs('window.__auditShake()');
    await sleep(100); await capture(width+'-shake');
    if (JSON.stringify(await rect()) !== JSON.stringify(before)) throw new Error('Shake moved canvas');
    await pressEscape(); await waitFor(visible('pauseOverlay'), 'pause');
    const paused = await rect();
    if (width === 1047) {
      const first = await evalJs("document.querySelectorAll('#pauseControls kbd').length");
      if (first < 3) throw new Error('Pause key labels missing');
      await evalJs(`(() => { const s=document.getElementById('settingsLanguage'); s.value='en'; s.dispatchEvent(new Event('change')); })()`);
      if (!await evalJs("document.getElementById('pauseControls').textContent.includes('Paddle:')"))
        throw new Error('Pause instructions did not switch to English');
      await evalJs(`(() => { const s=document.getElementById('settingsLanguage'); s.value='pl'; s.dispatchEvent(new Event('change')); })()`);
      if (!await evalJs("document.getElementById('pauseControls').textContent.includes('Paletka:')"))
        throw new Error('Pause instructions did not switch to Polish');
    }
    await capture(width+'-pause');
    await evalJs("document.getElementById('resumeBtn').click()");
    await waitFor(visible('resumeCountdown'), 'countdown');
    const countdown = await rect();
    await capture(width+'-countdown');
    await sleep(2100);
    const resumed = await rect();
    console.log(JSON.stringify({width,before,paused,countdown,resumed}));
    if ([paused,countdown,resumed].some(r=>JSON.stringify(r)!==JSON.stringify(before))) {
      throw new Error('Playfield moved during pause or countdown');
    }
    await evalJs("document.getElementById('onscreenPauseBtn').click()");
    await waitFor(visible('pauseOverlay'), 'pause again');
    await evalJs("document.getElementById('quitToMenuBtn').click(); document.getElementById('confirmQuitBtn').click()");
  }
  if (exceptions.length) throw new Error(exceptions.join('\n'));
}
try { await main(); } catch (e) { fail=e; console.error(e); }
finally {
  try { child.kill(); } catch {}
  try { fs.unlinkSync(path.join(ROOT, 'dist', 'visual-audit.html')); } catch {}
}
process.exitCode = fail ? 1 : 0;
