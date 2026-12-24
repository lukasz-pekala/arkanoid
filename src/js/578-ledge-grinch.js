  // Seconds relative to release, torso offset, tilt, upper arm, forearm and wrist (degrees).
  const throwPoses = [
    [-1.2, 0, 0, 0,  18,-47,-30],
    [-.94,-4, 6,-6,  32,-33,-18],
    [-.55, 6,-3, 5,   0,-77,-76],
    [-.34, 8,-4, 7,  -5,-86,-96],
    [-.19, 3,-2, 2,   12,-66,-81],
    [-.08,-4, 2,-6,  28,  1,  0],
    [   0,-8, 6,-10, 39, 62,128],
    [ .10,-9, 8,-11, 57,106,135],
    [ .25,-5, 5,-6,  54, 91,108],
    [ .49, 2,-1, 2,  18,-25,  2],
    [ .62, 0, 0, 0,  18,-47,-30]
  ];
  function grinchHand(timer, recovery, clock=0, still=false) {
    const t = recovery>0 ? .62-recovery : Math.max(-1.2,-timer);
    const i = throwPoses.findIndex(row=>row[0]>=t);
    const a=throwPoses[Math.max(0,i-1)], b=throwPoses[i];
    const prev=throwPoses[Math.max(0,i-2)], next=throwPoses[Math.min(i+1,throwPoses.length-1)];
    // Cubic interpolation keeps angular velocity continuous through release.
    function sample(k) {
      if (!i) return a[k];
      const dt=b[0]-a[0], u=(t-a[0])/dt;
      const m=i===1?0:(b[k]-prev[k])/(b[0]-prev[0]);
      const n=b===next?0:(next[k]-a[k])/(next[0]-a[0]);
      return a[k]+(b[k]-a[k])*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*m-u*n);
    }
    const idle=still?0:clamp((Math.abs(t)-.25)*3,0,1)*clamp((timer-1.2)*3,0,1);
    const rad=Math.PI/180;
    const dx=still?0:sample(1)+idle*2*Math.sin(clock*3);
    const dy=still?0:sample(2)+idle*1.7*Math.sin(clock*4);
    const tilt=still?0:sample(3)*rad;
    const upper=(still?39:sample(4))*rad, lower=(still?62:sample(5))*rad;
    const wrist=(still?105:sample(6)+idle*6*Math.sin(clock*4))*rad;
    const sx=24+dx, sy=-10+dy;
    const ex=sx+33*Math.cos(upper), ey=sy+33*Math.sin(upper);
    return {dx,dy,tilt,sx,sy,ex,ey,wrist,
      x:ex+36*Math.cos(lower), y:ey+36*Math.sin(lower)};
  }

  function drawLedgeGrinch(b, foreground, defeat=null) {
    ctx.save();
    ctx.translate(b.x+b.w/2,b.y+b.h);
    ctx.lineJoin='round'; ctx.lineCap='round';
    const ink='#192314', fur='#9ddb25', dark='#589a18';
    function paint(d,fill,stroke=ink,width=1.6) {
      const path=new Path2D(d);
      if(fill){ ctx.fillStyle=fill; ctx.fill(path); }
      if(stroke){ ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(path); }
    }
    function dot(x,y,r,color) {
      ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    }
    function drawCap() {
      paint('M-28 -50 Q-3 -94 35 -77 Q49 -70 51 -48 L36 -60 Q25 -64 23 -50Z','#e41b33');
      paint('M-16 -57 Q3 -81 30 -75 Q10 -74 -6 -59Z','#ff5142',null);
      paint('M-30 -47 Q-34 -56 -26 -57 Q-9 -66 12 -60 Q27 -60 30 -48 Q32 -40 24 -42 Q0 -54 -25 -44 Q-29 -42 -30 -47Z','#fff9ec');
      dot(51,-47,9,ink); dot(51,-47,7.5,'#fff9ec');
    }
    const fallen=defeat!==null;
    if (fallen && foreground) {
      // The cap keeps moving independently after the head drops.
      const u=clamp((defeat-.05)/.91,0,1);
      ctx.translate(89*u,-55-60*u+158*u*u);
      ctx.rotate(-u*4.8);
      ctx.scale(1-.48*u,1-.48*u);
      ctx.translate(0,55);
      drawCap();
      ctx.restore();
      return;
    }
    const pose=grinchHand(b.bossAttackTimer,b.recovery,levelTime,reduceMotion);
    if(foreground) {
      // Fingers curl over the edge only while there is a brick to hold.
      if(bricks.some(c=>c.alive && c!==b && c.y===b.y+b.h && c.x===b.x)) {
        paint('M-34 2 Q-34 -12 -22 -8 Q-9 -9 -10 6 L-15 2 L-15 9 L-21 1 L-22 8 L-27 0 L-31 6 Z',fur);
      }
      const {sx,sy,ex,ey,x,y,wrist}=pose;
      const arm='M'+sx+' '+sy+' L'+ex+' '+ey+' L'+(x-.19*(x-ex))+' '+(y-.19*(y-ey));
      paint(arm,null,ink,17); paint(arm,null,'#d51832',14);
      ctx.translate(0,-3); paint(arm,null,'#ff453d',4); ctx.translate(0,3);
      ctx.translate(x,y);
      const cuff=Math.atan2(y-ey,x-ex);
      ctx.rotate(cuff);
      paint('M-17 -9 Q-10 -14 -7 -8 L-6 7 Q-11 13 -17 9 Q-21 6 -17 2 Q-22 -4 -17 -9Z','#fffbea');
      ctx.rotate(wrist-cuff);
      const gripping=b.bossAttackTimer<1.1;
      if(!gripping) paint('M-8 -5 L0 -7 Q7 -14 11 -10 L6 -5 Q17 -6 22 0 L10 -1 Q21 3 19 9 L7 4 Q14 11 11 15 L1 6 L-8 5Z',fur);
      if(gripping) {
        ctx.save();
        ctx.translate(9,1);
        ctx.rotate(-Math.PI/2);
        ctx.shadowColor='#27dcff'; ctx.shadowBlur=14;
        const size=Math.min(1,(1.1-b.bossAttackTimer)*3);
        ctx.scale(size,size);
        paint('M0 -13 L6 -5 L0 33 L-6 -5Z','#32caff','#fff');
        paint('M0 -13 L-2 -4 L0 33 M-6 -5 L-2 -4 L6 -5',null,'#fff',1);
        ctx.restore();
        paint('M-8 -6 Q2 -12 9 -6 L12 -2 L10 5 Q6 10 -7 6Z',fur);
        paint('M4 -6 L4 0 M8 -5 L8 0 M-1 5 Q1 -2 8 2',null,dark,1.3);
      }
    } else {
      paint('M-36 0 Q-31 -26 0 -25 Q33 -26 38 0Z','#bf1632');
      const {damage,warning,recoil,blink,gaze}=winterBossPose(b,levelTime,ball.x,reduceMotion);
      if (fallen) {
        ctx.rotate(.13*Math.sin(defeat*23));
      } else {
        ctx.translate(pose.dx,pose.dy-4*recoil);
        ctx.scale(1,1-.13*recoil);
        ctx.rotate(pose.tilt);
      }
      paint('M-26 -45 Q-22 -62 5 -56 Q26 -54 27 -36 L36 -40 L33 -32 L42 -34 Q37 -21 24 -17 Q-4 5 -28 -17 L-40 -25 L-34 -25 L-42 -35 L-30 -32 L-35 -40 L-25 -36Z',dark);
      paint('M-23 -46 Q2 -58 23 -43 L26 -30 L35 -32 Q26 -14 0 -9 Q-18 -9 -34 -29 L-23 -27Z',[fur,'#bfd64a','#edb540'][damage],null);
      for(const side of [-1,1]) {
        ctx.save(); ctx.scale(side,1);
        if (fallen) {
          holidayOval(12,-34,8,7,'#fff6bb');
          dot(11,-34,2.1,ink);
          paint('M4 -43 Q11 -50 21 -44',null,ink,2.5);
          ctx.restore();
          continue;
        }
        if (blink) {
          paint('M3 -32 Q12 -29 20 -36',null,ink,2);
        } else {
          paint('M3 -32 L20 -40 Q18 -24 3 -32Z',warning?'#bffaff':'#ffe153');
          const pupil=10+side*gaze*.65;
          dot(pupil,-33,2.7,'#b82f16'); dot(pupil,-33,1.5,ink);
        }
        paint('M1 -32 Q6 -40 26 -43 L21 -40 L27 -41 Q15 -36 2 -30Z',ink);
        ctx.restore();
      }
      paint('M-6 -28 Q0 -31 5 -28 Q0 -22 -6 -28Z','#315217');
      if (fallen) holidayOval(0,-18,5,6,ink);
      else if (warning===2 || recoil>.25) holidayOval(0,-18,6,3,ink);
      else if (damage===2) paint('M-18 -17 Q0 -24 18 -17',null,ink,2);
      else paint('M-26 -26 Q-3 -5 26 -29 Q2 -1 -26 -26Z','#fff8be');
      if (!fallen) paint('M-29 -24 Q-26 -29 -20 -25 M21 -28 Q26 -32 29 -26',null,ink);
      if (!fallen) drawCap();
    }
    ctx.restore();
  }

  // The collision target is already gone. Use the existing, pause-aware bell timer.
  function drawGrinchDefeat(b) {
    const t=1.6-b.victoryLife;
    if (t>=.98) return;
    const x=b.x+b.w/2, y=b.y+b.h;
    const fall=clamp((t-.42)/.44,0,1);
    const lift=9*Math.sin(Math.PI*Math.min(1,t/.42));
    ctx.save();
    ctx.beginPath(); ctx.rect(0,0,W,y+2); ctx.clip();
    ctx.save();
    ctx.translate(x,y);
    ctx.translate(5*Math.sin(t*32)*(1-fall)-19*fall,78*fall*fall-lift);
    ctx.rotate(-.43*fall);
    ctx.translate(-x,-y);
    drawLedgeGrinch(b,false,t);
    ctx.restore();
    // Two empty hands flail, then disappear below the parapet.
    for(const side of [-1,1]) {
      ctx.save();
      ctx.translate(x+side*25,y-7-lift+83*fall*fall);
      ctx.scale(side,1);
      ctx.rotate(-.65+.43*Math.sin(24*t+side));
      ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(20,8,37,-9);
      ctx.strokeStyle='#291729'; ctx.lineWidth=15; ctx.stroke();
      ctx.strokeStyle='#e72837'; ctx.lineWidth=12; ctx.stroke();
      holidayOval(36,-9,8,8,'#fff8e4');
      ctx.translate(44,-15);
      ctx.fillStyle='#9ddb25'; ctx.strokeStyle='#233515'; ctx.lineWidth=1.5;
      const fingers=new Path2D('M-8 -3 Q-12 -19 -7 -16 L-3 -8 Q1 -26 4 -19 L4 -8 Q15 -20 12 -12 L8 -4 Q22 -9 16 -3 L4 5 L-3 6Z');
      ctx.fill(fingers); ctx.stroke(fingers);
      ctx.restore();
    }
    drawLedgeGrinch(b,true,t);
    ctx.restore();
    // Keep a visible snow line even if the supporting bricks were already cleared.
    ctx.save();
    ctx.globalAlpha=Math.min(1,t*20,(.98-t)*5);
    for(let i=-12;i<=12;i++){
      const radius=4+5*Math.cos(i*.12);
      holidayOval(x+i*7,y+3,radius+2,radius*.65,'#83cef4');
      holidayOval(x+i*7,y+Math.sin(i*2)*2,radius+2,radius*.62,'#efffff');
    }
    ctx.restore();
    // Stars orbit the stunned head, then burst into a spray of snow.
    ctx.save();
    for(let i=0;i<3 && t<.69;i++) {
      const a=i*2*Math.PI/3+t*10;
      ctx.save(); ctx.translate(x+42*Math.cos(a),y-69+9*Math.sin(a)-lift);
      ctx.rotate(a); ctx.shadowBlur=8; ctx.shadowColor='#ffad17';
      ctx.fillStyle='#ffdc42'; ctx.strokeStyle='#fff7bd'; ctx.lineWidth=1;
      ctx.beginPath();
      for(let j=0;j<10;j++){
        const r=(j%2?4:9)*Math.min(1,t*14,(.69-t)*7);
        ctx.lineTo(r*Math.cos(j*Math.PI/5),r*Math.sin(j*Math.PI/5));
      }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if(t>.68) {
      const u=(t-.68)/.30;
      ctx.globalAlpha=1-u;
      for(let i=0;i<28;i++){
        const dx=Math.sin(9*i)*u*85, dy=(26+i%7*4)*4*u*(1-u);
        holidayOval(x+dx,y-dy,2+i%4,2+i%4,i%2?'#fff':'#9aeaff');
      }
    }
    ctx.restore();
  }
