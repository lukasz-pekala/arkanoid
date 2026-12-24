  // Painted sleigh hull and faceted ice share the paddle's collision width.
  function sleighPolygon(points, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }
  function drawSleighHull(p, key) {
    const w = p.width, h = PADDLE_H, green = key === 'green';
    ctx.save(); ctx.translate(p.x, PADDLE_Y);
    ctx.shadowColor = '#f9bd55'; ctx.shadowBlur = 7;
    const gold = ctx.createLinearGradient(0,-5,0,22);
    gold.addColorStop(0,'#fff2b0'); gold.addColorStop(.38,'#f8c46b');
    gold.addColorStop(.7,'#a85b25'); gold.addColorStop(1,'#ffe19a');
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(1,-5);
    ctx.quadraticCurveTo(8,4,19,3); ctx.lineTo(w-20,3);
    ctx.quadraticCurveTo(w-7,1,w-1,-9);
    ctx.quadraticCurveTo(w+4,6,w-8,15);
    ctx.quadraticCurveTo(w*.5,24,8,15);
    ctx.quadraticCurveTo(0,8,1,-5); ctx.fill();
    ctx.shadowBlur = 0;
    const enamel = ctx.createLinearGradient(0,2,0,17);
    enamel.addColorStop(0,green?'#7ce4bc':'#ff7970');
    enamel.addColorStop(.32,green?'#208b75':'#c82338');
    enamel.addColorStop(.78,green?'#135f57':'#82182d');
    enamel.addColorStop(1,'#521628');
    ctx.fillStyle = enamel; ctx.beginPath(); ctx.moveTo(10,4);
    ctx.quadraticCurveTo(w*.5,9,w-10,3); ctx.lineTo(w-16,13);
    ctx.quadraticCurveTo(w*.5,20,16,13); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffe4a0'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(15,13); ctx.quadraticCurveTo(w*.5,19,w-16,12); ctx.stroke();
    // Rolled gold ends and engraved curls.
    for (const [x,dir] of [[5,1],[w-5,-1]]) {
      ctx.save(); ctx.translate(x,1); ctx.scale(dir,1);
      ctx.strokeStyle = '#8d4a20'; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.arc(1,0,5,0,Math.PI*1.85); ctx.stroke();
      ctx.strokeStyle = '#ffe8a0'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(1,-1,4,0,Math.PI*1.85); ctx.stroke(); ctx.restore();
    }
    ctx.strokeStyle = '#f5cc7e'; ctx.lineWidth = 1.2;
    for (let x=34; x<w-25; x+=28) {
      ctx.beginPath(); ctx.moveTo(x-7,10);
      ctx.bezierCurveTo(x-4,5,x+4,6,x+6,10);
      ctx.bezierCurveTo(x+2,15,x-1,10,x+1,9); ctx.stroke();
    }
    ctx.restore();
  }
  function drawFrozenSleigh(p) {
    const w = p.width;
    ctx.save();
    ctx.translate(p.x, PADDLE_Y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Anchor each crystal at the rim. Its two sides reflect different light.
    function crystal(x, y, lean, height, radius) {
      const tip = [x+lean, y+height];
      const a = [x-radius+lean*.35, y+height*.42];
      const b = [a[0]+radius*2, a[1]];
      const root = [x,y], seam = [x+lean*.42, y+height*.31];
      ctx.shadowColor = '#1acaff';
      ctx.shadowBlur = 6;
      sleighPolygon([root,a,tip,b], '#149dea', '#dcffff', 1);
      ctx.shadowBlur = 0;
      sleighPolygon([root,a,seam,b], '#66dcff');
      sleighPolygon([a,tip,seam], '#abf6ff');
      sleighPolygon([seam,tip,b], '#36bcff', '#edffff', .65);
    }
    const scale = Math.min(1,w/160);
    for (const [pos, size] of [[.105,1],[.65,.78],[.91,1]]) {
      const x = w*pos, k = size*scale;
      for (const [dx,lean,h,r] of [[-5,-6,12,3.8],[0,-1,8,3],[3,6,15,3.6],[7,7,7,2.4]]) {
        crystal(x+dx*k, 1, lean*k, -h*k, r*k);
      }
    }
    const base = t => 15 + 4*Math.sin(Math.PI*t);
    for (const [t,h,r] of [[.04,5,2],[.07,15,3],[.105,7,1.5],[.14,11,1.8],
      [.17,6,1],[.28,5,2],[.31,10,2.6],[.34,4,1.6],[.65,5,2],[.69,12,3],
      [.72,5,2],[.84,7,1.5],[.87,14,2],[.90,6,1.3],[.94,17,2.5],[.965,8,1]]) {
      crystal(w*t,base(t),0,h,r*scale);
    }
    // A scalloped snow cap follows the curved runner and the flat playing edge.
    for (const upper of [false,true]) {
      ctx.beginPath();
      for (let i=0;i<=64;i++) {
        const t=i/64, x=3+(w-6)*t;
        const y=(upper ? -1-4*Math.pow(2*t-1,12) : base(t)) + .55*Math.sin(i*1.35)+.3*Math.cos(i*3);
        if (i) ctx.lineTo(x,y); else ctx.moveTo(x,y);
      }
      ctx.shadowColor='#12bbff'; ctx.shadowBlur=7;
      ctx.strokeStyle='#55c6ff'; ctx.lineWidth=upper?5:3.5; ctx.stroke();
      ctx.shadowBlur=0; ctx.translate(0,-.8);
      ctx.strokeStyle='#f6ffff'; ctx.lineWidth=upper?3:1.6; ctx.stroke();
      ctx.translate(0,.8);
    }
    ctx.restore();
  }
