  // Grinch's aimed ice darts exist only during the holiday boss fight.
  const grinchDarts = [];
  function throwGrinchIcicle(b) {
    const key = ACTIVE_KEYS.reduce((best, k) =>
      Math.abs(paddles[k].x + paddles[k].width / 2 - (b.x + b.w / 2)) <
      Math.abs(paddles[best].x + paddles[best].width / 2 - (b.x + b.w / 2)) ? k : best);
    playWinterSound('cast');
    b.recovery = .62;
    const hand = grinchHand(0,b.recovery,0,typeof reduceMotion !== "undefined" && reduceMotion);
    const x = b.x + b.w / 2 + hand.x, y = b.y + b.h + hand.y;
    const targetX = paddles[key].x + paddles[key].width / 2;
    const dx = targetX - x, dy = PADDLE_Y - y;
    const length = Math.hypot(dx, dy) || 1;
    grinchDarts.push({ x:x+dx/length*42, y:y+dy/length*42, originY:y, vx: dx / length * 300, vy: dy / length * 300 });
  }
  function updateGrinchIcicles(dt) {
    for (let i = grinchDarts.length - 1; i >= 0; i--) {
      const d = grinchDarts[i];
      const oldY = d.y;
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (oldY < PADDLE_Y && d.y >= PADDLE_Y) {
        const t = (PADDLE_Y - oldY) / (d.y - oldY);
        const hitX = d.x - d.vx * dt * (1 - t);
        for (const key of ACTIVE_KEYS) {
          const p = paddles[key];
          if (hitX >= p.x - 4 && hitX <= p.x + p.width + 4) {
            playWinterSound('freeze');
            p.status.freeze = Math.max(p.status.freeze, 0.8);
            spawnParticles(hitX, PADDLE_Y, '#83dfff');
            break;
          }
        }
        grinchDarts.splice(i, 1);
      } else if (d.y > H || d.x < -30 || d.x > W + 30) grinchDarts.splice(i, 1);
    }
  }
  function drawGrinchIcicles() {
    ctx.save();
    for (const d of grinchDarts) {
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(Math.atan2(d.vy, d.vx) - Math.PI / 2);
      // The collision point is the tip. Grow the wake only along the path already flown.
      const distance = (d.y-d.originY) * Math.hypot(d.vx,d.vy) / d.vy;
      const length = 50;
      if (distance > length) drawIceWake(distance-length);

      ctx.lineJoin = 'round';
      ctx.shadowColor = '#00bcff'; ctx.shadowBlur = 14;
      const tip=[0,0], left=[-8,-36], right=[8,-36], tail=[0,-50], joint=[-2,-34];
      sleighPolygon([tip,left,tail,right],'#009de8','#f1ffff',2);
      ctx.shadowBlur = 0;
      sleighPolygon([left,tail,joint],'#84f6ff');
      sleighPolygon([tail,right,joint],'#23bfff','#eaffff',1);
      sleighPolygon([left,joint,tip],'#a2f5ff','#fff',1.2);
      sleighPolygon([joint,right,tip],'#1abaff','#deffff',1);
      sleighPolygon([[0,-5],[2,-25],[5,-32]],'#8beaff');
      sleighPolygon([left,[-5,-38],tip],'#fff');
      ctx.restore();
    }
    for (const key of ACTIVE_KEYS) {
      const p = paddles[key];
      if (!holidayActive || p.status.freeze <= 0) continue;
      drawFrozenSleigh(p);
    }
    ctx.restore();
  }

  function drawIceWake(travel) {
    const span = reduceMotion ? 85 : 210;
    ctx.save();
    ctx.translate(0,-46);
    ctx.beginPath(); ctx.rect(-25,-travel,50,travel); ctx.clip();
    const glow = ctx.createLinearGradient(0,0,0,-span);
    glow.addColorStop(0,'#8efaff');
    glow.addColorStop(.24,'rgba(22,183,255,.62)');
    glow.addColorStop(1,'rgba(9,115,255,0)');
    ctx.shadowColor='#00bfff'; ctx.shadowBlur=10;
    sleighPolygon([[-5,0],[0,-span],[5,0]],glow);
    ctx.shadowBlur=0;
    sleighPolygon([[-1.6,0],[0,-span],[1.6,0]],glow);
    // Keep flakes near their emission points as the dart pulls away.
    const spacing=span/64;
    const latest=Math.floor(travel/spacing);
    ctx.lineCap='round';
    for(let i=latest;i>=Math.max(0,latest-63);i--) {
      const age=(travel-i*spacing)/span;
      const x=Math.sin(i*17.37)*(5+age*10);
      const y=-age*span;
      ctx.globalAlpha=Math.min(1, (1-age)*1.7);
      if(i%11 || reduceMotion) {
        ctx.fillStyle=i%3?'#fff':'#74eaff';
        ctx.beginPath(); ctx.arc(x,y,.45+(i%5)*.19,0,Math.PI*2); ctx.fill();
        continue;
      }
      ctx.save(); ctx.translate(x,y); ctx.rotate(i+age*1.5);
      const r=3+i%4;
      ctx.strokeStyle='#eeffff'; ctx.lineWidth=1.1;
      ctx.shadowColor='#20cbff'; ctx.shadowBlur=4;
      ctx.beginPath();
      for(let j=0;j<6;j++) {
        ctx.rotate(Math.PI/3);
        ctx.moveTo(0,0); ctx.lineTo(0,r);
        ctx.moveTo(-r*.27,r*.78); ctx.lineTo(0,r*.52); ctx.lineTo(r*.27,r*.78);
      }
      ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
