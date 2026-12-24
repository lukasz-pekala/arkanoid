  // Holiday volley: a left-to-right sweep of falling snowballs.
  let snowRain = [];
  function clearSnowRain() { snowRain = []; }
  function startSnowRain() {
    clearSnowRain();
    for (const b of bricks) {
      if (!b.alive || b.type === 'wall' || b.type === 'metal' || b.isBoss) continue;
      const x = b.x + b.w / 2, y = b.y + b.h / 2;
      // Stagger the columns and then the rows so each volley remains readable.
      const columnDelay = Math.floor(x / 65) * .065;
      const rowDelay = Math.max(0, y) * .0015;
      snowRain.push({ b, startX: x, age: -(columnDelay + rowDelay),
        duration: .42 + Math.max(0, y) * .0005, radius: 7 });
    }
  }
  function updateSnowRain(dt) {
    for (let i = snowRain.length - 1; i >= 0; i--) {
      const s = snowRain[i];
      s.age += dt;
      if (s.age < s.duration) continue;
      snowRain.splice(i, 1);
      const b = s.b;
      if (!b.alive || b.isBoss || b.type === 'wall' || b.type === 'metal') continue;
      const x = b.x + b.w / 2, y = b.y + b.h / 2;
      // The special must not recharge itself through the kills it produces.
      const charge = specialMeter;
      damageBrick(b, b.hp, { isSplash: true });
      specialMeter = charge;
      spawnParticles(x, y, '#bfe8ff',
        { kind: 'shard', count: 6, life: .42, size: 3, speedMin: 55, speedMax: 170, spin: 8 });
    }
  }
  function drawSnowRain() {
    if (state !== 'playing' || !holidayActive) return;
    ctx.save();
    for (const s of snowRain) {
      if (s.age < 0 || !s.b.alive) continue;
      const t = Math.min(1, s.age / s.duration);
      const targetX = s.b.x + s.b.w / 2, targetY = s.b.y + s.b.h / 2;
      const x = s.startX + (targetX - s.startX) * t;
      const y = -24 + (targetY + 24) * t * t, r = s.radius;
      const trail = ctx.createLinearGradient(x, y - r * 5, x, y);
      trail.addColorStop(0, 'rgba(144,210,255,0)');
      trail.addColorStop(1, 'rgba(190,233,255,.8)');
      ctx.fillStyle = trail;
      ctx.beginPath(); ctx.moveTo(x, y - r * 5);
      ctx.lineTo(x + r * .65, y); ctx.lineTo(x - r * .65, y);
      ctx.closePath(); ctx.fill();
      const core = ctx.createRadialGradient(x-r*.35, y-r*.4, 1, x, y, r);
      core.addColorStop(0, '#fff'); core.addColorStop(.55, '#e1f7ff'); core.addColorStop(1, '#81b9dd');
      ctx.fillStyle = core; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.beginPath(); ctx.arc(x-r*.35, y-r*.25, r*.18, 0, Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

