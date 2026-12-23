import { chromium } from 'playwright';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
execFileSync(process.execPath, ['scripts/build.js'], {stdio:'inherit'});
const html = fs.readFileSync('dist/index.html','utf8');
const end = html.lastIndexOf('})();');
if (end < 0) throw Error('Game closure missing');
fs.writeFileSync('dist/holiday-shop-audit.html', html.slice(0,end) + `
window.__shopAudit = {
  setup: () => { language='pl'; startGame(1,false,true); cores=500; renderShop(); },
  cards: () => [...shopItemsEl.querySelectorAll('.shopItem')].map(c=>({
    title:c.querySelector('h3')?.textContent, icon:c.querySelector('.icon')?.textContent,
    text:c.textContent, buttons:[...c.querySelectorAll('button')].map(b=>({text:b.textContent,disabled:b.disabled}))
  })),
  fund: n => { cores=n; renderShop(); },
  buy: i => { const b=shopItemsEl.querySelectorAll('button')[i]; if(b&&!b.disabled)b.click(); },
  capsules: () => Object.keys(CAPSULE_INFO).map(type=>{
    const before={lives,cores}; applyCapsule(type,'red');
    return {type,kind:CAPSULE_INFO[type].kind,feedback:holidayPickupFeedback(type),
      status:{...paddles.red.status},ball:{...ballStatus},net:barrierTimeLeft,
      deltaLives:lives-before.lives,deltaCores:cores-before.cores};
  })
};` + html.slice(end));
const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
const browser=await chromium.launch({executablePath,headless:true});
try {
  const page=await browser.newPage({viewport:{width:390,height:700}});
  await page.goto(pathToFileURL(process.cwd()+'/dist/holiday-shop-audit.html').href);
  const result=await page.evaluate(()=>{
    const a=window.__shopAudit; a.setup(); const funded=a.cards();
    a.buy(0); const bought=a.cards(); a.fund(0); const empty=a.cards();
    return {funded,bought,empty,capsules:a.capsules(),
      reasons:[...document.querySelectorAll('.holidayPurchaseReason')].map(e=>e.textContent)};
  });
  assert.notEqual(result.funded[0].title, result.bought[0].title);
  assert(result.empty.every(c=>c.buttons.every(b=>b.disabled)));
  assert(result.reasons.some(r=>r.includes('Brakuje')));
  assert(result.capsules.some(c=>c.type==='extralife' && c.deltaLives===1));
  assert(result.capsules.some(c=>c.type==='widepaddle' && c.status.wide===11.25));
  assert(result.capsules.some(c=>c.type==='freezepaddle' && c.status.freeze===0.5));
  console.log(JSON.stringify(result,null,2));
} finally { await browser.close(); }
