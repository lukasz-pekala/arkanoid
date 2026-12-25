  // Read the simulation timer directly so warnings freeze with the game.
  function bossFeedbackState(b) {
    if (!b || !b.alive || !b.isBoss || !(b.maxHp > 0) || b.hp <= 0) return null;
    const health = Math.max(0, Math.min(1, b.hp / b.maxHp));
    const remaining = Number.isFinite(b.bossAttackTimer) ? b.bossAttackTimer : Infinity;
    return {
      damage: health <= 0.25 ? 2 : health <= 0.5 ? 1 : 0,
      warning: remaining > 0 && remaining <= 1.2 ? (remaining <= 0.4 ? 2 : 1) : 0,
      progress: Math.max(0, Math.min(1, 1 - remaining / 1.2))
    };
  }

  function holidayOval(x,y,w,h,color,paint = ctx) {
    paint.fillStyle=color;
    paint.beginPath(); paint.ellipse(x,y,w,h,0,0,Math.PI*2); paint.fill();
  }

  function winterBossPose(b, time, targetX, still) {
    const {damage, warning} = bossFeedbackState(b) || {damage:0, warning:0};
    const age = time - (b.hitAt ?? -Infinity);
    const recoil = still ? 0 : Math.max(0, 1-age/.24);
    const blink = !still && (recoil > .62 || (!warning && time%3.6 > 3.46));
    const gaze = still ? 0 : Math.max(-4, Math.min(4, (targetX-b.x-b.w/2)/65));
    return {damage, warning, recoil, blink, gaze};
  }

  function drawFrostTrail(c) {
    const {x,y} = c.frostOrigin;
    const length = Math.min(65,c.y-y);
    if (length <= 0) return;
    ctx.save();
    const tail=ctx.createLinearGradient(0,c.y-length,0,c.y);
    tail.addColorStop(0,'#71dfff00'); tail.addColorStop(1,'#a8ecffcc');
    ctx.fillStyle=tail;
    ctx.beginPath(); ctx.moveTo(c.x-13,c.y);
    ctx.lineTo(length<65 ? x : c.x,c.y-length); ctx.lineTo(c.x+13,c.y); ctx.fill();
    for(let i=0;i<8;i++){
      const f=(levelTime*2+i/8)%1;
      ctx.globalAlpha=1-f;
      const dx=c.x+Math.sin(i*37)*(13+f*7), dy=c.y-length*f;
      ctx.fillStyle='#beefff';
      ctx.fillRect(dx-2,dy,5,1); ctx.fillRect(dx,dy-2,1,5);
    }
    ctx.restore();
  }

  function drawWinterBossMeter(b) {
    const feedback=bossFeedbackState(b);
    const defeated=!feedback;
    const urgent=feedback?.warning===2;
    const accent=defeated ? '#ffdb76' : urgent ? '#ff8066' : feedback.warning ? '#89eaff'
      : ['#aee679','#ffbd5f','#ff8066'][feedback.damage];
    ctx.save();
    ctx.translate(W/2,36);
    ctx.fillStyle='#081928f5'; ctx.strokeStyle=accent; ctx.lineWidth=1.5;
    roundRect(ctx,-128,-24,256,48,12); ctx.fill(); ctx.stroke();
    ctx.font='bold 14px sans-serif'; ctx.textBaseline='middle';
    ctx.fillStyle=accent;
    if (defeated) {
      ctx.textAlign='center';
      ctx.fillText(language==='pl' ? 'Boss pokonany!  +500' : 'Boss defeated!  +500',0,1);
      ctx.restore();
      drawVictoryBell(b);
      return;
    }
    ctx.textAlign='left';
    ctx.fillText(b.bossNickname,-114,-8);
    ctx.textAlign='right';
    const alert=language==='pl' ? 'ATAK' : 'ATTACK';
    ctx.fillText(feedback.warning ? alert : b.hp+' / '+b.maxHp,77,-8);
    const bar=184/b.maxHp;
    for(let i=0; i<b.maxHp; i++) {
      ctx.fillStyle=i<b.hp ? accent : '#344658';
      ctx.fillRect(-114+i*bar,5,bar-2,9);
    }
    ctx.translate(100,0);
    ctx.strokeStyle='#344658'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(0,0,17,0,Math.PI*2); ctx.stroke();
    if(feedback.warning) {
      ctx.strokeStyle=accent;
      ctx.beginPath(); ctx.arc(0,0,17,-Math.PI/2,Math.PI*(2*feedback.progress-.5)); ctx.stroke();
    }
    ctx.strokeStyle=urgent ? accent : '#b6eaff'; ctx.lineWidth=1.7;
    for(let i=0;i<6;i++) {
      ctx.rotate(Math.PI/3); ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-11);
      ctx.moveTo(-3,-8); ctx.lineTo(0,-5); ctx.lineTo(3,-8); ctx.stroke();
    }
    ctx.restore();
  }

  function drawVictoryBell(b) {
    if (reduceMotion) return;
    // Leave the ledge clear until the character has slipped out of view.
    if (b.victoryLife > .78) return;
    const t=1-b.victoryLife/.78;
    ctx.save();
    ctx.translate(b.x+b.w/2,b.y+b.h/2-36*t);
    ctx.globalAlpha=Math.min(1,b.victoryLife*5);
    const scale=Math.min(1,t*7)+.18*Math.sin(t*16)*(1-t);
    ctx.scale(scale,scale);
    ctx.strokeStyle='#ffd977'; ctx.lineWidth=2;
    for(let i=0;i<16;i++) {
      ctx.rotate(Math.PI/8);
      const radius=18+70*t*(i%2 ? 1 : .72);
      ctx.beginPath(); ctx.moveTo(0,radius); ctx.lineTo(0,radius+12*(1-t)); ctx.stroke();
    }
    ctx.rotate(.55*Math.sin(t*23)*(1-t));
    holidayOval(0,14,5,5,'#ffb537');
    holidayOval(0,-16,4,5,'#ffe584');
    ctx.fillStyle='#ed9b31';
    ctx.beginPath(); ctx.moveTo(-18,11); ctx.quadraticCurveTo(-11,5,-11,-5);
    ctx.arc(0,-5,11,Math.PI,Math.PI*2);
    ctx.quadraticCurveTo(11,5,18,11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#fff0a7'; ctx.fillRect(-17,9,34,3);
    ctx.restore();
  }

  function drawBossFeedback(ctx, b) {
    const state = bossFeedbackState(b);
    if (!state || b.spawnProgress != null && b.spawnProgress < 1) return;
    ctx.save();
    // Fixed shapes communicate damage and urgency even without color or animation.
    if (state.damage) {
      ctx.strokeStyle = '#fff1cf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < state.damage + 1; i++) {
        const x = b.x + b.w * (0.15 + i * 0.16);
        ctx.moveTo(x, b.y + 2);
        ctx.lineTo(x + 3, b.y + b.h * 0.3);
        ctx.lineTo(x - 1, b.y + b.h * 0.55);
      }
      ctx.stroke();
    }
    if (state.damage === 2 || state.warning === 2) {
      ctx.fillStyle = '#ffe3a1';
      ctx.strokeStyle = '#24151b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const x = b.x + b.w - 8, y = b.y + b.h / 2;
      ctx.moveTo(x, y - 7); ctx.lineTo(x - 7, y + 6); ctx.lineTo(x + 7, y + 6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#24151b';
      ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', x, y + 2);
    }
    if (state.warning) {
      const width = Math.max(24, b.w - 4), x = b.x + (b.w - width) / 2;
      const y = b.y + b.h + 3;
      ctx.fillStyle = '#24151b'; ctx.fillRect(x - 2, y - 2, width + 4, 8);
      ctx.fillStyle = state.warning === 2 ? '#ff795e' : '#ffe3a1';
      ctx.fillRect(x, y, width * state.progress, 4);
      if (state.warning === 2) {
        ctx.strokeStyle = '#fff1cf'; ctx.lineWidth = 1;
        ctx.strokeRect(x - 2, y - 2, width + 4, 8);
      }
    }
    ctx.restore();
  }
