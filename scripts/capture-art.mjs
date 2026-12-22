// Capture the menu and live playfield using Chrome DevTools Protocol.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = process.env.SMOKE_BROWSER ||
  (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'chromium');
const out = path.join(root, 'docs', 'art-direction');
execFileSync(process.execPath, [path.join(root, 'scripts', 'build.js')], { stdio: 'inherit' });
fs.mkdirSync(out, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-art-'));
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', '--mute-audio',
  '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws, url, launchError;
child.on('error', error => { launchError = error; });
child.stderr.on('data', data => { url ||= String(data).match(/DevTools listening on (ws:\/\/\S+)/)?.[1]; });
try {
  for (let i = 0; i < 100 && !url && !launchError; i++) await sleep(100);
  if (!url) throw launchError || new Error('Chrome did not start its debugging endpoint');
  ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0, session;
  const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data), task = pending.get(message.id);
    if (!task) return;
    pending.delete(message.id);
    if (message.error) task.reject(new Error(message.error.message)); else task.resolve(message.result);
  };
  const send = (method, params = {}, target = session) => new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, { resolve, reject });
    ws.send(JSON.stringify({ id: requestId, method, params, ...(target ? { sessionId: target } : {}) }));
  });
  const target = await send('Target.createTarget', { url: 'about:blank' });
  session = (await send('Target.attachToTarget', { targetId: target.targetId, flatten: true })).sessionId;
  await send('Page.enable');
  await send('Runtime.enable');
  const touch = process.argv.includes('--touch');
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await send('Emulation.setDeviceMetricsOverride', {
    width: touch ? 390 : 1440, height: touch ? 844 : 900, deviceScaleFactor: 1, mobile: touch
  });
  await send('Page.navigate', { url: pathToFileURL(path.join(root, 'dist', 'index.html')).href });
  const evaluate = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) {
    await sleep(100);
    ready = await evaluate("document.readyState === 'complete' && !!document.getElementById('startBtn')");
  }
  if (!ready) throw new Error('Game did not load');
  await sleep(250);
  const capture = async name => {
    const image = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(image.data, 'base64'));
  };
  if (!touch && !process.argv.includes('--gameplay-only')) await capture('menu');
  const holiday = process.argv.includes('--holiday');
  if (holiday) await evaluate("document.getElementById('holidayBtn').click()");
  await evaluate("document.getElementById('startBtn').click()");
  await sleep(2300);
  await evaluate("window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))");
  await sleep(1450);
  await capture(holiday ? 'holiday-gameplay' : touch ? 'gameplay-touch' : 'gameplay');
  console.log('Captured ' + (process.argv.includes('--gameplay-only') ? 'gameplay' : 'menu and gameplay') + ' in docs/art-direction/');
} finally {
  ws?.close();
  child.kill();
  await sleep(400);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold files. */ }
}
