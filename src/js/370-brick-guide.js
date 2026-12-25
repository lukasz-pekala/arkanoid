  // ---------- Brick guide (legend) ----------
  // Each row's preview is a tiny live canvas rendered with the exact same drawBrickVisual()
  // the real game uses — never a flat placeholder color — so it's physically impossible for
  // the guide to show a brick that doesn't match what's actually on screen. Synthetic brick
  // objects here are chosen to look representative (e.g. a mid-tier color, full health so
  // nothing shows cracks it shouldn't).
  const BRICK_GUIDE_ROWS = [
    { label: 'Normal', desc: 'Standard brick — a hit or two to break; tougher rows near the top take more.',
      brick: { type: 'normal', hp: 3, maxHp: 3, frozen: false } },
    { label: 'Frozen (ice)', desc: 'Ordinary hits damage the frozen brick. A Fireball melts and breaks it immediately.',
      brick: { type: 'normal', hp: 2, maxHp: 2, frozen: true } },
    { label: BRICK_TYPE_INFO.metal.label, desc: 'Reinforced — extra hit points, and immune to splash damage from nearby explosions.',
      brick: { type: 'metal', hp: 4, maxHp: 4, frozen: false } },
    { label: BRICK_TYPE_INFO.wall.label, desc: 'Indestructible. Blocks every ball, even a phasing one — plan your angle around it.',
      brick: { type: 'wall', hp: 1, maxHp: 1, frozen: false } },
    { label: BRICK_TYPE_INFO.explosive.label, desc: 'Breaks normally, then detonates, chipping away at nearby bricks in a blast radius.',
      brick: { type: 'explosive', hp: 2, maxHp: 2, frozen: false } },
    { label: 'Gift brick', desc: 'Wrapped gift — breaks in one hit and releases at least five random positive bonuses.',
      brick: { type: 'gold', hp: 1, maxHp: 1, frozen: false } },
    { label: 'Mover', desc: 'Drifts side to side, so its position keeps changing while you line up a shot.',
      brick: { type: 'mover', hp: 2, maxHp: 2, frozen: false } },
    { label: 'Conductor', desc: 'Looks like a normal brick with a bolt on it. Break it and the charge instantly zaps every touching brick that shares its color — and keeps spreading through the whole connected patch.',
      brick: { type: 'conductor', hp: 2, maxHp: 2, frozen: false } }
  ];
  const SWATCH_W = 92, SWATCH_H = 40; // backing resolution — 2x the CSS display size for crispness
  let brickGuideRAF = null;
  function openBrickLegend() {
    if (brickGuideRAF) { cancelAnimationFrame(brickGuideRAF); brickGuideRAF = null; }
    brickLegendListEl.innerHTML = '';
    const previews = [];
    for (const r of BRICK_GUIDE_ROWS) {
      const li = document.createElement('li');
      const sw = document.createElement('canvas');
      sw.className = 'swatch';
      sw.width = SWATCH_W; sw.height = SWATCH_H;
      previews.push({ ctx: sw.getContext('2d'), brick: { ...r.brick, x: 4, y: 4, w: SWATCH_W - 8, h: SWATCH_H - 8 } });
      const txt = document.createElement('span');
      const name = document.createElement('b');
      name.textContent = holidayActive && r.brick.type === 'wall' ? (language === 'pl' ? 'Ściana' : 'Wall')
        : holidayActive && r.brick.type === 'metal' ? 'Metal' : r.label;
      const description = document.createElement('span');
      description.textContent = r.desc;
      if (holidayActive) txt.append(name, description);
      else txt.append(name, document.createTextNode(' — '), description);
      li.appendChild(sw); li.appendChild(txt);
      brickLegendListEl.appendChild(li);
    }
    brickLegendOverlay.classList.remove('hidden');
    // Animate the previews (bomb pulse, conductor flicker, gold glare/twinkle, mover bob) so
    // they read as the same living decorations seen in play, not a static screenshot. Self-
    // terminates the moment the overlay is hidden, however that happens (close button, Escape,
    // quit-to-menu, resume) — no need to hook every single place that can close this overlay.
    const start = performance.now();
    function frame() {
      if (brickLegendOverlay.classList.contains('hidden')) { brickGuideRAF = null; return; }
      const t = (performance.now() - start) / 1000;
      for (const p of previews) {
        p.ctx.clearRect(0, 0, SWATCH_W, SWATCH_H);
        drawBrickVisual(p.ctx, p.brick, t);
        if (holidayActive) drawHolidayBrickTrim(p.brick, p.ctx);
      }
      if (!holidayActive || !reduceMotion) brickGuideRAF = requestAnimationFrame(frame);
    }
    frame();
  }
  brickLegendCloseBtn.addEventListener('click', () => brickLegendOverlay.classList.add('hidden'));

