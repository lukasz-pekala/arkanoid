  // ---------- Starfield ----------
  // Three depth layers drifting at different speeds (far/mid/near) instead of one pool of
  // stars with only per-star speed jitter — the difference in relative motion between layers
  // is what actually reads as parallax/depth, not just "some stars move faster."
  const STAR_LAYERS = [
    { count: 70, speedMin: 0.03, speedMax: 0.12, rMin: 0.3, rMax: 0.8, color: '#8f96c4', alphaMax: 0.55 },
    { count: 50, speedMin: 0.14, speedMax: 0.28, rMin: 0.6, rMax: 1.3, color: '#b8c0f0', alphaMax: 0.75 },
    { count: 30, speedMin: 0.3, speedMax: 0.55, rMin: 1.0, rMax: 1.9, color: '#e8ecff', alphaMax: 1 }
  ];
  const stars = [];
  for (const layer of STAR_LAYERS) {
    for (let i = 0; i < layer.count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: layer.rMin + Math.random() * (layer.rMax - layer.rMin),
        speed: layer.speedMin + Math.random() * (layer.speedMax - layer.speedMin),
        tw: Math.random() * Math.PI * 2,
        color: layer.color,
        alphaMax: layer.alphaMax
      });
    }
  }
  // GFX: a deep background nebula layer, drawn well behind the 3-layer starfield — a few
  // slow, soft color blobs that drift independently of the stars, adding a further sense of
  // depth beyond the star layers' own speed-based parallax. Very low alpha throughout so it
  // reads as atmosphere/mood rather than competing visually with anything gameplay-relevant.
  // Matches drawStars' own convention of per-frame pixel deltas (no dt scaling) below.
  const NEBULA_COLORS = ['#5b2fc7', '#2f9c52', '#c72f3f'];
  const nebulaBlobs = Array.from({ length: 3 }, (_, i) => ({
    x: Math.random() * W, y: Math.random() * H, r: 140 + Math.random() * 160,
    vx: (Math.random() - 0.5) * 0.12, vy: 0.05 + Math.random() * 0.08,
    color: NEBULA_COLORS[i % NEBULA_COLORS.length]
  }));
  function drawNebula() {
    ctx.save();
    for (const n of nebulaBlobs) {
      n.x += n.vx; n.y += n.vy;
      if (n.y - n.r > H) { n.y = -n.r; n.x = Math.random() * W; }
      if (n.x < -n.r) n.x = W + n.r;
      if (n.x > W + n.r) n.x = -n.r;
      const rgb = hexToRgb(n.color);
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},0.10)`);
      g.addColorStop(1, `rgba(${rgb.r},${rgb.g},${rgb.b},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawStars(dt) {
    ctx.save();
    for (const s of stars) {
      s.y += s.speed;
      if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
      s.tw += dt * 0.003;
      const alpha = 0.5 + Math.sin(s.tw) * 0.5;
      ctx.globalAlpha = (0.3 + alpha * 0.7) * s.alphaMax;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

