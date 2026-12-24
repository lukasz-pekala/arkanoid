const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = f => fs.readFileSync('src/js/'+f,'utf8');
const listeners = new Map(), calls = [];
function element(id) { return {classList:{toggle(){},add(){},remove(){}}, addEventListener(type, fn){listeners.set(id+':'+type,fn)},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}}; }
const els = Object.fromEntries(['canvas','fireRedBtn','fireGreenBtn','weaponSwapBtn','paddleSliderTrack'].map(id=>[id,element(id)]));
const c = vm.createContext({...els, window:{addEventListener(t,f){listeners.set('window:'+t,f)}},document:{body:els.canvas,getElementById(id){return els[id]||null},addEventListener(){}},navigator:{maxTouchPoints:1}, listeningForKey:null,W:100,H:100,state:'playing',gameMode:'single',ball:{launched:false},keymap:{fire:' ',greenFire:'k'},performance:{now:()=>1000},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),dragSensitivity:1,
 launchBall(){c.ball.launched=true;calls.push('launch')},fireAction(k){calls.push('fire:'+k)},shipFire(k){calls.push('ship:'+k)},cycleWeapon(k){calls.push('cycle:'+k);return true},selectWeaponByIndex(k,i){calls.push('select:'+k+i)},vibrate(){},pauseGame(){c.state='paused';calls.push('pause')},resumeGame(){c.state='playing';calls.push('resume')},triggerSpecialBurst(){},trapFocusTab(){},closeTopOverlay(){},resumeCountdownTimer:null});
c.window.ontouchstart=null;
const run=s=>vm.runInContext(s,c);
run(read('195-coop-stats.js'));
run(read('330-input.js').split('  // Full keyboard navigation')[0]);
const touch=read('400-touch-controls.js').split('  function launchBall()')[0];
run(touch);
const emit=(id,t,extra={})=>{const f=listeners.get(id+':'+t);assert.ok(f,id+':'+t);f({preventDefault(){},...extra})};
const key=k=>emit('window','keydown',{key:k,target:{tagName:'BODY'}});
key('ArrowRight');assert.equal(run("keys.arrowright"),true);
key(' ');assert.equal(calls.pop(),'launch');key(' ');assert.equal(calls.pop(),'fire:red');
key('q');assert.equal(calls.pop(),'cycle:red');key('2');assert.equal(calls.pop(),'select:red1');
key('Escape');assert.equal(c.state,'paused');key('p');assert.equal(c.state,'playing');
c.gameMode='coop';key('k');assert.equal(calls.pop(),'fire:green');key('i');assert.equal(calls.pop(),'cycle:green');key('8');assert.equal(calls.pop(),'select:green2');
const slider='paddleSliderTrack';emit(slider,'touchstart',{changedTouches:[{identifier:1,clientX:25}]});assert.equal(run('redTouchX'),25);emit(slider,'touchmove',{changedTouches:[{identifier:1,clientX:75}]});assert.equal(run('redTouchX'),75);emit(slider,'touchend',{changedTouches:[{identifier:1}]});assert.equal(run('redTouchX'),null);
emit('fireRedBtn','touchstart');assert.equal(calls.pop(),'fire:red');emit('weaponSwapBtn','touchstart');assert.equal(calls.pop(),'cycle:red');
console.log('PASS keyboard, solo/co-op input routing, firing, switching, pause/resume and touch slider/buttons');


Object.assign(c,{ACTIVE_KEYS:['red','green'],pausedFromState:'playing',restartLevelBtn:element('restart'),cancelRestartBtn:element('cancel'),confirmRestartBtn:element('confirm'),pauseMainViewEl:element('main'),pauseRestartConfirmEl:element('confirmView'),paddles:{red:{status:{}},green:{status:{}}},lives:0,levelStartSnapshot:{lives:3,paddleStatus:{red:{},green:{}},holidayRunClean:true,score:10,cores:2,specialMeter:0,weaponAmmo:{},peakCombo:0,bricksBroken:0},holidayActive:false,runStats:{},level:1,buildLevel(n){calls.push('build:'+n)},updateHud(){}});
const mouseSource=read('390-collection-screen.js').split('  let mouseX =')[1];
run('let mouseX ='+mouseSource);
emit('canvas','mousemove',{clientX:40,clientY:60});assert.equal(run('mouseX'),40);assert.equal(run('mouseY'),60);
emit('canvas','mousedown');assert.equal(calls.pop(),'fire:green');
emit('canvas','wheel');assert.equal(calls.pop(),'cycle:green');
const pauseSource=read('360-pause.js').split('  restartLevelBtn.addEventListener')[1].split('  pauseSettingsBtn.addEventListener')[0];
run('  restartLevelBtn.addEventListener'+pauseSource);
emit('restart','click');emit('confirm','click');assert.deepEqual(calls.splice(-2),['build:1','resume']);
console.log('PASS mouse movement, click, wheel and restart confirmation routing');

emit(slider,'touchstart',{changedTouches:[{identifier:1,clientX:20}]});
emit(slider,'touchstart',{changedTouches:[{identifier:2,clientX:90}]});
emit(slider,'touchmove',{changedTouches:[{identifier:2,clientX:80},{identifier:1,clientX:40}]});
assert.equal(run('redTouchX'),40);
emit(slider,'touchend',{changedTouches:[{identifier:2}]});
assert.equal(run('redTouchX'),40);
emit('fireRedBtn','touchstart'); assert.equal(calls.pop(),'fire:red');
emit(slider,'touchcancel',{changedTouches:[{identifier:1}]});
assert.equal(run('redTouchX'),null);
emit(slider,'touchstart',{changedTouches:[{identifier:3,clientX:15}]});
run('clearTouchControls()'); assert.equal(run('redTouchX'),null);
assert.equal(c.lives,3);
console.log('PASS multitouch ownership, cancellation and reset');
