  // ---------- Animated menu background ----------
  // A few slow-drifting silhouette asteroids and a lone ship, visible only behind the main
  // menu overlay — decorative only (no collision), so the menu isn't just a static starfield.
  const menuDecor = {
    asteroids: Array.from({ length: 4 }, (_, i) => ({
      x: Math.random() * W, y: Math.random() * H, r: 14 + Math.random() * 16,
      vx: (Math.random() - 0.5) * 10, vy: 4 + Math.random() * 6, rot: Math.random() * Math.PI * 2, rotSpeed: (Math.random() - 0.5) * 0.4
    })),
    shipX: W * 0.5, shipPhase: Math.random() * Math.PI * 2
  };
  function drawMenuBackground(dt) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    for (const a of menuDecor.asteroids) {
      a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.rotSpeed * dt;
      if (a.y - a.r > H) { a.y = -a.r; a.x = Math.random() * W; }
      if (a.x < -a.r) a.x = W + a.r; if (a.x > W + a.r) a.x = -a.r;
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.fillStyle = '#6b6480';
      ctx.beginPath();
      ctx.arc(0, 0, a.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    menuDecor.shipPhase += dt * 0.6;
    const sx = W * 0.5 + Math.sin(menuDecor.shipPhase) * W * 0.32;
    const sy = H * 0.28 + Math.cos(menuDecor.shipPhase * 0.7) * 30;
    ctx.fillStyle = '#8a5bff';
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI + Math.atan2(Math.cos(menuDecor.shipPhase) * -1, 1) * 0.15);
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

