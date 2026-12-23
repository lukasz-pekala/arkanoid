  // Holiday scenery and effects. All scenery is drawn behind the playfield.
  const HOLIDAY_SKIES = [
    ['#07152e','#174564','#42bda8','#ffce83'],
    ['#27132f','#754057','#f59b77','#ffd18a'],
    ['#081a39','#235687','#76e4ec','#a8e8ff'],
    ['#142817','#345b35','#a5df68','#ffb46f'],
    ['#18123d','#42478b','#b494ff','#ffe099']
  ];
  function holidaySky() { return HOLIDAY_SKIES[Math.max(0, Math.min(4, level-1))]; }
  function drawHolidayLandscape() {
    const [top, horizon, aurora, warm] = holidaySky();
    const t = reduceMotion ? 0 : performance.now()/1000;
    ctx.save();
    const sky = ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,top); sky.addColorStop(.65,horizon); sky.addColorStop(1,top);
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    // Stars remain fixed as the aurora moves across the sky.
    ctx.fillStyle='#e2f5ff';
    for (let i=0;i<75;i++) {
      const x=(i*173.37)%W, y=(i*79.73)%(H*.52);
      ctx.globalAlpha=.35+(i%5)*.11;
      ctx.beginPath(); ctx.arc(x,y,.6+(i%3)*.35,0,Math.PI*2); ctx.fill();
    }
    const total = bricks.length || 1;
    const progress = 1-bricks.filter(b=>b.alive).length/total;
    // Curved luminous curtains, with fine vertical strands.
    for (let band=0;band<3;band++) {
      const ridge=x=>H*(.12+band*.065)+Math.sin(x/W*7+t*.18+band*1.6)*H*.055
        +Math.sin(x/W*15+band)*H*.015;
      const glow=ctx.createLinearGradient(0,H*(.08+band*.065),0,H*(.34+band*.065));
      glow.addColorStop(0,'transparent'); glow.addColorStop(.45,aurora); glow.addColorStop(1,'transparent');
      ctx.globalAlpha=.22+progress*.18;
      ctx.fillStyle=glow; ctx.beginPath();
      for (let i=0;i<=60;i++) {
        const x=W*i/60, y=ridge(x);
        if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      for (let i=60;i>=0;i--) ctx.lineTo(W*i/60,ridge(W*i/60)+H*.13);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle=aurora; ctx.lineWidth=1;
      ctx.globalAlpha=.045+progress*.04;
      ctx.beginPath();
      for (let i=0;i<70;i++) {
        const x=W*i/69, y=ridge(x);
        ctx.moveTo(x,y+3); ctx.lineTo(x-3,y+H*.09);
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
    for (let layer=0;layer<3;layer++) {
      const base=H*(.46+layer*.15);
      const shift=reduceMotion ? 0 : Math.sin(t*.12)*(4+layer*7);
      const points=[];
      for (let i=-3;i<=Math.ceil(W/62)+3;i++) {
        const x=i*62+shift;
        const peak=.5+.24*Math.sin(i*1.26+layer*2.1)+.19*Math.sin(i*.61+layer*1.3)+.07*Math.cos(i*2.8);
        points.push([x,base-peak*H*(.14+layer*.035)]);
      }
      ctx.fillStyle=['#203851','#294962','#38607a'][layer];
      ctx.beginPath(); ctx.moveTo(points[0][0],H);
      for (const [x,y] of points) ctx.lineTo(x,y);
      ctx.lineTo(points[points.length-1][0],H); ctx.closePath(); ctx.fill();
      for (let i=1;i<points.length-1;i++) {
        const [x,y]=points[i], [nx,ny]=points[i+1];
        if (y<points[i-1][1] && y<ny) {
          ctx.fillStyle='rgba(12,31,51,.23)';
          ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(nx,ny);
          ctx.lineTo(x+31,base+H*.04); ctx.closePath(); ctx.fill();
          ctx.fillStyle=['#7996aa','#91afc0','#b1cbd9'][layer];
          ctx.beginPath(); ctx.moveTo(x,y);
          ctx.lineTo(x-30,y+(points[i-1][1]-y)*.55); ctx.lineTo(x-12,y+13+layer*2);
          ctx.lineTo(x-2,y+9); ctx.lineTo(x+10,y+17); ctx.lineTo(x+30,y+(ny-y)*.5);
          ctx.closePath(); ctx.fill();
        }
      }
    }
    drawHolidayElves(t,warm);
    drawHolidayLights(t,warm,aurora);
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
