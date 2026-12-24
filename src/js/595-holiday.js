  let holidayActive = false;
  const HOLIDAY_LEVELS = [
    ['Present warehouse', 'Magazyn prezentów'],
    ['Gingerbread chimney', 'Piernikowy komin'],
    ['Frozen sleigh yard', 'Zamarznięty plac sań'],
    ['Grinch headquarters', 'Kwatera Grincha'],
    ['North Pole gate', 'Brama Bieguna Północnego']
  ];
  const HOLIDAY_PATTERNS = [
    ['..XXXXXX..','.XXXXXXXX.','.XX.XX.XX.','.XXXXXXXX.','.XX.XX.XX.','.XXXXXXXX.','..XXXXXX..'],
    ['..XXXXXX..','..XXXXXX..','...XXXX...','...XXXX...','...XXXX...','..XXXXXX..','.XXXXXXXX.'],
    ['X........X','XX......XX','.XX....XX.','..XX..XX..','...XXXX...','..XXXXXX..','XXXXXXXXXX'],
    ['...XXXX...','.XXXXXXXX.','XX.XXXX.XX','XXXXXXXXXX','..X.XX.X..','.X.X..X.X.','X.X....X.X'],
    ['....XX....','...XXXX...','..XXXXXX..','.XXXXXXXX.','XXXXXXXXXX','..XXXXXX..','..XX..XX..']
  ];
  const HOLIDAY_JOKES = [
    ['The elves wrapped the keys. Again.', 'Elfy znów zapakowały klucze.'],
    ['Gingerbread has unionized.', 'Pierniki założyły związek zawodowy.'],
    ['Rudolph refuses to parallel park.', 'Rudolf odmawia parkowania równoległego.'],
    ['The Grinch stole the glitter!', 'Grinch ukradł brokat!'],
    ['One more gate. Santa has cookies waiting!', 'Ostatnia brama. Mikołaj czeka na ciastka!']
  ];
  function holidayJoke(n) { return HOLIDAY_JOKES[n - 1][language === 'pl' ? 1 : 0]; }
  function holidayGrid(rows, cols, n) {
    const pattern = HOLIDAY_PATTERNS[Math.max(0, Math.min(4, n - 1))];
    return Array.from({length: rows}, (_, r) => Array.from({length: cols}, (_, c) =>
      pattern[Math.min(6, Math.floor(r * 7 / rows))][Math.min(9, Math.floor(c * 10 / cols))] === 'X'));
  }
  let selectedCampaign = 'classic';
  //@include pure/christmas-season.js
  const christmasCampaignButton = document.querySelector('.campaignBtn[data-campaign="christmas"]');
  function refreshChristmasShimmer() {
    christmasCampaignButton?.classList.toggle('christmasShimmer', isChristmasShimmerDate());
  }
  refreshChristmasShimmer();
  // Keep the effect in sync when the menu stays open across midnight.
  setInterval(refreshChristmasShimmer, 60_000);
  document.querySelectorAll('.campaignBtn').forEach(button => {
    button.addEventListener('click', () => {
      selectedCampaign = button.dataset.campaign;
      updateMenuStartCta();
      startBtn.click();
    });
  });
  function showHolidayIntro() {
    showOverlay('Holiday rescue', 'Break five gates blocking Santa. The comet is scenery. Watch out for the Grinch, then catch falling presents!',
      'Start holiday rescue', () => startGame(1, false, true), false);
    showHolidayStory(0);
    updateHolidayIntroGoal();
    mainMenuBtn.classList.remove('hidden');
  }
  // Each chapter is revealed after its corresponding level is cleared.
  const HOLIDAY_STORY = [
    [
      ['The missing bells', 'Zaginione dzwonki'],
      ['The Grinch has locked the North Pole gates. Help Santa recover the Christmas bells and open a path for the sleigh.',
       'Grinch zamknął bramy Bieguna Północnego. Pomóż Mikołajowi odzyskać świąteczne dzwonki i otworzyć drogę saniom.']
    ],
    [
      ['A ribbon and a clue', 'Wstążka i wskazówka'],
      ['Inside the warehouse, an elf finds a red ribbon leading toward the gingerbread bakery. Someone carried the bells through the chimney.',
       'W magazynie elf znajduje czerwoną wstążkę prowadzącą do piernikowej piekarni. Ktoś przeniósł dzwonki przez komin.']
    ],
    [
      ['The silent oven', 'Cichy piec'],
      ['The bakery is quiet. Beneath the icing lies a map of the frozen sleigh yard. Santa follows the tracks into the snow.',
       'W piekarni panuje cisza. Pod lukrem leży mapa zamarzniętego placu sań. Mikołaj rusza śladami przez śnieg.']
    ],
    [
      ['Across the frozen yard', 'Przez zamarznięty plac'],
      ['Rudolph spots the Grinch heading for his headquarters with a sack of bells. The elves clear the way for Santa.',
       'Rudolf dostrzega Grincha, który niesie worek dzwonków do swojej kwatery. Elfy oczyszczają drogę Mikołajowi.']
    ],
    [
      ['At the final gate', 'Przy ostatniej bramie'],
      ['The Grinch retreats to the North Pole gate with the bells. Break through and face him to recover them.',
       'Grinch wycofuje się z dzwonkami do bramy Bieguna Północnego. Przebij się przez bramę i zmierz się z nim, aby odzyskać dzwonki.']
    ],
    [
      ['The sleigh takes flight', 'Sanie ruszają'],
      ['The Grinch surrenders and returns the bells. With the gate open, the elves send the presents skyward. Catch them with the sleigh to complete the Christmas delivery!',
       'Grinch poddaje się i oddaje dzwonki. Brama jest otwarta, a elfy wysyłają prezenty w powietrze. Łap je saniami, aby dokończyć świąteczną dostawę!']
    ]
  ];
  function showHolidayStory(chapter) {
    const scene = HOLIDAY_STORY[chapter];
    if (!scene) return;
    const panel = document.getElementById('holidayStory');
    panel.dataset.chapter = String(chapter);
    const lang = language === 'pl' ? 1 : 0;
    panel.querySelector('.storyChapter').textContent =
      (lang ? 'Kronika świąteczna' : 'Christmas chronicle') + ' · ' + (chapter + 1) + ' / ' + HOLIDAY_STORY.length;
    panel.querySelector('.storyTitle').textContent = scene[0][lang];
    panel.querySelector('.storyText').textContent = scene[1][lang];
    panel.classList.remove('hidden');
  }
  function holidayName(n) { return HOLIDAY_LEVELS[n - 1] ? HOLIDAY_LEVELS[n - 1][language === 'pl' ? 1 : 0] : ''; }
  function drawGift(x, y, r, color) {
    const ribbon = GIFT_PALETTE.find(p => p[0] === color)?.[1] || '#ffe39a';
    ctx.fillStyle = color; ctx.fillRect(x-r, y-r, r*2, r*2);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x-r,y+r*.65,r*2,r*.35);
    ctx.fillStyle = ribbon; ctx.fillRect(x-r*.2,y-r,r*.4,r*2); ctx.fillRect(x-r,y-r*.35,r*2,r*.3);
    ctx.strokeStyle = ribbon; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x-r*.35,y-r-3,r*.4,r*.22,-.4,0,Math.PI*2);
    ctx.ellipse(x+r*.35,y-r-3,r*.4,r*.22,.4,0,Math.PI*2); ctx.stroke();
  }
  const GIFT_PALETTE = [
    ['#e74450','#ffe39a'], ['#37a66a','#d7f5ff'], ['#a35ed5','#ffdf8a'],
    ['#258acb','#ffb9cf'], ['#ec8b30','#fff0bc'], ['#dc589d','#c5f9e3'],
    ['#5270d8','#f2d4ff'], ['#16a6a0','#fff0bc']
  ];
  function updateSleighMotion(s, startX, dt) {
    const velocity = dt > 0 ? (s.x - startX) / dt : 0;
    const target = clamp(-velocity / 620 * 0.22, -0.24, 0.24);
    const lean = s.holidayLean || 0;
    s.holidayLean = reduceMotion ? 0 : lean + (target - lean) * Math.min(1, dt * 9);
    s.holidayTime = reduceMotion ? 0 : (s.holidayTime || 0) + dt;
  }
  // Shared seated figure. The coat is anchored at the seat while the loose
  // ends of the scarf, beard and cap follow the sleigh's movement.
  function drawSeatedSanta(lean, t, armLift) {
    ctx.save();
    ctx.rotate(lean);
    ctx.lineCap='round';
    const wind=lean*21 + Math.sin(t*7)*1.5;
    const fur='#fff9eb', red='#e52d44', ink='#351c35';
    ctx.strokeStyle='#ad1539'; ctx.lineWidth=5;
    ctx.beginPath(); ctx.moveTo(-6,-15);
    ctx.bezierCurveTo(-15,-18,-16,-10+wind,-22,-15+wind); ctx.stroke();
    holidayOval(-2,-9,11,12,'#911b39');
    holidayOval(0,-10,9,11,red);
    ctx.fillStyle=ink; ctx.fillRect(-12,-7,20,4);
    ctx.fillStyle='#ffcb53'; ctx.fillRect(-1,-8,5,6);
    holidayOval(9,0,7,3.5,ink);
    holidayOval(-2,-23,10,10,'#c6daed');
    holidayOval(1,-24,8,7,'#ffb17e');
    holidayOval(4,-25,1.35,t%4 > 3.86 ? .4 : 1.75,ink);
    holidayOval(0,-23,2,1.5,'#ff8065');
    ctx.fillStyle=fur; ctx.beginPath(); ctx.moveTo(-8,-23);
    ctx.quadraticCurveTo(-1,-18,9,-22);
    ctx.quadraticCurveTo(13,-11,wind-3,-9);
    ctx.quadraticCurveTo(-10,-13,-8,-23); ctx.fill();
    holidayOval(5,-19,2.2,1.7,'#802038');
    holidayOval(2,-21,4,1.8,fur); holidayOval(8,-21,3,1.8,fur);
    holidayOval(7,-23,3,2.3,'#ff896c');
    ctx.fillStyle=red; ctx.beginPath(); ctx.moveTo(-11,-29);
    ctx.lineTo(-16+wind,-31); ctx.quadraticCurveTo(-5,-48,8,-29); ctx.fill();
    holidayOval(-16+wind,-31,3.5,3.5,fur);
    ctx.strokeStyle=fur; ctx.lineWidth=5;
    ctx.beginPath(); ctx.moveTo(-10,-29); ctx.quadraticCurveTo(-3,-31,8,-29); ctx.stroke();
    ctx.strokeStyle=red; ctx.lineWidth=7;
    ctx.beginPath(); ctx.moveTo(-7,-12); ctx.quadraticCurveTo(-2,-6,6,-9-armLift); ctx.stroke();
    holidayOval(6,-9-armLift,3,4,fur);
    holidayOval(10,-9-armLift,4,3.6,'#147061');
    holidayOval(10,-11-armLift,2,1,'#6ed8aa');
    ctx.restore();
  }

  function drawRunner(x,y,width,lean,t,trim,drop=6) {
    ctx.save(); ctx.translate(x,y);
    ctx.strokeStyle=trim; ctx.lineCap='round'; ctx.lineWidth=2.5;
    ctx.beginPath();
    for (const dx of [width*.18,width*.8]) {
      ctx.moveTo(dx,-drop); ctx.lineTo(dx-3,0);
    }
    ctx.moveTo(0,0); ctx.lineTo(width-9,0);
    ctx.quadraticCurveTo(width,0,width,-drop); ctx.stroke();
    if (!reduceMotion && Math.abs(lean)>.015) {
      const dir=Math.sign(lean), speed=Math.abs(lean)*4;
      ctx.translate(dir<0 ? 0 : width,0); ctx.scale(dir,1);
      const trail=ctx.createLinearGradient(0,0,70*speed,0);
      trail.addColorStop(0,trim); trail.addColorStop(1,'transparent');
      ctx.strokeStyle=trail; ctx.beginPath(); ctx.moveTo(0,0);
      ctx.quadraticCurveTo(32*speed,4,70*speed,1); ctx.stroke();
      ctx.fillStyle='#ffefb5';
      for (let i=0;i<9;i++) {
        const f=(t*2+i/9)%1, size=2.6*(1-f);
        ctx.globalAlpha=speed*(1-f);
        const dx=f*75*speed, dy=3+Math.sin(i*17)*f*10;
        ctx.fillRect(dx-size,dy-0.6,size*2,1.2); ctx.fillRect(dx-.6,dy-size,1.2,size*2);
      }
    }
    ctx.restore();
  }

  function drawSantaSleigh(s) {
    const t=reduceMotion ? 0 : s.holidayTime || 0;
    const lean=reduceMotion ? 0 : s.holidayLean || 0;
    const gold='#ffda78';
    ctx.save(); ctx.translate(s.x,s.y); ctx.rotate(lean*.24);
    drawRunner(-42,21,68,lean,t,gold);
    ctx.lineCap='round'; ctx.strokeStyle='#cf9150'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-6,-8); ctx.quadraticCurveTo(24,16,58,-4); ctx.stroke();
    ctx.save(); ctx.translate(51,Math.sin(t*8)*2);
    for (const side of [-1,1]) {
      for (const leg of [-1,1]) {
        const x=side*8, stride=leg*(4+Math.sin(t*8)*4);
        ctx.strokeStyle=leg<0?'#693643':'#c47c44'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.moveTo(x,2); ctx.lineTo(x+stride,11); ctx.stroke();
        holidayOval(x+stride,12,2,1.6,'#462638');
      }
    }
    holidayOval(-13,-3,4,3,'#fff0cc');
    holidayOval(0,0,14,8,'#b86a3c'); holidayOval(2,4,9,3,'#f3c790');
    ctx.strokeStyle=gold; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(9,-15); ctx.lineTo(4,-26); ctx.lineTo(0,-28);
    ctx.moveTo(5,-23); ctx.lineTo(8,-27); ctx.moveTo(14,-16); ctx.lineTo(17,-26); ctx.stroke();
    holidayOval(9,-3,5,3,'#e42b44'); holidayOval(11,0,2,2,gold);
    holidayOval(4,-14,5,3,'#ba764a'); holidayOval(11,-10,8,7,'#ce8850');
    holidayOval(15,-7,5,3,'#ffe2a8'); holidayOval(12,-12,1.5,2,'#241730');
    ctx.shadowColor='#ff243c'; ctx.shadowBlur=7;
    holidayOval(18,-9,3.5,3.5,'#ff3547'); ctx.restore();
    ctx.save(); ctx.translate(-12,5); drawSeatedSanta(lean,t,0); ctx.restore();
    drawGift(-32,-2,8,'#1ea987');
    ctx.fillStyle=(SLEIGH_SKINS.find(skin=>skin[0]===holidayProgress().skin)||SLEIGH_SKINS[0])[1];
    ctx.strokeStyle=gold; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-42,-5); ctx.quadraticCurveTo(-39,19,10,14);
    ctx.lineTo(22,-4); ctx.quadraticCurveTo(-6,9,-42,-5); ctx.fill(); ctx.stroke();
    for (const x of [-21,-10,1]) holidayOval(x,8,2,2,gold);
    ctx.restore();
  }
  // The rider sits on the paddle itself. Keep the central play area clear.
  function drawHolidayPaddleRider(p, key) {
    const aurora = key === 'green';
    ctx.save();
    const rail = ctx.createLinearGradient(p.x,0,p.x+p.width,0);
    rail.addColorStop(0, aurora ? '#39c8a4' : '#f1b85e');
    rail.addColorStop(.5, aurora ? '#b5f7c7' : '#ffe3a2');
    rail.addColorStop(1, aurora ? '#478bc1' : '#d27a3c');
    ctx.fillStyle = rail;
    ctx.fillRect(p.x+5,PADDLE_Y+PADDLE_H-4,p.width-10,2);
    if (aurora) {
      ctx.strokeStyle = '#81f4d0'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i=0;i<=24;i++) {
        const x=p.x+6+(p.width-12)*i/24;
        const y=PADDLE_Y+PADDLE_H-6+Math.sin(i*.65)*2;
        if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.stroke();
    } else {
      for (const x of [p.x+7,p.x+p.width-15]) {
        ctx.fillStyle = '#f2b467'; ctx.fillRect(x,PADDLE_Y+5,8,7);
        ctx.fillStyle = '#b42c44'; ctx.fillRect(x+3,PADDLE_Y+5,2,7);
      }
    }
    drawSnowCap(p.x+2,PADDLE_Y+1,p.width-4,5,3);
    const scale = Math.min(.85, p.width / 145);
    const lean=reduceMotion ? 0 : p.holidayLean || 0;
    const t=reduceMotion ? 0 : p.holidayTime || 0;
    // Leave room for the ammunition counter below the paddle.
    drawRunner(p.x+5,PADDLE_Y+PADDLE_H+15,p.width-10,lean,t,aurora?'#86ffda':'#ffda78',15);
    ctx.translate(p.x+p.width*.19,PADDLE_Y+2);
    ctx.scale(scale,scale);
    const loading = p.equippedWeapon === 'rocket' && weaponAmmo[weaponAmmoPool('rocket')] > 0 && p.fireCooldown > 0;
    const armLift = loading && !reduceMotion ? Math.sin((1-p.fireCooldown/WEAPON_DEFS.rocket.cooldown[weaponTierIndex('rocket')])*Math.PI)*6 : 0;
    drawSeatedSanta(lean,t,armLift);
    ctx.restore();
    // A snowball travels toward the loader during the reload interval.
    if (loading && !reduceMotion) {
      const t = clamp(1-p.fireCooldown/WEAPON_DEFS.rocket.cooldown[weaponTierIndex('rocket')],0,1);
      const x = p.x + p.width * (.27 + .17*t);
      const y = PADDLE_Y - 15 - 9*Math.sin(t*Math.PI);
      ctx.save(); ctx.fillStyle = '#eafaff'; ctx.shadowColor = '#a0eaff'; ctx.shadowBlur = 4;
      ctx.beginPath(); ctx.arc(x,y,3.3,0,Math.PI*2); ctx.fill(); ctx.restore();
    }
  }
  function drawHolidayDecor() {
    ctx.save();
    const t = reduceMotion ? 0 : performance.now()/1000;
    const wind = [6, -3, 54, -19, 1][clamp(level-1,0,4)];
    ctx.fillStyle = level===5 ? '#ffe4ae' : '#e2f5ff';
    for (let i=0;i<(level===3 ? 64 : 38);i++) {
      const depth=.55+i%5*.19;
      const x = ((i*137.5 + t*wind*depth + 6*Math.sin(t+i))%W+W)%W;
      const y = (i*83 + t*depth*(level===3 ? 26 : 13))%H;
      ctx.globalAlpha = depth*.51;
      ctx.beginPath(); ctx.ellipse(x,y,depth*(level===3 ? 3.2 : 1.6),depth*1.35,.45,0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = .9;
    drawHolidayComet(t);
    ctx.restore();
  }
  // Sample past positions of the same trajectory. The tail follows the
  // comet's velocity and never connects across the off-screen wrap.
  function drawHolidayComet(t) {
    const speed = 74, period = (W + 260) / speed;
    const phase = t % period;
    const position = time => ({
      x: -100 + time * speed,
      y: 29 + Math.sin(time * 1.8) * 8
    });
    const head = position(phase);
    ctx.save();
    for (let i=24;i>=1;i--) {
      const age = i * 0.045;
      if (phase < age) continue;
      const p = position(phase-age), q = position(phase-age+0.045);
      const strength = 1-i/25;
      ctx.strokeStyle = `rgba(255,215,132,${strength * 0.7})`;
      ctx.lineWidth = 0.5 + strength * 7;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke();
    }
    ctx.fillStyle = '#fff4bd'; ctx.shadowColor = '#ffd36e'; ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let i=0;i<10;i++) {
      const a=i*Math.PI/5-Math.PI/2, r=i%2 ? 3.5 : 8;
      if (!i) ctx.moveTo(head.x+Math.cos(a)*r,head.y+Math.sin(a)*r);
      else ctx.lineTo(head.x+Math.cos(a)*r,head.y+Math.sin(a)*r);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // Stable, layered snow contours. No frame-to-frame random sampling.
  function drawSnowCap(x, y, w, depth, seed) {
    ctx.save();
    const edge = i => Math.sin(i*2.17+seed)*0.20 + Math.sin(i*.83+seed*2)*0.23;
    const n = Math.max(5, Math.ceil(w/5));
    ctx.beginPath(); ctx.moveTo(x,y+depth*.55);
    for (let i=0;i<=n;i++) {
      const xx=x+w*i/n, yy=y-depth*(.25+edge(i));
      ctx.lineTo(xx,yy);
    }
    for (let i=n;i>=0;i--) ctx.lineTo(x+w*i/n,y+depth*(.65+edge(i)*.6));
    ctx.closePath();
    const shade=ctx.createLinearGradient(x,y-depth,x,y+depth*1.3);
    shade.addColorStop(0,'#ffffff'); shade.addColorStop(.48,'#eaf6ff');
    shade.addColorStop(1,'#93b7d0'); ctx.fillStyle=shade; ctx.fill();
    ctx.restore();
  }
  function drawHolidayBossFace(b) {
    ctx.save();
    const {damage, warning, recoil, blink, gaze} = winterBossPose(b, levelTime, ball.x, reduceMotion);
    // Fill the brick with the character rather than placing a tiny emoji on it.
    // All details stay inside the hitbox, including during dense brick layouts.
    ctx.translate(b.x,b.y); ctx.scale(b.w/80,b.h/24);
    ctx.fillStyle='#183d2d'; ctx.fillRect(2,2,76,20);
    ctx.translate(0,12);
    ctx.scale(1,1-recoil*.25);
    ctx.translate(0,-12);
    ctx.fillStyle='#548f32';
    ctx.beginPath(); ctx.moveTo(6,7); ctx.lineTo(13,9); ctx.lineTo(10,4);
    ctx.lineTo(21,7); ctx.quadraticCurveTo(40,-1,59,7);
    ctx.lineTo(70,4); ctx.lineTo(67,9); ctx.lineTo(74,7);
    ctx.lineTo(69,14); ctx.lineTo(74,16); ctx.lineTo(61,17);
    ctx.quadraticCurveTo(40,26,19,17); ctx.lineTo(6,16); ctx.lineTo(11,14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle=['#9bd44c','#bfd64a','#edb540'][damage];
    ctx.beginPath(); ctx.ellipse(40,13,24,8,0,0,Math.PI*2); ctx.fill();
    for (const eye of [29,51]) {
      holidayOval(eye,10,7,blink ? .6 : 2.7,blink ? '#263a20' : warning ? '#bffaff' : '#ffe981');
      if (!blink) holidayOval(eye+gaze,10,1.6,2.3,'#263a20');
    }
    ctx.strokeStyle='#274921'; ctx.lineWidth=2; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(21,7-damage); ctx.lineTo(35,8+damage);
    ctx.moveTo(59,7-damage); ctx.lineTo(45,8+damage);
    ctx.moveTo(28,16); ctx.quadraticCurveTo(40,22-4*damage,52,15+damage); ctx.stroke();
    if (warning===2 || recoil>.25) holidayOval(40,16,6,3,'#27342c');
    ctx.fillStyle='#d94942';
    ctx.beginPath(); ctx.moveTo(17,5); ctx.quadraticCurveTo(25,-3,34,4);
    ctx.lineTo(30,6); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fff5dc'; ctx.fillRect(17,5,14,2);
    ctx.beginPath(); ctx.arc(34,4,2,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  function drawHolidayBrickTrim(b) {
    const {x,y,w,h} = b;
    ctx.save(); ctx.beginPath(); ctx.rect(x+1,y+1,w-2,h-2); ctx.clip();
    if (level === 2 && b.type === 'normal') {
      ctx.fillStyle = 'rgba(162, 50, 42, .65)'; ctx.fillRect(x+1,y+1,w-2,h-2);
      ctx.strokeStyle = '#e5a487'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x,y+h/2); ctx.lineTo(x+w,y+h/2);
      ctx.moveTo(x+w*.5,y); ctx.lineTo(x+w*.5,y+h/2);
      ctx.moveTo(x+w*.25,y+h/2); ctx.lineTo(x+w*.25,y+h);
      ctx.moveTo(x+w*.75,y+h/2); ctx.lineTo(x+w*.75,y+h); ctx.stroke();
    }
    const icy = b.frozen || b.wasFrozen;
    drawSnowCap(x+1,y+2,w-2,icy ? 5 : 3,b.crackSeed || 0);
    ctx.fillStyle = icy ? '#9feaff' : '#f1f8ff';
    const depth = icy ? 3 : 1;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+w,y); ctx.lineTo(x+w,y+depth);
    for (let i=5;i>=0;i--) ctx.lineTo(x+w*i/5,y+depth+(i%2 ? 2 : 0));
    ctx.closePath(); ctx.fill();
    if (icy) {
      ctx.fillStyle = '#82d9f4';
      for (let i=1;i<=3;i++) {
        const xx=x+w*i/4;
        ctx.beginPath(); ctx.moveTo(xx-2,y+depth); ctx.lineTo(xx+2,y+depth);
        ctx.lineTo(xx,y+depth+4+i%2*3); ctx.fill();
      }
    }
    ctx.restore();
  }
  Object.assign(CAPSULE_INFO, {
    christmasStar: { label: '★', color: '#ffd66e', kind: 'bonus', name: 'Christmas Star' },
    naughtyCoal: { label: '◆', color: '#a99ab9', kind: 'impediment', name: 'Naughty Coal' }
  });
  function holidayPickupName(type) {
    const names = {
      christmasStar: ['Christmas Star · +250 points', 'Gwiazda świąteczna · +250 punktów'],
      naughtyCoal: ['Naughty Coal · −10 gingerbread', 'Niegrzeczny węgielek · −10 pierników'],
      ammoRocket: ['Snowball Ammo', 'Amunicja do śnieżek']
    };
    return names[type] ? names[type][language === 'pl' ? 1 : 0] : null;
  }
  function drawHolidayPickupTrim(ctx, type) {
    const bad = CAPSULE_INFO[type].kind === 'impediment';
    ctx.save();
    ctx.fillStyle = CAPSULE_INFO[type].color;
    ctx.fillRect(-13,-9,26,18);
    ctx.scale(.77,.77);
    const drawn = drawHolidayPickupArt(ctx, type);
    ctx.restore();
    if (!drawn) {
      // Restore the original glyph for pickups without a custom illustration.
      ctx.fillStyle = CAPSULE_INFO[type].color;
      ctx.fillRect(-13,-9,26,18);
      ctx.fillStyle = '#160e2e'; ctx.strokeStyle = '#160e2e';
      if (!drawCapsuleIcon(ctx,type)) {
        ctx.font = scaledCanvasFont(13); ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText(CAPSULE_INFO[type].label,0,1);
      }
    }
    ctx.save(); ctx.shadowBlur = 0;
    ctx.strokeStyle = bad ? '#ffb7bb' : '#ffe09a'; ctx.lineWidth = 1.5;
    if (bad) ctx.setLineDash([3,3]);
    roundRect(ctx,-CAPSULE_W/2-2,-CAPSULE_H/2-2,CAPSULE_W+4,CAPSULE_H+4,7); ctx.stroke();
    ctx.setLineDash([]);
    if (bad) drawHolidayHazardMark(ctx);
    ctx.fillStyle = bad ? '#ff6675' : '#fff1be';
    for (const x of [-CAPSULE_W/2+3,CAPSULE_W/2-3]) {
      ctx.beginPath(); ctx.arc(x,-CAPSULE_H/2-2,2,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }
  let holidayCheer = 0, holidayGiftsCaught = 0;
  function celebrateHolidayFinish() {
    const canvas = document.createElement('canvas');
    canvas.className = 'holidayFireworks';
    canvas.setAttribute('aria-hidden', 'true');
    overlay.appendChild(canvas);
    const paint = canvas.getContext('2d');
    if (!paint) { canvas.remove(); return; }
    const colors = ['#ffd477', '#ff7899', '#77e8ee', '#b69bff', '#a8efaa'];
    let width = 0, height = 0, last = 0, elapsed = 0, nextBurst = 0;
    const sparks = [];
    function resize() {
      const w = overlay.clientWidth, h = overlay.clientHeight;
      if (w === width && h === height) return;
      width = w; height = h;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
      paint.setTransform(scale, 0, 0, scale, 0, 0);
    }
    function burst(index) {
      const x = width * ([.18, .82, .33, .68, .12, .88][index % 6]);
      const y = height * ([.27, .23, .15, .12, .55, .52][index % 6]);
      const color = colors[index % colors.length];
      for (let i = 0; i < 48; i++) {
        const angle = i * Math.PI * 2 / 48;
        const speed = 55 + Math.random() * 85;
        sparks.push({x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 1.5 + Math.random() * .8, color});
      }
    }
    resize();
    if (reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let i = 0; i < 4; i++) burst(i);
      for (const s of sparks) {
        paint.fillStyle = s.color;
        paint.beginPath(); paint.arc(s.x + s.vx * .55, s.y + s.vy * .55, 2, 0, Math.PI * 2); paint.fill();
      }
      return;
    }
    let count = 0;
    function frame(time) {
      if (!overlay.classList.contains('holidayFinish') || overlay.classList.contains('hidden')) {
        canvas.remove(); return;
      }
      resize();
      const dt = last ? Math.min((time - last) / 1000, .05) : 0;
      last = time; elapsed += dt;
      if (elapsed >= nextBurst && count < 10) { burst(count++); nextBurst += .7; }
      paint.clearRect(0, 0, width, height);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        const oldX = s.x, oldY = s.y;
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.vx *= Math.pow(.72, dt); s.vy += 38 * dt;
        paint.globalAlpha = Math.min(1, s.life) * (reduceFlash ? .55 : .9);
        paint.strokeStyle = s.color; paint.lineWidth = 2;
        paint.beginPath(); paint.moveTo(oldX - s.vx * .045, oldY - s.vy * .045);
        paint.lineTo(s.x, s.y); paint.stroke();
      }
      paint.globalAlpha = 1;
      if (count < 10 || sparks.length) requestAnimationFrame(frame);
      else canvas.remove();
    }
    requestAnimationFrame(frame);
  }
  function santaCheer() {
    holidayCheer = 1.1;
    sfx.winterBell();
    sfx.santaLaugh();
  }
  function giftTouchesSleigh(gift, sleigh) {
    // The sleigh bed is the collection surface. The reindeer is decoration.
    return gift.x + gift.r >= sleigh.x - 42 && gift.x - gift.r <= sleigh.x + 22 &&
      gift.y + gift.r >= sleigh.y - 5 && gift.y - gift.r <= sleigh.y + 14;
  }
  function updateHolidayFlight(dt) {
    holidayCheer = Math.max(0, holidayCheer-dt);
    spaceshipSpawnTimer -= dt;
    if (spaceshipSpawnTimer <= 0) {
      asteroids.push({x: 20+Math.random()*(W-60), y:-24,
        vx:0, vy:65+Math.random()*155, r:14, value:1, color:GIFT_PALETTE[Math.floor(Math.random()*GIFT_PALETTE.length)][0]});
      spaceshipSpawnTimer = .55;
    }
    for (const gift of asteroids) {
      gift.y += gift.vy*dt;
      for (const key of ACTIVE_KEYS) {
        const s=ships[key];
        if (!gift.dead && giftTouchesSleigh(gift,s)) {
          holidayGiftSparkles(gift.x,gift.y);
          gift.dead=true; holidayGiftsCaught++; cores++; score+=10; santaCheer(); updateHud(); break;
        }
      }
    }
    asteroids = asteroids.filter(g => !g.dead && g.y < H+30);
    spaceshipTimer -= dt;
    if (spaceshipTimer <= 0) {
      state='gameover'; stageTimerEl.classList.add('hidden'); updateHud();
      if (holidayRunClean && !holidayProgress().clean) {
        holidayProgress().clean = true; saveHolidayProgress();
        unlockAchievement("flawlessHoliday", language === "pl" ? "Idealny ratunek!" : "Flawless rescue!", true);
      }
      const result = `Gifts caught: ${holidayGiftsCaught}. Final score: ${fmtNum(score)}.`;
      const title = holidayGiftsCaught ? 'Christmas saved!' : 'Gift run complete';
      showOverlay(title, result, 'Main Menu', () => returnToMenu(), false);
      renderHolidayRunSummary();
      overlay.classList.add('holidayFinish');
      showHolidayFinishCard();
      celebrateHolidayFinish();
      announceSR(tr(title) + ' ' + tr(result));
    }
  }
  function drawHolidayFlight() {
    for (const g of asteroids) drawGift(g.x,g.y,g.r,g.color);
    for (const key of ACTIVE_KEYS) {
      const s=ships[key]; drawSantaSleigh(s);
      if (holidayCheer>0) {
        ctx.fillStyle='#ffe39a'; ctx.font='bold 19px sans-serif'; ctx.textAlign='center';
        ctx.fillText('HO HO HO!',s.x,s.y-38);
      }
    }
  }
