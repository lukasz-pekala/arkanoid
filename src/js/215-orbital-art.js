  // The scenery is painted once at logical resolution. A local generator keeps it
  // independent of gameplay randomness and stable across frames and level seeds.
  let orbitalBackdrop = null;
  function drawOrbitalBackdrop() {
    if (!orbitalBackdrop) {
      orbitalBackdrop = document.createElement('canvas');
      orbitalBackdrop.width = W;
      orbitalBackdrop.height = H;
      const g = orbitalBackdrop.getContext('2d');
      let seed = 0x9e3779b9;
      const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      const sky = g.createLinearGradient(0, 0, W * 0.6, H);
      sky.addColorStop(0, '#112b39');
      sky.addColorStop(0.48, '#0b1928');
      sky.addColorStop(1, '#080f1c');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);

      // Broad dust bands and sparse grain give the sky depth without hiding objects.
      for (let i = 0; i < 13; i++) {
        const x = i * 87 - 70, y = 410 - i * 29 + Math.sin(i * 1.8) * 32;
        const haze = g.createRadialGradient(x, y, 0, x, y, 110);
        haze.addColorStop(0, i < 6 ? 'rgba(42,112,112,.14)' : 'rgba(115,72,86,.12)');
        haze.addColorStop(1, 'rgba(20,40,55,0)');
        g.fillStyle = haze;
        g.fillRect(x - 110, y - 110, 220, 220);
      }
      for (let i = 0; i < 2200; i++) {
        g.fillStyle = random() > 0.5 ? 'rgba(127,186,184,.07)' : 'rgba(0,0,0,.12)';
        g.fillRect(random() * W, random() * H, 1, 1);
      }

      // A distant, partially visible world and its orbital lanes.
      const px = 32, py = H + 74, radius = 240;
      const planet = g.createRadialGradient(px - 95, py - 165, 12, px, py, radius);
      planet.addColorStop(0, '#986d62');
      planet.addColorStop(0.38, '#584657');
      planet.addColorStop(0.75, '#253b50');
      planet.addColorStop(1, '#142737');
      g.save();
      g.beginPath(); g.arc(px, py, radius, 0, Math.PI * 2); g.clip();
      g.fillStyle = planet; g.fillRect(px - radius, py - radius, radius * 2, radius * 2);
      for (let i = 0; i < 17; i++) {
        const y = py - radius + i * 15;
        g.strokeStyle = i % 3 ? 'rgba(212,142,112,.13)' : 'rgba(13,31,49,.24)';
        g.lineWidth = 2 + random() * 7;
        g.beginPath(); g.moveTo(px - radius, y);
        g.bezierCurveTo(px - 80, y - 28, px + 60, y + 32, px + radius, y - 12);
        g.stroke();
      }
      g.restore();
      g.strokeStyle = 'rgba(125,215,200,.22)'; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, radius + 1, Math.PI, Math.PI * 2); g.stroke();
      g.save();
      g.translate(px, py); g.rotate(-0.25);
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = 'rgba(134,191,185,' + (0.18 - i * 0.04) + ')';
        g.lineWidth = i === 0 ? 2 : 1;
        g.beginPath(); g.ellipse(0, 0, 310 + i * 11, 58 + i * 3, 0, Math.PI, Math.PI * 2); g.stroke();
      }
      g.restore();

      // Printed field markings sit at the edges, clear of the collision area.
      g.strokeStyle = 'rgba(113,181,173,.22)'; g.lineWidth = 1;
      for (const x of [9, W - 9]) {
        g.beginPath(); g.moveTo(x, 30); g.lineTo(x, H - 25); g.stroke();
        for (let y = 42; y < H - 22; y += 14) {
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x < W / 2 ? 1 : -1) * (y % 42 === 0 ? 7 : 3), y); g.stroke();
        }
      }
      g.fillStyle = 'rgba(146,199,190,.45)';
      g.font = '600 9px monospace';
      g.fillText('GB / ORBITAL RANGE', 20, 19);

      g.strokeStyle = 'rgba(113,181,173,.2)';
      g.beginPath(); g.moveTo(20, 26); g.lineTo(W - 20, 26); g.stroke();
    }
    ctx.drawImage(orbitalBackdrop, 0, 0);
    if (state !== 'menu') {
      ctx.save(); ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(146,199,190,.7)'; ctx.font = '600 10px sans-serif';
      ctx.fillText(holidayActive ? (sceneMode === 'spaceship' ? tr('Gift catch') : holidayName(level)) : tr('Sector') + ' ' + level, W-20, 19);
      ctx.restore();
    }
  }

  function drawHullEtching(g, b) {
    const { x, y, w, h } = b;
    g.save();
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(9,24,34,.5)';
    g.beginPath();
    g.moveTo(x + 5, y + h - 4); g.lineTo(x + w - 5, y + h - 4);
    g.moveTo(x + 10, y + 5); g.lineTo(x + 15, y + 5); g.lineTo(x + 19, y + 9);
    g.moveTo(x + w - 10, y + 5); g.lineTo(x + w - 15, y + 5); g.lineTo(x + w - 19, y + 9);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.48)';
    g.beginPath(); g.moveTo(x + 5, y + 2); g.lineTo(x + w - 5, y + 2); g.stroke();
    g.fillStyle = 'rgba(13,30,39,.65)';
    for (const dx of [5, w - 5]) {
      g.beginPath(); g.arc(x + dx, y + h / 2, 1.4, 0, Math.PI * 2); g.fill();
    }
    if (b.type === 'normal') {
      g.fillStyle = 'rgba(255,255,255,.2)';
      g.fillRect(x + w / 2 - 7, y + h - 7, 14, 1);
    }
    g.restore();
  }

  function drawSurveyShip(g, color) {
    g.save();
    g.fillStyle = color;
    g.strokeStyle = '#b7e7dc'; g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, -16); g.lineTo(5, -5); g.lineTo(12, 4); g.lineTo(12, 13);
    g.lineTo(5, 10); g.lineTo(0, 7); g.lineTo(-5, 10); g.lineTo(-12, 13);
    g.lineTo(-12, 4); g.lineTo(-5, -5); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#183a48';
    g.beginPath(); g.moveTo(0, -11); g.lineTo(4, 1); g.lineTo(0, 5); g.lineTo(-4, 1); g.closePath(); g.fill();
    g.strokeStyle = '#ffe0a6'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-9, 11); g.lineTo(-9, 15); g.moveTo(9, 11); g.lineTo(9, 15); g.stroke();
    g.restore();
  }
