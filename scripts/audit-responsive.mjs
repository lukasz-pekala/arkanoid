import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = process.env.SMOKE_BROWSER || (process.platform === 'win32'
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'chromium');
execFileSync(process.execPath, [path.join(root, 'scripts/build.js')], { stdio: 'pipe' });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-responsive-'));
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', '--mute-audio',
  '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let url, launchError, ws;
child.on('error', e => { launchError = e; });
child.stderr.on('data', data => { url ||= String(data).match(/DevTools listening on (ws:\/\/\S+)/)?.[1]; });
const sizes = [
  [320, 568, true], [390, 844, true], [568, 320, true], [700, 350, true], [844, 390, true], [768, 1024, true],
  [800, 600, false], [1024, 768, false], [1280, 720, false], [1440, 900, false], [1920, 1080, false], [2560, 1440, false]
];
try {
  for (let i = 0; i < 100 && !url && !launchError; i++) await sleep(100);
  if (!url) throw launchError || new Error('Browser debugging endpoint unavailable');
  ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0, session;
  const pending = new Map(), errors = [];
  ws.onmessage = event => {
    const m = JSON.parse(event.data), task = pending.get(m.id);
    if (task) { pending.delete(m.id); m.error ? task.reject(new Error(m.error.message)) : task.resolve(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
  };
  const send = (method, params = {}, target = session) => new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params, ...(target ? { sessionId: target } : {}) }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }, null);
  session = (await send('Target.attachToTarget', { targetId, flatten: true }, null)).sessionId;
  await send('Page.enable'); await send('Runtime.enable');
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result.value;
  };
  const out = process.env.AUDIT_SCREENSHOTS;
  if (out) fs.mkdirSync(out, { recursive: true });
  const results = [];
  for (const [width, height, touch] of sizes) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 1 });
    await send('Page.navigate', { url: pathToFileURL(path.join(root, 'dist/index.html')).href + '?audit=' + width });
    let ready = false;
    for (let i = 0; i < 100 && !ready; i++) {
      await sleep(70);
      ready = await evaluate("document.readyState === 'complete' && !!document.getElementById('startBtn')");
    }
    if (!ready) throw new Error('Game failed to load at ' + width);
    const menu = await evaluate(`(() => {
      const overlay = document.getElementById('overlay'), hero = document.getElementById('menuHero');
      const start = document.getElementById('startBtn');
      const top = hero.getBoundingClientRect().top;
      start.scrollIntoView({ block: 'center' });
      const r = start.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      const reachable = r.top >= 0 && r.bottom <= innerHeight && (hit === start || start.contains(hit));
      overlay.scrollTop = 0;
      return { top: Math.round(top), reachable, scrollHeight: overlay.scrollHeight };
    })()`);
    if (out) {
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(out, 'menu-' + width + 'x' + height + '.png'), Buffer.from(shot.data, 'base64'));
    }
    const dialogs = await evaluate(`(() => {
      const failures = [];
      document.body.classList.add('textLarger');
      const check = id => {
        const r = document.getElementById(id).getBoundingClientRect();
        if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
          failures.push(id + ' outside viewport at large text');
      };
      document.getElementById('settingsBtn').click(); check('settingsPanel');
      document.getElementById('settingsCloseBtn').click();
      document.getElementById('helpBtn').click(); document.getElementById('howToPlayBtn').click();
      check('howToPlayPanel');
      document.getElementById('howToPlayCloseBtn').click(); document.getElementById('helpBackBtn').click();
      document.body.classList.remove('textLarger');
      return failures;
    })()`);
    await evaluate("document.getElementById('startBtn').click()");
    await sleep(200);
    const measure = await evaluate(`(() => {
      const ids = ['hud','game','specialMeterWrap','weaponStrip','touchHint','paddleSlider','fireRedBtn','weaponSwapBtn','onscreenPauseBtn'];
      const rect = id => {
        const e = document.getElementById(id);
        if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null;
        const r = e.getBoundingClientRect();
        return [r.x,r.y,r.width,r.height].map(Math.round);
      };
      return { viewport: [innerWidth,innerHeight], state: document.getElementById('specialMeterWrap').classList.contains('hidden') ? 'other' : 'playing', rects: Object.fromEntries(ids.map(id => [id,rect(id)])) };
    })()`);
    const problems = [...dialogs];
    if (menu.top < 0 || !menu.reachable) problems.push('menu content inaccessible');
    for (const [name, r] of Object.entries(measure.rects)) {
      if (r && (r[0] < -1 || r[1] < -1 || r[0] + r[2] > width + 1 || r[1] + r[3] > height + 1))
        problems.push(name + ' outside viewport');
    }
    const overlaps = (a, b) => a && b && a[0] < b[0] + b[2] && a[0] + a[2] > b[0] &&
      a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
    for (const [a, b] of [['hud','game'], ['hud','specialMeterWrap'], ['game','specialMeterWrap'],
      ['game','weaponStrip'], ['game','paddleSlider'], ['weaponStrip','paddleSlider'],
      ['weaponStrip','touchHint'], ['touchHint','paddleSlider'],
      ['specialMeterWrap','paddleSlider'], ['paddleSlider','fireRedBtn'], ['paddleSlider','weaponSwapBtn']]) {
      if (overlaps(measure.rects[a], measure.rects[b])) problems.push(a + ' overlaps ' + b);
    }
    if (!measure.rects.onscreenPauseBtn) problems.push('pause button missing');
    const game = measure.rects.game;
    if (game && Math.abs(game[2] / game[3] - 900 / 620) > 0.03) problems.push('playfield aspect ratio changed');
    results.push({ size: width + 'x' + height, touch, menu, ...measure, problems });
    if (out) {
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(out, width + 'x' + height + '.png'), Buffer.from(shot.data, 'base64'));
    }
    if (width === 320 && touch) {
      await evaluate("document.getElementById('onscreenPauseBtn').click()");
      const paused = await evaluate("!document.getElementById('pauseOverlay').classList.contains('hidden') && document.getElementById('specialMeterWrap').classList.contains('hidden')");
      if (!paused) results.at(-1).problems.push('touch pause did not hide the burst panel');
      await evaluate("document.getElementById('resumeBtn').click()");
      await sleep(2200);
      if (!await evaluate("!document.getElementById('specialMeterWrap').classList.contains('hidden')"))
        results.at(-1).problems.push('touch resume did not restore the burst panel');
    }
  }
  console.log(JSON.stringify({ results, errors }, null, 2));
  if (errors.length || results.some(r => r.state !== 'playing' || r.problems.length)) process.exitCode = 1;
} finally {
  ws?.close(); child.kill(); await sleep(400);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
