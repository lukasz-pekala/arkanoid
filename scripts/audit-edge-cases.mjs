import { chromium } from 'playwright';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const html = fs.readFileSync('dist/index.html','utf8');
const end = html.lastIndexOf('})();');
if (end < 0) throw Error('Game closure missing');
const instrument = `
window.edge = {
  start: (holiday=false, coop=false) => { gameMode=coop?'coop':'single'; startGame(1,false,holiday); },
  snapshot: () => ({lives,cores,score,state,level,ammo:{...weaponAmmo},owned:{...weaponsOwned},active:[...ACTIVE_KEYS],equipped:[paddles.red.equippedWeapon,paddles.green.equippedWeapon],status:{...paddles.red.status},caps:capsules.map(c=>({type:c.type,y:c.y})),clean:holidayRunClean}),
  restart: () => { pausedFromState='playing'; confirmRestartBtn.click(); },
  pickup: type => applyCapsule(type,'red'),
  fund: n => { cores=n; },
  ammo: n => { weaponAmmo.gun=n; },
  buyAmmo: () => buyAmmoPack('gun',20,20),
  buy: type => type==='life'?buyExtraLife():type==='upgrade'?buyUpgrade('paddleWidth'):buyWeaponTier(type),
  shop: () => openShop(),
  lang: lang => setLanguage(lang),
  cards: () => [...shopItemsEl.querySelectorAll('.shopItem')].map(e=>e.textContent),
  hitTwice: () => { const b=bricks.find(b=>b.type==='normal' && !b.frozen); b.hp=1; const c=cores; damageBrick(b,99); damageBrick(b,99); return cores-c; },
  lose: () => { ball.launched=true; ball.y=H+BALL_R+5; ball.vy=1; ball.vx=0; extraBalls=[]; barrierTimeLeft=0; updateBreakout(.016); },
  final: () => { bricks.forEach(b=>b.alive=false); capsules=[{type:'extralife',x:10,y:30,vy:95}]; },
  tick: () => update(.016),
  select: key => cycleWeapon(key),
  fire: key => fireAction(key),
  menu: () => returnToMenu()
};
`;
fs.writeFileSync('dist/edge-audit.html',html.slice(0,end)+instrument+html.slice(end));
const executablePath=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
const browser=await chromium.launch({executablePath,headless:true});
try {
  const page=await browser.newPage();
  page.on('pageerror', e=>console.error('PAGE ERROR',e.message));
  await page.goto(pathToFileURL(process.cwd()+'/dist/edge-audit.html').href);
  const results=await page.evaluate(()=>{
    const a=window.edge, out={};
    a.start(); out.doubleReward=a.hitTwice();
    a.start(); out.beforePickup=a.snapshot(); a.pickup('extralife'); out.afterPickup=a.snapshot(); a.restart(); out.afterRestart=a.snapshot(); a.pickup('extralife'); a.restart(); out.secondRestart=a.snapshot();
    a.start(true); a.pickup('extralife'); a.restart(); out.holidayRestart=a.snapshot();
    a.start(); a.pickup('widepaddle'); out.wideBefore=a.snapshot(); a.restart(); out.wideAfter=a.snapshot();
    a.start(); a.fund(0); out.beforeBuy=a.snapshot(); a.buy('rocket'); a.buy('life'); a.buy('upgrade'); out.afterBuy=a.snapshot();
    a.start(true); a.fund(500); a.shop(); a.lang('en'); const en=a.cards(); a.lang('pl'); out.language={en:en.slice(0,3),pl:a.cards().slice(0,3)};
    a.start(); a.fund(500); a.shop(); a.lang('en'); const classicEn=a.cards(); a.lang('pl'); out.classicLanguage={en:classicEn.slice(0,2),pl:a.cards().slice(0,2)}; a.buy('rocket'); out.classicAfterBuy=a.cards().slice(0,3);
    a.ammo(999); out.fullAmmoBefore=a.snapshot(); a.buyAmmo(); out.fullAmmoAfter=a.snapshot();
    a.start(); a.final(); out.finalBefore=a.snapshot(); a.tick(); out.finalAfter=a.snapshot();
    a.start(false,true); a.fund(500); a.buy('rocket'); a.select('red'); a.select('red'); a.select('green'); out.coop=a.snapshot(); a.fire('red'); out.coopFire=a.snapshot();
    a.menu(); a.start(true); out.newCampaign=a.snapshot();
    a.start(); a.lose(); out.lifeLost=a.snapshot(); a.restart(); out.lifeRestart=a.snapshot();
    return out;
  });
  const blocked=await browser.newPage();
  await blocked.addInitScript(() => Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}}));
  const errors=[];
  blocked.on('pageerror', e=>errors.push(e.message));
  await blocked.goto(pathToFileURL(process.cwd()+'/dist/edge-audit.html').href);
  results.storage=await blocked.evaluate(()=>({loaded:!!window.edge, warning:!document.querySelector('#storageWarning')?.classList.contains('hidden'), game:(window.edge.start(),window.edge.snapshot().state)}));
  results.storage.errors=errors;
  if (process.argv.includes('--regression')) {
    assert.equal(results.afterRestart.lives, results.beforePickup.lives);
    assert.equal(results.secondRestart.lives, results.beforePickup.lives);
    assert.deepEqual(results.wideAfter.status, results.beforePickup.status);
    assert.equal(results.fullAmmoAfter.cores, results.fullAmmoBefore.cores);
    assert.match(results.classicAfterBuy[0], /Pojedyncze działo/);
    assert.equal(results.doubleReward, 1);
    assert.equal(results.storage.game, 'playing');
    assert.deepEqual(results.storage.errors, []);
    console.log('Regresja OK');
  } else {
    fs.writeFileSync('docs/edge-audit-results.json',JSON.stringify(results,null,2));
    console.log('Evidence written to docs/edge-audit-results.json');
  }
} finally { await browser.close(); }
