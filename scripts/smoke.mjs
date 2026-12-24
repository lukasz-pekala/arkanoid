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
  await send('Page.navigate', { url: pathToFileURL(distHtml).href });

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

  step('load menu');
  await waitFor(`!!document.getElementById('startBtn') && ${visible('overlay')}`, 'menu overlay visible');
  step('language switch and holiday menu');
  const polish = await evalJs(`(() => {
    const flag = document.getElementById('languageFlag');
    flag.click();
    if (flag.getAttribute('aria-expanded') !== 'true') return false;
    document.querySelector('#languageSelect [data-language="pl"]').click();
    return document.documentElement.lang === 'pl' &&
      document.getElementById('languageCode').textContent === 'PL' &&
      flag.getAttribute('aria-expanded') === 'false' &&
      document.querySelector('[data-campaign="christmas"] span').textContent.includes('Bożonarodzeniowa') &&
      document.getElementById('settingsLanguage').value === 'pl';
  })()`);
  if (!polish) throw new Error('Polish language selection failed');
  await evalJs(`document.querySelector('[data-campaign="christmas"]').click()`);
  await waitFor(visible('overlay'), 'holiday briefing');
  await evalJs(`document.getElementById('startBtn').click()`);
  await waitFor("document.getElementById('mechanicPreview').open", 'holiday mechanic preview');
  await evalJs("document.getElementById('mechanicPreviewContinue').click()");
  await waitFor(visible('specialMeterWrap'), 'holiday game started');
  await pressEscape();
  await waitFor(visible('pauseOverlay'), 'holiday pause');
  await waitFor("document.getElementById('pauseControls').textContent.includes('Paletka:') || document.getElementById('pauseControls').textContent.includes('CZERWONY:')", 'Polish pause controls');
  await evalJs("document.getElementById('quitToMenuBtn').click(); document.getElementById('confirmQuitBtn').click()");
  await waitFor(visible('overlay'), 'holiday return to menu');
  await evalJs(`document.querySelector('#languageSelect [data-language="en"]').click()`);
  step('soundscape preference persists');
  const soundscape = await evalJs(`(() => {
    const toggle = document.getElementById('soundscapeToggle');
    const original = toggle.checked;
    toggle.click();
    const saved = JSON.parse(localStorage.getItem('galaxyBreakersSettings'));
    const changed = saved.soundscapeEnabled === !original;
    toggle.click();
    return changed && JSON.parse(localStorage.getItem('galaxyBreakersSettings')).soundscapeEnabled === original;
  })()`);
  if (!soundscape) throw new Error('soundscape setting was not saved');
  const trackChoice = await evalJs(`(() => {
    const select = document.getElementById('soundtrackSelect');
    const count = select.options.length;
    select.value = 'vector';
    select.dispatchEvent(new Event('change'));
    const saved = JSON.parse(localStorage.getItem('galaxyBreakersSettings')).soundtrackChoice;
    select.value = 'auto';
    select.dispatchEvent(new Event('change'));
    return count === 5 && saved === 'vector';
  })()`);
  if (!trackChoice) throw new Error('soundtrack selection was not saved');
  step('start mission');
  const how = await evalJs(`(() => {
    document.querySelector('[data-campaign="classic"]').click();
    return document.getElementById('coopSetupPrompt').classList.contains('hidden') ? 'started' : 'coop-prompt';
  })()`);
  if (how === 'coop-prompt') {
    await evalJs(`document.getElementById('coopSetupContinueBtn').click()`);
  }
  await waitFor("document.getElementById('mechanicPreview').open", 'classic mechanic preview');
  await evalJs("document.getElementById('mechanicPreviewContinue').click()");
  await waitFor(hidden('overlay'), 'menu overlay hidden after start');
  await sleep(400);
  const burstGuide = await evalJs(`(() => {
    const panel = document.getElementById('specialMeterWrap');
    const guide = document.getElementById('specialMeterHelp').textContent;
    const effect = document.getElementById('specialMeterEffect').textContent;
    panel.click();
      return !panel.classList.contains('hidden') && guide.includes('charge') &&
        effect.includes('side wall') && effect.includes('+50 pts / +4 charge') &&
      document.getElementById('toastContainer').textContent.includes('Bank shots add 4');
  })()`);
  if (!burstGuide) throw new Error('burst panel did not explain charge and effect');
  step('launch ball');
  await evalJs("window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))");
  await sleep(400);
  step('screen-reader sector announcement');
  await waitFor(`(() => {
    const el = document.querySelector('div[role="status"][style*="clip"]');
    return !!el && el.textContent.includes('Sector 1');
  })()`, 'SR announcer received the sector announcement');
  step('pause (Esc)');
  await waitFor(hidden('pauseOverlay'), 'pause overlay not already visible before Esc');
  await pressEscape();
  await waitFor(visible('pauseOverlay'), 'pause overlay visible after Esc');
  await waitFor(hidden('specialMeterWrap'), 'burst panel hidden while paused');
  step('resume (countdown)');
  await evalJs(`document.getElementById('resumeBtn').click()`);
  await waitFor(hidden('pauseOverlay'), 'pause overlay hidden after resume');
  await waitFor(hidden('resumeCountdown'), 'resume countdown finished', 8000);
  await waitFor(visible('specialMeterWrap'), 'burst panel restored after resume');
  step('restart level (pause → restart → confirm)');
  await pressEscape();
  await waitFor(visible('pauseOverlay'), 'pause overlay visible for restart');
  await evalJs(`document.getElementById('restartLevelBtn').click()`);
  await waitFor(visible('pauseRestartConfirm'), 'restart confirm visible');
  await evalJs(`document.getElementById('confirmRestartBtn').click()`);
  await waitFor(hidden('pauseOverlay'), 'pause overlay hidden after restart');
  await waitFor(hidden('resumeCountdown'), 'post-restart resume countdown finished', 8000);
  step('pause again, quit to menu');
  await pressEscape();
  await waitFor(visible('pauseOverlay'), 'pause overlay visible again');
  await evalJs(`document.getElementById('quitToMenuBtn').click()`);
  await waitFor(visible('pauseQuitConfirm'), 'quit confirm visible');
  await evalJs(`document.getElementById('confirmQuitBtn').click()`);
  await waitFor(visible('overlay'), 'menu overlay visible after quit');
  step('daily streak recorded + new buttons present');
  await evalJs(`document.getElementById('dailyChallengeBtn').click()`);
  await waitFor(hidden('overlay'), 'daily run started');
  // A first-seen mechanic may open a modal before play begins. Dismiss it
  // explicitly before testing the game's pause shortcut.
  await evalJs(`(() => {
    const preview = document.getElementById('mechanicPreview');
    if (preview.open) document.getElementById('mechanicPreviewContinue').click();
  })()`);
  await sleep(300);
  const mut = await evalJs(`(() => ({
    badge: document.getElementById('modeDiffBadge').textContent,
    hearts: document.getElementById('heartsRow').textContent.length,
    note: document.getElementById('dailyMutatorNote').textContent,
  }))()`);
  const m = /Today's mutator: (.+?) — /.exec(mut.note);
  if (!m) throw new Error(`menu mutator note missing: ${JSON.stringify(mut)}`);
  if (!mut.badge.includes(m[1])) throw new Error(`HUD badge lacks mutator "${m[1]}": ${JSON.stringify(mut)}`);
  if (mut.hearts < 1 || mut.hearts > 4) throw new Error(`unexpected life count for mutator: ${JSON.stringify(mut)}`);
  await pressEscape();
  await waitFor(visible('pauseOverlay'), 'pause overlay visible in daily run');
  await evalJs(`document.getElementById('quitToMenuBtn').click()`);
  await waitFor(visible('pauseQuitConfirm'), 'quit confirm visible (daily)');
  await evalJs(`document.getElementById('confirmQuitBtn').click()`);
  await waitFor(visible('overlay'), 'menu overlay visible after daily quit');
  const streakInfo = await evalJs(`(() => {
    const raw = localStorage.getItem('galaxyBreakersDailyStreak');
    return {
      label: document.getElementById('dailyChallengeBtn').textContent,
      streak: raw ? JSON.parse(raw).streak : null,
      hasExportBtn: !!document.getElementById('exportSavesBtn'),
      hasImportBtn: !!document.getElementById('importSavesBtn'),
      hasShareTextBtn: !!document.getElementById('shareResultBtn'),
    };
  })()`);
  if (streakInfo.streak !== 1) throw new Error(`expected daily streak 1 after starting a daily run, got ${JSON.stringify(streakInfo)}`);
  if (!/Day 1|streak/.test(streakInfo.label)) throw new Error(`daily button label not updated: ${streakInfo.label}`);
  if (!streakInfo.hasExportBtn || !streakInfo.hasImportBtn) throw new Error('save export/import buttons missing from settings');
  if (!streakInfo.hasShareTextBtn) throw new Error('copy-result-text button missing from run summary');

  if (exceptions.length) throw new Error(`${exceptions.length} uncaught JS exception(s):\n${exceptions.join('\n')}`);
  if (consoleErrors.length) throw new Error(`${consoleErrors.length} console.error(s):\n${consoleErrors.join('\n')}`);
  console.log('smoke ok: menu → play → pause → resume → quit to menu, 0 JS exceptions');
}

try {
  await main();
} catch (e) {
  fail = e;
  console.error('smoke FAILED:', e.message);
} finally {
  try { child.kill(); } catch { /* already gone */ }
  setTimeout(() => { try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch { /* locked profile; OS tmp cleanup will get it */ } }, 300);
}
process.exit(fail ? 1 : 0);
