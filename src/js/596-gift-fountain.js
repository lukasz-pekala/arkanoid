  // Guaranteed gifts launch in a fan and fall back under gravity.
  // Keep the pool to positive, immediately useful effects.
  const GIFT_POWERS = [
    'widepaddle', 'quickpaddle', 'bigball', 'slowball', 'multiball', 'netbarrier',
    'extralife', 'ammoGun', 'explosiveball', 'phaseball'
  ];
  function spawnGiftFountain(x, y) {
    const count = 5 + Math.floor(Math.random()*3);
    const maxRiseSpeed = Math.sqrt(2 * 340 * Math.max(1, y - 14));
    spawnParticles(x,y,'#ffd77d', {
      kind:'shard', count:12, life:.65, size:2.5, speedMin:45, speedMax:130,
      angleMin:Math.PI*1.12, angleMax:Math.PI*1.88, gravity:180, spin:8
    });
    const pool = [...GIFT_POWERS];
    if (holidayActive) pool.push('christmasStar');
    // A snowball/rocket refill is only helpful once the team has the launcher.
    if (!holidayActive && weaponsOwned.rocket) pool.push('ammoRocket');
    for (let i=0;i<count;i++) {
      const spread = count === 1 ? 0 : (i/(count-1)*2-1);
      capsules.push({
        x, y, vx: spread*(95+Math.random()*65),
        vy: -Math.min(maxRiseSpeed, (145+Math.random()*90)*(1-Math.abs(spread)*.28)),
        gravity: 340, delay: i*.045, giftFountain: true,
        type: pool[Math.floor(Math.random()*pool.length)]
      });
    }
  }
  function drawWrappedBrick(ctx, b) {
    const {x,y,w,h} = b;
    ctx.save(); ctx.beginPath(); roundRect(ctx,x,y,w,h,4); ctx.clip();
    ctx.fillStyle = '#b92c42'; ctx.fillRect(x,y,w,h);
    const shade=ctx.createLinearGradient(x,y,x,y+h);
    shade.addColorStop(0,'#ef5b5c'); shade.addColorStop(1,'#96243b');
    ctx.fillStyle=shade; ctx.fillRect(x,y,w,h);
    ctx.strokeStyle='rgba(255,224,175,.35)'; ctx.lineWidth=1;
    for (let xx=x-10;xx<x+w;xx+=12) {
      ctx.beginPath(); ctx.moveTo(xx,y+h); ctx.lineTo(xx+h,y); ctx.stroke();
    }
    ctx.fillStyle='#ffcf70'; ctx.fillRect(x+w*.43,y,w*.14,h);
    ctx.fillRect(x,y+h*.39,w,h*.23);
    ctx.strokeStyle='#fff0b0'; ctx.lineWidth=1.5;
    const cx=x+w*.5, cy=y+h*.38;
    ctx.beginPath(); ctx.ellipse(cx-4,cy-2,4,2.1,-.4,0,Math.PI*2);
    ctx.ellipse(cx+4,cy-2,4,2.1,.4,0,Math.PI*2); ctx.stroke();
    ctx.restore();
  }
