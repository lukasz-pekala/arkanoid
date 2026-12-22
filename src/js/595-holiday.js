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
  document.getElementById('holidayBtn').addEventListener('click', () => {
    showOverlay('Holiday rescue', 'Break five gates blocking Santa. The comet is scenery. Watch out for the Grinch, then catch falling presents!',
      'Start holiday rescue', () => startGame(1, false, true), false);
    mainMenuBtn.classList.remove('hidden');
  });
  function holidayName(n) { return HOLIDAY_LEVELS[n - 1] ? HOLIDAY_LEVELS[n - 1][language === 'pl' ? 1 : 0] : ''; }
  function drawGift(x, y, r, color) {
    ctx.fillStyle = color; ctx.fillRect(x-r, y-r, r*2, r*2);
    ctx.fillStyle = '#ffe39a'; ctx.fillRect(x-r*.2,y-r,r*.4,r*2); ctx.fillRect(x-r,y-r*.35,r*2,r*.3);
    ctx.strokeStyle = '#ffe39a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x-r*.35,y-r-3,r*.4,r*.22,-.4,0,Math.PI*2);
    ctx.ellipse(x+r*.35,y-r-3,r*.4,r*.22,.4,0,Math.PI*2); ctx.stroke();
  }
  function drawSantaSleigh(x, y, scale) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    // Reindeer leads the sleigh, with a bright red nose.
    ctx.strokeStyle = '#d6a25f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26,12); ctx.quadraticCurveTo(22,28,47,0); ctx.stroke();
    ctx.fillStyle = '#ad7249'; ctx.beginPath(); ctx.ellipse(52,0,13,8,-.2,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(62,-10,8,7,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#d8ad75'; ctx.beginPath(); ctx.moveTo(60,-15); ctx.lineTo(55,-27); ctx.lineTo(51,-29);
    ctx.moveTo(56,-23); ctx.lineTo(60,-28); ctx.moveTo(65,-16); ctx.lineTo(68,-27); ctx.stroke();
    ctx.fillStyle = '#ff4e55'; ctx.beginPath(); ctx.arc(69,-9,4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#bc2337'; ctx.beginPath(); ctx.moveTo(-42,2); ctx.quadraticCurveTo(-38,23,11,14);
    ctx.lineTo(22,0); ctx.quadraticCurveTo(8,9,-42,2); ctx.fill();
    ctx.strokeStyle = '#ffd36e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-44,22); ctx.lineTo(12,22);
    ctx.quadraticCurveTo(25,21,26,13); ctx.stroke();
    ctx.fillStyle = '#d32c40'; ctx.beginPath(); ctx.ellipse(-13,-3,11,13,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fff4df'; ctx.beginPath(); ctx.arc(-13,-14,9,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#f2b68b'; ctx.beginPath(); ctx.arc(-10,-17,6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#d32c40'; ctx.beginPath(); ctx.moveTo(-20,-20); ctx.lineTo(-8,-33); ctx.lineTo(-2,-20); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-8,-32,3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#27202a'; ctx.beginPath(); ctx.arc(-7,-18,1.4,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  function drawHolidayDecor() {
    ctx.save();
    const t = reduceMotion ? 0 : performance.now()/1000;
    ctx.globalAlpha = .7;
    for (let i=0;i<36;i++) {
      const x = (i*137.5 + t*(5+i%4))%W, y = (i*83 + t*(9+i%5))%H;
      ctx.fillStyle = '#e2f5ff'; ctx.beginPath(); ctx.arc(x,y,1+i%3*.45,0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = .9;
    const travel = (t * 58) % (W + 240);
    const cx = travel - 80, cy = 27 + Math.sin(travel / 110) * 7;
    ctx.save();
    const tail = ctx.createLinearGradient(cx - 90, cy + 14, cx, cy);
    tail.addColorStop(0, 'rgba(125,215,255,0)');
    tail.addColorStop(1, '#fff0aa');
    ctx.fillStyle = tail;
    ctx.beginPath(); ctx.moveTo(cx-90,cy+14); ctx.lineTo(cx,cy-5);
    ctx.lineTo(cx+4,cy+5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff4bd'; ctx.shadowColor = '#ffd36e'; ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let i=0;i<10;i++) {
      const a=i*Math.PI/5-Math.PI/2, r=i%2 ? 3.5 : 8;
      if (!i) ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);
      else ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawHolidayBossFace(b) {
    ctx.save();
    const x=b.x+b.w/2, y=b.y+b.h/2;
    ctx.fillStyle='#153a1e'; ctx.fillRect(x-9,y-4,5,3); ctx.fillRect(x+4,y-4,5,3);
    ctx.beginPath(); ctx.arc(x,y+3,5,0,Math.PI); ctx.strokeStyle='#153a1e'; ctx.stroke();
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
    ctx.fillStyle = icy ? '#9feaff' : '#f1f8ff';
    const depth = icy ? 5 : 3;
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
      naughtyCoal: ['Naughty Coal · −10 cores', 'Niegrzeczny węgielek · −10 rdzeni']
    };
    return names[type] ? names[type][language === 'pl' ? 1 : 0] : null;
  }
  function drawHolidayPickupTrim(ctx, type) {
    const bad = CAPSULE_INFO[type].kind === 'impediment';
    ctx.save(); ctx.shadowBlur = 0;
    ctx.strokeStyle = bad ? '#ffb7bb' : '#ffe09a'; ctx.lineWidth = 1.5;
    roundRect(ctx,-CAPSULE_W/2-2,-CAPSULE_H/2-2,CAPSULE_W+4,CAPSULE_H+4,7); ctx.stroke();
    ctx.fillStyle = bad ? '#ff6675' : '#fff1be';
    for (const x of [-CAPSULE_W/2+3,CAPSULE_W/2-3]) {
      ctx.beginPath(); ctx.arc(x,-CAPSULE_H/2-2,2,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }
  let holidayCheer = 0;
  function santaCheer() {
    holidayCheer = 1.1;
    sfx.capsule();
    if (!muted && volume > 0 && 'speechSynthesis' in window && !speechSynthesis.speaking) {
      const u = new SpeechSynthesisUtterance('Ho ho ho!');
      u.lang = language === 'pl' ? 'pl-PL' : 'en-GB';
      u.volume = Math.min(.5, volume); u.pitch = .8; u.rate = .9;
      speechSynthesis.speak(u);
    }
  }
  function updateHolidayFlight(dt) {
    holidayCheer = Math.max(0, holidayCheer-dt);
    spaceshipSpawnTimer -= dt;
    if (spaceshipSpawnTimer <= 0) {
      asteroids.push({x: FLIGHT_LEFT+Math.random()*(FLIGHT_RIGHT-FLIGHT_LEFT), y:-24,
        vx:0, vy:95+Math.random()*65, r:14, value:1, color:['#e74450','#37a66a','#a35ed5'][Math.floor(Math.random()*3)]});
      spaceshipSpawnTimer = .55;
    }
    for (const gift of asteroids) {
      gift.y += gift.vy*dt;
      for (const key of ACTIVE_KEYS) {
        const s=ships[key];
        if (!gift.dead && Math.hypot(s.x-gift.x,s.y-gift.y)<SHIP_R+gift.r) {
          gift.dead=true; cores++; score+=10; santaCheer(); updateHud(); break;
        }
      }
    }
    asteroids = asteroids.filter(g => !g.dead && g.y < H+30);
    spaceshipTimer -= dt;
    if (spaceshipTimer <= 0) {
      state='gameover'; stageTimerEl.classList.add('hidden'); updateHud();
      showOverlay('Christmas saved!', 'Santa made it through. The elves have promoted you to Chief Present Catcher! ' + fmtNum(score),
        'Main Menu', () => returnToMenu(), false);
    }
  }
  function drawHolidayFlight() {
    for (const g of asteroids) drawGift(g.x,g.y,g.r,g.color);
    for (const key of ACTIVE_KEYS) {
      const s=ships[key]; drawSantaSleigh(s.x,s.y,1);
      if (holidayCheer>0) {
        ctx.fillStyle='#ffe39a'; ctx.font='bold 19px sans-serif'; ctx.textAlign='center';
        ctx.fillText('HO HO HO!',s.x,s.y-38);
      }
    }
  }
