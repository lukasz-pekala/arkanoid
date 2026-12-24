  // Holiday scenery and effects. All scenery is drawn behind the playfield.
  const HOLIDAY_SKIES = [
    ['#07152e','#174564','#42bda8','#ffce83'],
    ['#27132f','#754057','#f59b77','#ffd18a'],
    ['#081a39','#235687','#76e4ec','#a8e8ff'],
    ['#142817','#345b35','#a5df68','#ffb46f'],
    ['#18123d','#42478b','#b494ff','#ffe099'],
    ['#090e31','#345886','#65decf','#ffe1b3']
  ];
  function holidaySky() { return HOLIDAY_SKIES[sceneMode==='spaceship' ? 5 : clamp(level-1,0,4)]; }
  // Paint the detailed scenery once per chapter and pixel density. The sky,
  // weather and lights stay live. Coordinates use the 900 x 620 game space.
  let winterSet;
  function winterLandscape(chapter) {
    if (winterSet?.chapter === chapter && winterSet.dpr === DPR) return winterSet;
    const layer = document.createElement('canvas');
    layer.width = Math.ceil(940*DPR);
    layer.height = Math.ceil(H*DPR);
    const c = layer.getContext('2d');
    c.setTransform(DPR,0,0,DPR,20*DPR,0);
    c.lineJoin = c.lineCap = 'round';
    const path = (d,fill,edge,width=1) => {
      const shape = new Path2D(d);
      if (fill) { c.fillStyle=fill; c.fill(shape); }
      if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(shape); }
    };
    const rect = (x,y,w,h,color) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
    const dot = (x,y,r,color) => {
      c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
    };
    const shade = (top,bottom,a,b) => {
      const g=c.createLinearGradient(0,top,0,bottom);
      g.addColorStop(0,a); g.addColorStop(1,b); return g;
    };
    const place = (x,y,scale,draw,flip=false) => {
      c.save(); c.translate(x,y); c.scale(flip?-scale:scale,scale); draw(); c.restore();
    };
    const [far,near,snow,night] = [
      ['#345e76','#164354','#71a6b3','#0b2338'],
      ['#925066','#623349','#dc9390','#301931'],
      ['#4475a0','#1b527e','#80cbe3','#102849'],
      ['#356059','#173d39','#7eaa88','#081e28'],
      ['#594c92','#332f6b','#ad9dd9','#181440'],
      ['#334b85','#243566','#80acd9','#101935']
    ][chapter-1];
    const gold='#dda458', ice='#b0dadc';
    function fir() {
      rect(-3,-74,6,74,night);
      for (let i=0;i<4;i++) {
        const y=-111+i*21, w=15+6*i;
        path(`M0 ${y} Q${w/2} ${y+28} ${w} ${y+39} L${w*.45} ${y+36} L${w*.7} ${y+42} Q0 ${y+48} ${-w} ${y+39} Q-8 ${y+21} 0 ${y}`,night);
        path(`M0 ${y} L${-w} ${y+39} l${w*.45} -9 1 4 ${w*.28} -12 3 3z`,snow+'85');
      }
    }
    function house(bakery) {
      const wall=bakery?'#813848':'#20435a', roof=bakery?'#9b4e45':'#943948';
      rect(-59,-92,118,92,wall);
      for(let i=0;i<10;i++) rect(-59,-83+i*9,118,2,night+'55');
      path('M-71 -81 L0 -149 71 -81Z',roof,night,5);
      path('M-72 -83 L0 -151 72 -83',null,bakery?'#ffd3b9':ice,9);
      if (bakery) {
        for(let i=-5;i<=5;i++) dot(i*12,-138+Math.abs(i)*11,6,'#ffd3b9');
        for(let i=-3;i<=3;i++) dot(i*13,-123+Math.abs(i)*10,4,i%2?gold:'#db707a');
      }
      dot(0,-107,13,night); dot(0,-107,9,gold);
      rect(-1,-117,2,20,wall); rect(-10,-108,20,2,wall);
      for (let x of [-47,-12,23]) {
        rect(x-3,-70,30,43,night);
        rect(x,-67,24,36,shade(-67,-31,'#ffb553','#bd5937'));
        rect(x+11,-67,2,36,wall); rect(x,-51,24,3,wall);
        rect(x-4,-30,32,4,snow);
      }
    }
    if (chapter===6) {
      // The final flight takes place above the clouds.
      for (let row=0; row<3; row++) {
        const y=537+row*38;
        const cloud=shade(y-84,y,[snow,far,near][row],night);
        for(let i=0;i<30;i++) dot(i*36-44,y,43+Math.sin(i*1.72+row)*17+17*Math.cos(i*.29),cloud);
        rect(-20,y,940,90,night);
      }
      winterSet={chapter,dpr:DPR,layer};
      return winterSet;
    }
    // A distant ridge, with a second, densely wooded shoreline.
    for(let i=0;i<10;i++){
      const x=i*106-32, y=302+51*Math.sin(2.4*i+chapter)+(chapter===5 ? 63 : 0);
      place(x,y,1,()=>{
        path('M-151 184 L-51 49 -38 45 0 0 55 58 76 63 171 184Z',far);
        path('M0 0 L55 58 76 63 171 184 4 137 19 96Z',near+'85');
        path('M-51 49 L-38 45 0 0 44 47 12 30 16 41 -6 22 -21 44 -22 34Z',snow+'99');
      });
    }
    rect(-20,410,940,210,night);
    for(let i=0;i<74;i++) {
      const x=i*13-25+6*Math.cos(i*17);
      const height=.23+.31*Math.sin(i*57)**2+.36*Math.cos(i*.18)**2;
      place(x,433,height,fir,i%3===0);
    }
    path('M-20 406 Q215 461 440 424 T920 414 V620 H-20Z',shade(410,565,far,night));
    if(chapter===1) {
      // The loading platform and parcel conveyor.
      for(let x of [217,346,538,668]) place(x,433,.68+.13*Math.cos(x),()=>house(false));
      for(let x of [73,813]) place(x,455,1.36,()=>house(false));
      rect(-20,455,940,28,night);
      rect(-20,455,940,4,snow);
      for(let i=0;i<40;i++) dot(i*24,470,7,far);
      for(let x of [31,870]) place(x,503,1.5,fir);
      for(let i=0;i<18;i++) rect(i*56,482,6,23,night);
    } else if(chapter===2) {
      // Frosted gingerbread rooftops, striped canes and a brick oven.
      for(let i=0;i<8;i++) place(130*i,458,1+.29*Math.cos(i*2),()=>house(true));
      place(174,444,1,()=>{
        rect(-41,-219,82,219,'#733142');
        for(let j=0;j<13;j++) for(let i=0;i<3;i++)
          rect(-39+i*26,-215+16*j,24,14,(i+j)%3?'#a35149':'#894042');
        rect(-51,-225,102,24,'#783045');
        path('M-53 -218 Q-47 -239 -19 -230 Q10 -241 52 -226 L52 -213 Q35 -221 32 -201 Q25 -192 21 -215 L-15 -216 Q-26 -182 -31 -213Z','#f4caba');
        path('M-33 0 V-49 A33 33 0 0 1 33 -49 V0Z',night,gold,5);
        path('M-24 0 Q-34 -21 -16 -39 L-12 -17 1 -52 Q25 -29 23 0Z',shade(-49,0,'#cf4f44','#ffb54d'));
      });
      for(let x of [48,830]) place(x,488,1,()=>{
        path('M0 0 V-128 C0 -183 68 -181 68 -131',null,'#f4caba',18);
        c.setLineDash([12,13]);
        path('M0 0 V-128 C0 -183 68 -181 68 -131',null,'#bc4055',18);
      },x>450);
      path('M-20 433 Q145 484 420 450 T920 444 V620 H-20Z',shade(440,550,snow,night));
    } else if(chapter===3) {
      // Ice floes and faceted spires reflected in a frozen lake.
      for(let side of [0,900]) place(side,427,1,()=>{
        for(let i=0;i<6;i++) place(45*i,0,1.65-i*.19,()=>{
          path('M-34 0 L-24 -104 1 -136 23 -99 35 0Z',shade(-135,0,snow,near));
          path('M1 -136 L23 -99 35 0 6 0Z','#20416a99');
          path('M-24 -104 L1 -136 6 0 -3 -88Z','#b6ecfb80');
        });
      },side===900);
      rect(-20,426,940,194,shade(426,570,'#4988b0',night));
      for(let i=0;i<95;i++) rect(i*131%950-25,428+i*47%103,10+i%6*11,1.3,ice+'49');
      for(let side of [0,900]) place(side,0,1,()=>{
        for(let offset of [0,15]) place(offset,0,1,()=>path('M20 567 Q451 474 413 429',null,ice+'69',2));
      },side===900);
      for(let x of [126,734]) place(x,453,.84,()=>{
        path('M-54 -38 V-68 Q-47 -76 -30 -65 L-19 -41Z',near,gold,2);
        path('M-72 -63 Q-39 -26 59 -39 L44 -13 -50 -13Z','#723458',gold,3);
        path('M-72 -63 Q-39 -26 59 -39',null,ice,5);
        for(const x of [-23,-4,15]) dot(x,-25,2.4,gold);
        path('M-69 -4 H48 Q69 -4 67 -24 M-38 -13 V-4 M26 -13 V-4',null,gold,4);
      },x>450);
    } else if(chapter===4) {
      // Crooked watchtowers and a suspended bridge over the ravine.
      for(let x of [120,735]) place(x,455,x<450?.83:1.13,()=>{
        path('M-81 19 L-49 -131 -19 -155 -37 -163 -16 -222 44 -222 38 -146 72 -137 55 -105 93 23Z',night);
        path('M-56 -210 Q-3 -254 48 -298 L28 -262 72 -211 18 -224Z',near,snow,3);
        path('M37 -285 L37 -331 Q3 -311 -31 -333 L-8 -299 37 -321',night);
        for(let i=0;i<3;i++) for(let j=0;j<2;j++)
          place(-15+i*24,-185+j*68,1,()=>path('M0 0 L13 -6 9 25 0 23Z','#b3cc4e'));
      },x<450);
      for(let y of [345,380]) path(`M120 ${y} Q450 ${y+130} 735 ${y-15}`,null,night,6);
      for(let i=0;i<26;i++){
        const u=i/25;
        rect(120+660*u-45*u*u,345+260*u*(1-u)-15*u*u,5,36,night);
      }
      for(let x of [18,885]) place(x,493,1.87,fir);
    } else {
      // Paired bell towers and a gilded arch on the polar road.
      for(let i=0;i<9;i++) rect(300-i*16,433+i*11,300+i*32,7,snow+'6b');
      for(let r of [242,225,199]) path(`M${450-r} 440 V371 A${r} ${r} 0 0 1 ${450+r} 371 V440`,null,r===225?near:gold,r===225?40:4);
      for(let x of [213,687]) place(x,452,1,()=>{
        rect(-44,-232,88,232,night);
        rect(-33,-232,66,232,near);
        path('M-58 -222 L0 -344 58 -222Z',far,gold,4);
        path('M0 -344 L0 -222 58 -222Z',near);
        for(let y of [-230,-124,-41,-8]) rect(-52,y,104,8,gold);
        path('M-28 -133 V-180 A28 28 0 0 1 28 -180 V-133Z',night);
        dot(0,-140,7,gold);
        path('M-23 -142 Q-14 -149 -15 -166 A15 15 0 0 1 15 -166 Q14 -149 23 -142Z',shade(-177,-142,'#ffe293','#aa5c39'));
        rect(-24,-146,48,4,gold);
        path('M0 -101 L14 -72 0 -49 -14 -72Z',snow);
        path('M0 -364 L5 -347 19 -343 5 -339 0 -322 -5 -339 -19 -343 -5 -347Z','#ffde86');
      });
      for(let x of [20,87,811,880]) place(x,480,1.5+.45*Math.sin(x),fir);
    }
    // Keep contrast low behind the ball and give the paddle a quiet backdrop.
    rect(-20,0,940,H,shade(185,500,'#08132a20','#08132a54'));
    rect(-20,475,940,145,shade(475,580,'#07122600','#071226cd'));
    winterSet={chapter,dpr:DPR,layer};
    return winterSet;
  }
  function drawWinterMotion(chapter,t,progress) {
    ctx.save();
    if (chapter===1) {
      for(let i=0;i<9;i++){
        const x=(i*111+t*21)%999-48;
        ctx.globalAlpha=.72;
        drawGift(x,442,12,GIFT_PALETTE[i%GIFT_PALETTE.length][0]);
      }
    } else if (chapter===2) {
      for(let i=0;i<10;i++) {
        const a=(t*.22+i*.1)%1;
        ctx.globalAlpha=.26*(1-a);
        ctx.fillStyle='#ffdec5';
        ctx.beginPath(); ctx.arc(174+a*65+Math.sin(9*a)*12,211-a*160,9+a*23,0,Math.PI*2); ctx.fill();
      }
    } else if (chapter===3) {
      ctx.fillStyle='#b8f5ff';
      for(let i=0;i<21;i++){
        ctx.globalAlpha=.12+.09*Math.sin(t*1.6+i*7);
        ctx.fillRect(394+Math.sin(i*9+t)*47,429+4*i,28+i*2,1.5);
      }
    } else if (chapter===4) {
      for(let i=0;i<8;i++){
        const x=(i*163+t*20)%1304-202;
        const y=451+Math.sin(i*47+t*.48)*23;
        ctx.save(); ctx.translate(x,y); ctx.scale(1,.24);
        const mist=ctx.createRadialGradient(0,0,0,0,0,202);
        mist.addColorStop(0,'#86d87742'); mist.addColorStop(1,'#86d87700');
        ctx.fillStyle=mist; ctx.fillRect(-202,-202,404,404); ctx.restore();
      }
    } else if (chapter===5) {
      ctx.strokeStyle='#ffda8b'; ctx.lineWidth=2;
      ctx.globalAlpha=.25+.55*progress;
      for(let i=0;i<31;i++){
        const a=Math.PI*(i/30+1), x=450+222*Math.cos(a), y=371+222*Math.sin(a);
        const r=3+Math.sin(i-t*2);
        ctx.beginPath(); ctx.moveTo(x-r,y); ctx.lineTo(x+r,y);
        ctx.moveTo(x,y-r); ctx.lineTo(x,y+r); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawHolidayLandscape() {
    const chapter = sceneMode==='spaceship' ? 6 : clamp(level,1,5);
    const [top, horizon, aurora, warm] = holidaySky();
    const t = reduceMotion ? 0 : performance.now()/1000;
    ctx.save();
    const sky = ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,top); sky.addColorStop(.65,horizon); sky.addColorStop(1,top);
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    const progress = 1-bricks.filter(b=>b.alive).length/(bricks.length||1);
    const [mx,my,r]=[[758,177,47],[703,192,72],[450,161,53],[178,139,83],[450,269,68],[697,156,76]][chapter-1];
    const glow=ctx.createRadialGradient(mx,my,0,mx,my,r*2.7);
    glow.addColorStop(0,aurora+'90'); glow.addColorStop(1,aurora+'00');
    ctx.fillStyle=glow; ctx.fillRect(0,0,W,H);
    ctx.fillStyle=aurora+'77';
    ctx.beginPath(); ctx.arc(mx,my,r,0,2*Math.PI); ctx.fill();
    ctx.fillStyle='#e2f5ff';
    for (let i=0;i<90;i++) {
      const x=(i*173.37)%W, y=(i*79.73)%(H*.52);
      ctx.globalAlpha=.35+(i%5)*.11;
      ctx.beginPath(); ctx.arc(x,y,.6+(i%3)*.35,0,Math.PI*2); ctx.fill();
    }
    if (chapter!==2 && chapter!==4) {
      // The ribbons run behind the peaks, in the gaps left by the bricks.
      for(let band=0;band<2;band++) {
        const g=ctx.createLinearGradient(0,50,0,340);
        g.addColorStop(0,aurora+'00'); g.addColorStop(.65,band ? aurora : '#57e4c9'); g.addColorStop(1,aurora+'00');
        ctx.fillStyle=g; ctx.globalAlpha=.22+progress*.13;
        const ridge=x=>180+band*51+49*Math.sin(x*.009+t*.2+band*3)+17*Math.cos(x*.023+t*.3);
        ctx.beginPath(); ctx.moveTo(0,25);
        for(let x=0;x<=W;x+=6){
          ctx.lineTo(x,ridge(x));
        }
        ctx.lineTo(W,25); ctx.fill();
        ctx.strokeStyle=band ? aurora : '#57e4c9';
        ctx.lineWidth=1.5; ctx.globalAlpha=.095;
        ctx.beginPath();
        for(let x=0;x<W;x+=4) {
          const y=ridge(x);
          ctx.moveTo(x,y); ctx.lineTo(x+7,y-50-35*Math.sin(x*31));
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
    const {layer}=winterLandscape(chapter);
    ctx.save();
    ctx.translate(9*Math.sin(t*.13),chapter===6 ? 6+6*Math.sin(t*.4) : 0);
    ctx.drawImage(layer,-20,0,940,H);
    drawWinterMotion(chapter,t,progress);
    ctx.restore();
    if(chapter!==6) drawHolidayLights(t,warm,aurora);
    ctx.restore();
  }
  function drawHolidayElves(t,warm) {
    // Small spectators at the outer edges, behind the bricks and paddles.
    for (const side of [-1,1]) {
      const x=side<0 ? 14 : W-14, y=H*.72+Math.sin(t*1.8+side)*2;
      ctx.save(); ctx.translate(x,y);
      ctx.fillStyle='#26795b'; ctx.beginPath(); ctx.ellipse(0,12,10,14,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#e6ac87'; ctx.beginPath(); ctx.arc(0,0,8,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#56a66b'; ctx.beginPath(); ctx.moveTo(-10,-5); ctx.lineTo(side*4,-19);
      ctx.lineTo(10,-5); ctx.closePath(); ctx.fill();
      ctx.fillStyle=warm; ctx.beginPath(); ctx.arc(side*4,-19,2.5,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#293038'; ctx.fillRect(-4,-1,2,2); ctx.fillRect(2,-1,2,2);
      ctx.strokeStyle='#804e43'; ctx.beginPath(); ctx.arc(0,1,3,0,Math.PI); ctx.stroke();
      ctx.restore();
    }
  }
  function drawHolidayLights(t,warm,cool) {
    const strength=comboTimer>0 ? Math.min(1,combo/10) : 0;
    ctx.strokeStyle='#637b84'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(0,10); ctx.quadraticCurveTo(W/2,36,W,10); ctx.stroke();
    for (let i=0;i<18;i++) {
      const u=(i+.5)/18, x=W*u, y=10+52*u*(1-u);
      const pulse=reduceMotion || reduceFlash ? .7 : .65+.35*Math.sin(t*(2+strength*3)+i*1.7);
      ctx.save(); ctx.globalAlpha=Math.max(.35,pulse);
      ctx.fillStyle=i%2 ? warm : cool;
      ctx.shadowColor=ctx.fillStyle; ctx.shadowBlur=3+strength*16;
      if (strength>0) {
        ctx.globalAlpha=strength*.35;
        ctx.beginPath(); ctx.arc(x,y+3,5+strength*5,0,Math.PI*2); ctx.fill();
        ctx.globalAlpha=Math.max(.35,pulse);
      }
      ctx.beginPath(); ctx.ellipse(x,y+3,2.5+strength,3.8,0,0,Math.PI*2); ctx.fill(); ctx.restore();
    }
  }
  function drawHolidayIceCracks(b) {
    if (!b.frozen) return;
    const age=b.holidayCrackAt == null ? 1 : (performance.now()-b.holidayCrackAt)/450;
    const pulse=reduceMotion ? 0 : Math.max(0,1-age);
    ctx.save(); ctx.beginPath(); ctx.rect(b.x+1,b.y+1,b.w-2,b.h-2); ctx.clip();
    ctx.strokeStyle='rgba(220,250,255,'+(.45+pulse*.5)+')'; ctx.lineWidth=1+pulse;
    const n=b.maxHp>0 ? Math.min(4,1+Math.ceil((1-b.hp/b.maxHp)*3)) : 1;
    for (let i=0;i<n;i++) {
      const x=b.x+b.w*(.2+i*.19), y=b.y+b.h*.52;
      ctx.beginPath(); ctx.moveTo(x-4,b.y); ctx.lineTo(x+2,y); ctx.lineTo(x-3,b.y+b.h);
      ctx.moveTo(x+2,y); ctx.lineTo(x+8,y-b.h*.22); ctx.stroke();
    }
    ctx.restore();
  }
  function drawHolidayBallTail(b, radius) {
    if (reduceMotion || b.held || !b.launched && b===ball) return;
    const speed=Math.hypot(b.vx,b.vy);
    if (speed<1) return;
    const color=ballStatus.explosiveCharges>0 ? '#ff9b50' : ballStatus.phase>0 ? '#cf8cff' :
      ballStatus.slow>0 ? '#87dfff' : ballStatus.fast>0 ? '#ffcf70' : holidaySky()[2];
    const length=ballStatus.fast>0 ? 38 : 25;
    const x=b.x-b.vx/speed*length, y=b.y-b.vy/speed*length;
    ctx.save();
    const g=ctx.createLinearGradient(x,y,b.x,b.y);
    g.addColorStop(0,'transparent'); g.addColorStop(1,color);
    ctx.strokeStyle=g; ctx.lineWidth=radius*.9; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(b.x,b.y); ctx.stroke();
    ctx.restore();
  }
  function holidayGiftSparkles(x,y) {
    for (const color of ['#ffda78','#8ef4da','#fff3d4']) {
      spawnParticles(x,y,color,{kind:'spark',count:6,life:.65,size:2,
        speedMin:55,speedMax:165,angleMin:Math.PI*1.1,angleMax:Math.PI*1.9,gravity:110});
    }
  }
  function drawHolidayBossArrival() {
    if (reduceMotion || !sectorCard || !sectorCard.boss) return;
    const p=1-sectorCard.life/sectorCard.maxLife;
    const scale=Math.min(1,p*5,(1-p)*4);
    if (scale<=0) return;
    ctx.save(); ctx.globalAlpha=scale;
    const w=150*scale, h=45*scale, y=H/2-42-h;
    ctx.strokeStyle='#a5ed79'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(W/2,y+h*.55,w*.65,h*.7,0,0,Math.PI*2); ctx.stroke();
    drawHolidayBossFace({x:W/2-w/2,y,w,h});
    ctx.restore();
  }
