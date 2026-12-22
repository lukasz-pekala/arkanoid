// Render the live Web Audio voices into short, listenable stereo WAV previews.
// Requires Chrome or Chromium and Node 22+. Set SMOKE_BROWSER if necessary.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ORBITAL_TRACKS, orbitalScoreEvents } = require('../src/pure/soundtrack.js');
const source = fs.readFileSync(path.join(root, 'src/js/027-orbital-soundscape.js'), 'utf8');
const voices = source.slice(source.indexOf('  function midiFrequency'), source.indexOf('  function updateSoundscape'));
const browser = process.env.SMOKE_BROWSER ||
  (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'chromium');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-score-'));
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-sandbox',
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
  const out = path.join(root, 'docs', 'soundtrack');
  fs.mkdirSync(out, { recursive: true });
  for (const [index, track] of ORBITAL_TRACKS.entries()) {
    const eighth = 30 / track.bpm, events = [];
    for (let step = 0; step * eighth < 22; step++) {
      events.push(...orbitalScoreEvents(index, step, 'playing').map(e => ({ ...e, time: 0.05 + step * eighth })));
    }
    const expression = `(async () => {
      const rate = 24000, ctx = new OfflineAudioContext(2, rate * 24, rate);
      let noise;
      function getNoiseBuffer() {
        if (noise) return noise;
        noise = ctx.createBuffer(1, rate * 2, rate);
        const data = noise.getChannelData(0); let seed = 123456;
        for (let i = 0; i < data.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          data[i] = seed / 2147483648 - 1;
        }
        return noise;
      }
      const voice = new Function('audioCtx', 'getNoiseBuffer', ${JSON.stringify(voices)} + '; return scoreVoice;')(ctx, getNoiseBuffer);
      const mix = ctx.createGain(), compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20; compressor.knee.value = 14; compressor.ratio.value = 6;
      compressor.attack.value = 0.003; compressor.release.value = 0.18;
      mix.gain.setValueAtTime(0.455, 0);
      mix.gain.setValueAtTime(0.455, 22);
      mix.gain.linearRampToValueAtTime(0, 24);
      mix.connect(compressor); compressor.connect(ctx.destination);
      const air = ctx.createBufferSource(), low = ctx.createBiquadFilter(), airGain = ctx.createGain();
      air.buffer = getNoiseBuffer(); air.loop = true; low.type = 'lowpass'; low.frequency.value = 160;
      airGain.gain.value = 0.035; air.connect(low); low.connect(airGain); airGain.connect(mix); air.start();
      for (const event of ${JSON.stringify(events)}) voice(event, event.time, ${eighth}, mix);
      const rendered = await ctx.startRendering();
      const bytes = new Uint8Array(44 + rendered.length * 4), view = new DataView(bytes.buffer);
      const str = (offset, text) => { for (let i = 0; i < text.length; i++) bytes[offset + i] = text.charCodeAt(i); };
      str(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
      view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
      view.setUint32(24, rate, true); view.setUint32(28, rate * 4, true);
      view.setUint16(32, 4, true); view.setUint16(34, 16, true); str(36, 'data');
      view.setUint32(40, rendered.length * 4, true);
      const left = rendered.getChannelData(0), right = rendered.getChannelData(1);
      for (let i = 0; i < rendered.length; i++) {
        for (let c = 0; c < 2; c++) {
          const sample = Math.max(-1, Math.min(1, c ? right[i] : left[i]));
          view.setInt16(44 + i * 4 + c * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
        }
      }
      let binary = '';
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return btoa(binary);
    })()`;
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    const filename = 'orbital-salvage-' + track.title.toLowerCase().replace(/\s+/g, '-') + '.wav';
    fs.writeFileSync(path.join(out, filename), Buffer.from(result.result.value, 'base64'));
    console.log('Rendered ' + track.title);
  }
} finally {
  ws?.close(); child.kill();
  await sleep(400);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Browser may still hold files. */ }
}
