  // Snow-covered bricks hide their contents until they break.
  function assignSnowContents(list) {
    const candidates = list.filter(b => b.type === 'normal' && !b.isBoss && !b.frozen);
    const count = Math.min(4, candidates.length);
    for (let i=0;i<count;i++) {
      const b = candidates[Math.floor((i+.5)*candidates.length/count)];
      b.snowContents = i % 2 ? 'naughtyCoal' : 'christmasStar';
    }
  }
  function drawSnowContentBrick(b) {
    const {x,y,w,h} = b;
    ctx.save(); ctx.beginPath(); ctx.rect(x+1,y+1,w-2,h-2); ctx.clip();
    ctx.fillStyle = '#d7efff';
    ctx.beginPath(); ctx.moveTo(x,y);
    for (let i=0;i<=10;i++) ctx.lineTo(x+w*i/10,y+h*(.68+.12*Math.sin(i*2+b.crackSeed)));
    ctx.lineTo(x+w,y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i=0;i<7;i++) {
      ctx.beginPath(); ctx.arc(x+w*(i+.5)/7,y+3+(i%3)*3,1.5,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }
