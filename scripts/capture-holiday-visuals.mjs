import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
execFileSync(process.execPath,[path.join(root,'scripts/build.js')],{stdio:'inherit'});
const out=path.join(root,'docs/holiday-visuals');
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const end=html.lastIndexOf('})();');
if(end<0) throw Error('Game closure missing');
const probe=path.join(root,'dist/holiday-preview.html');
fs.writeFileSync(probe,html.slice(0,end)+`
  window.__holidayPreview={
    level:(n,mode)=>{
      startGame(n,false,true); seenMechanics=new Set(Object.keys(mechanicGuide));
      level=n; buildLevel(n); state='playing'; sceneMode='breakout';
      bricks.forEach(b=>b.spawnProgress=1); sectorCard=null; combo=mode==='action'?8:0; comboTimer=combo?1:0;
      ball.launched=true; ball.x=W*.55; ball.y=H*.58; ball.vx=240; ball.vy=-310;
      if(mode==='action'){
        const ice=bricks.find(b=>b.frozen);
        if(ice){ice.hp=Math.max(1,ice.maxHp-1);ice.holidayCrackAt=performance.now();}
        for(let i=0;i<4;i++) holidayGiftSparkles(W*.35,H*.65);
        for(const p of particles){p.x+=p.vx*.22;p.y+=p.vy*.22;p.life*=.8;}
        ballStatus.phase=5;
      }
      updateHud(); draw();
    },
    boss:()=>{startGame(4,false,true);seenMechanics=new Set(Object.keys(mechanicGuide));bricks.forEach(b=>b.spawnProgress=1);sectorCard.life=2;draw();},
    finish:()=>{
      startGame(5,false,true); seenMechanics=new Set(Object.keys(mechanicGuide)); startSpaceshipStage();
      runStats.peakCombo=8; holidayGiftsCaught=18; state='gameover'; document.querySelectorAll('.toast').forEach(e=>e.remove());
      showOverlay('Christmas saved!','Gifts caught: 18. Final score: 2400.','Main Menu',()=>returnToMenu(),false);
      overlay.classList.add('holidayFinish');renderHolidayRunSummary();showHolidayFinishCard();celebrateHolidayFinish();
    }
  };
`+html.slice(end));
const executablePath=process.env.BROWSER_PATH ||
  (fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ?
    'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const browser=await chromium.launch({executablePath,headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(pathToFileURL(probe).href);
 await page.waitForFunction(()=>!!window.__holidayPreview,{},{timeout:10000}).catch(()=>{throw Error(errors.join('\n') || 'Preview unavailable');});
 for(let n=1;n<=5;n++){
   await page.evaluate(n=>window.__holidayPreview.level(n,'idle'),n);
   await page.screenshot({path:path.join(out,'level-'+n+'.png')});
 }
 await page.evaluate(()=>window.__holidayPreview.level(3,'action'));
 await page.screenshot({path:path.join(out,'ice-combo-gifts.png')});
 await page.evaluate(()=>window.__holidayPreview.boss());
 await page.screenshot({path:path.join(out,'boss-arrival.png')});
 await page.evaluate(()=>window.__holidayPreview.finish());
 await page.waitForTimeout(1100);
 await page.screenshot({path:path.join(out,'fireworks.png')});
 await page.setViewportSize({width:712,height:393});
 await page.waitForTimeout(300);
 await page.screenshot({path:path.join(out,'finish-card-712.png')});
 await page.setViewportSize({width:390,height:700});
 await page.waitForTimeout(300);
 await page.screenshot({path:path.join(out,'finish-card-mobile.png')});
 await page.locator('#startBtn').click();
 if(await page.locator('.holidayFinishCard').count()) throw Error('Finish card was not removed');
 if(!await page.locator('#menuHero').isVisible()) throw Error('Menu was not restored');
 if(errors.length) throw Error(errors.join('\n'));
} finally{await browser.close();}



