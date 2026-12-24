import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
try { ({chromium} = require('playwright')); }
catch { ({chromium} = require(path.resolve(root, '../../node_modules/playwright'))); }
execFileSync(process.execPath, [path.join(root,'scripts/build.js')], {stdio:'inherit'});
const html = fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const end = html.lastIndexOf('})();');
const probe = path.join(root,'dist/grinch-recording.html');
fs.writeFileSync(probe, html.slice(0,end).replaceAll('requestAnimationFrame(loop);','') + `
  window.__recordGrinch = {
    start() {
      startGame(4,false,true);
      seenMechanics = new Set(Object.keys(mechanicGuide));
      bricks.forEach(b => b.spawnProgress = 1);
      sectorCard = null;
      document.querySelectorAll('.toast').forEach(e => e.remove());
      mouseX = W / 2;
      paddles.red.x = W/2 - paddles.red.width/2;
      launchBall();
      window.stepRecording = assist;
      function assist() {
        if (ball.launched) mouseX = levelTime > 3.55 && levelTime < 6 ? W*.37 : clamp(ball.x, 0, W);
        if (!ball.launched && state === 'playing') launchBall();
        update(1/60); draw();
      }
    },
    frame() { return canvas.toDataURL('image/jpeg', .91).split(',')[1]; },
    status() { return {state, time:levelTime,y:grinchDarts[0]?.y,darts:grinchDarts.length, freeze:paddles.red.status.freeze}; }
  };
` + html.slice(end));
const frames = fs.mkdtempSync(path.join(os.tmpdir(),'grinch-frames-'));
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await chromium.launch({executablePath:fs.existsSync(edge)?edge:undefined,headless:true});
try {
  const page = await browser.newPage({viewport:{width:1100,height:850},deviceScaleFactor:2});
  const errors=[]; page.on('pageerror', e=>errors.push(String(e)));
  await page.goto(pathToFileURL(probe).href);
  await page.waitForFunction(()=>!!window.__recordGrinch);
  await page.evaluate(()=>window.__recordGrinch.start());
  let captured=false, n=0, frozen=0, flying=0;
  const fps=60, duration=8;
  while (n < duration*fps) {
    const result=await page.evaluate(()=>(window.stepRecording(),{frame:window.__recordGrinch.frame(),status:window.__recordGrinch.status()}));
    fs.writeFileSync(path.join(frames, String(n++).padStart(5,'0')+'.jpg'),Buffer.from(result.frame,'base64'));
    if(result.status.freeze>0 && ++frozen===5) {
      const png=await page.evaluate(()=>document.querySelector('#game').toDataURL().split(',')[1]);
      fs.writeFileSync(path.join(root,'docs/dynamic-throw.png'),Buffer.from(png,'base64'));
      console.log('Freeze frame', n/fps);
    }
    if(result.status.time>=3.55 && result.status.time<3.65) fs.writeFileSync(path.join(root,'docs/dynamic-windup.jpg'),Buffer.from(result.frame,'base64'));
    if(result.status.darts>0) flying++;
    if(!captured && result.status.y>465) {
      captured=true;
      fs.writeFileSync(path.join(root,'docs/dynamic-flight.jpg'),Buffer.from(result.frame,'base64'));
      console.log('Flight frame',n);
    }

  }
  if(errors.length) throw Error(errors.join('\n'));
  console.log({frames:n,frozen,flying});
  const out=path.join(root,'docs/dynamic-throw.mp4');
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(n/duration),'-i',path.join(frames,'%05d.jpg'),'-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:'inherit'});
  console.log(out);
} finally { await browser.close(); fs.rmSync(frames,{recursive:true,force:true}); }




