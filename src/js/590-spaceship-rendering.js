  function drawSpaceship() {
    if (holidayActive) { drawHolidayFlight(); return; }
    // Asteroids
    for (const a of asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      const rock = ctx.createLinearGradient(-a.r, -a.r, a.r, a.r);
      rock.addColorStop(0, '#b8a18a');
      rock.addColorStop(0.45, '#78685e');
      rock.addColorStop(1, '#39394a');
      ctx.fillStyle = rock;
      ctx.strokeStyle = 'rgba(207,200,174,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const r = a.r * (0.93 + 0.06 * Math.sin(i * 2.7 + a.r));
        if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
        else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (const cr of a.craters) {
        ctx.beginPath();
        ctx.arc(Math.cos(cr.a) * cr.d * a.r, Math.sin(cr.a) * cr.d * a.r, cr.r * a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (a.hp < a.maxHp) {
        const pct = a.hp / a.maxHp;
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(a.x - a.r, a.y - a.r - 8, a.r * 2, 3);
        ctx.fillStyle = '#ff9c5c';
        ctx.fillRect(a.x - a.r, a.y - a.r - 8, a.r * 2 * pct, 3);
      }
    }

    // Ship shots
    for (const pr of shipShots) {
      const col = ships[pr.owner].color;
      ctx.save();
      ctx.shadowColor = col;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pr.x, pr.y - 8);
      ctx.lineTo(pr.x, pr.y + 8);
      ctx.stroke();
      ctx.restore();
    }

    // Ships
    for (const key of ACTIVE_KEYS) {
      const s = ships[key];
      if (s.invuln > 0 && Math.floor(s.invuln * 12) % 2 === 0) continue; // flicker while invulnerable
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.shadowColor = s.glow;
      ctx.shadowBlur = 16;
      drawSurveyShip(ctx, s.color);
      // Colorblind aid: same "only meaningful in Co-op" scoping as the paddle label above —
      // Single mode only ever has one ship, so labeling it "R" told a solo player nothing.
      if (colorblindMode && gameMode !== 'single') {
        ctx.fillStyle = '#160e2e';
        ctx.font = scaledCanvasFont(10);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(key === 'red' ? 'R' : 'G', 0, 3);
      }
      ctx.restore();
    }
  }

  // Takes the target context explicitly (rather than always drawing to the module-level
  // `ctx`) so it works correctly for any canvas — the real game canvas or an offscreen one,
  // like the Brick Guide's preview swatches. Every call site passes its own context.
  function roundRect(cctx, x, y, w, h, r) {
    cctx.beginPath();
    cctx.moveTo(x + r, y);
    cctx.arcTo(x + w, y, x + w, y + h, r);
    cctx.arcTo(x + w, y + h, x, y + h, r);
    cctx.arcTo(x, y + h, x, y, r);
    cctx.arcTo(x, y, x + w, y, r);
    cctx.closePath();
  }

  // GFX5: illustrated capsule icons — a small hand-drawn vector glyph per capsule type,
  // replacing the plain Unicode-symbol fillText() every capsule used to fall back on. Called
  // already translated to the capsule's own center with fillStyle/strokeStyle preset to the
  // dark ink color capsule text used, so every case below just draws paths/shapes at roughly
  // capsule scale (~±8px) and fills/strokes with whatever the caller already set.
  function drawCapsuleIcon(ctx, type) {
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const chevron = (cx, dir) => { // a single ">" or "<" chevron, dir=1 right, dir=-1 left
      ctx.beginPath();
      ctx.moveTo(cx - dir * 3, -4.5);
      ctx.lineTo(cx + dir * 3, 0);
      ctx.lineTo(cx - dir * 3, 4.5);
      ctx.stroke();
    };
    switch (type) {
      case 'ammoGun': // upward ammo cone + a small "+" — restocking a round
        ctx.beginPath();
        ctx.moveTo(-6, 4); ctx.lineTo(-1, -5); ctx.lineTo(4, 4); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(6.5, -3.5); ctx.lineTo(6.5, 1.5); ctx.moveTo(4, -1); ctx.lineTo(9, -1);
        ctx.stroke();
        break;
      case 'ammoRocket': { // diamond (warhead) + a small "+"
        if (holidayActive) {
          // Two snowballs and a plus distinguish ammunition from the snowflake hazard.
          for (const [x,y,r] of [[-3,-3,3.2],[-4,3.5,2.4]]) {
            ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          }
          ctx.beginPath(); ctx.moveTo(6,-3); ctx.lineTo(6,3); ctx.moveTo(3,0); ctx.lineTo(9,0); ctx.stroke();
          break;
        }
        ctx.beginPath();
        ctx.moveTo(-2, -6); ctx.lineTo(3, 0); ctx.lineTo(-2, 6); ctx.lineTo(-7, 0); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(6.5, -3.5); ctx.lineTo(6.5, 1.5); ctx.moveTo(4, -1); ctx.lineTo(9, -1);
        ctx.stroke();
        break;
      }
      case 'widepaddle': // a short bar with arrows pushing outward both ends
        ctx.beginPath();
        ctx.moveTo(-4, 0); ctx.lineTo(4, 0);
        ctx.moveTo(-7, -3); ctx.lineTo(-9.5, 0); ctx.lineTo(-7, 3);
        ctx.moveTo(7, -3); ctx.lineTo(9.5, 0); ctx.lineTo(7, 3);
        ctx.stroke();
        break;
      case 'quickpaddle': chevron(-3, 1); chevron(3, 1); break;
      case 'slowpaddle': chevron(-3, -1); chevron(3, -1); break;
      case 'shrinkpaddle': // chevrons pointing INWARD at each other
        chevron(-4, 1); chevron(4, -1); break;
      case 'bigball': // a big ring around a filled core
        ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
        break;
      case 'smallball': // one small dot, faint outer ring to show "shrunk from normal"
        ctx.globalAlpha *= 0.55;
        ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha /= 0.55;
        ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill();
        break;
      case 'multiball': // three small circles, clustered like a triangular rack
        for (const [dx, dy] of [[0, -4.5], [-4.5, 3.5], [4.5, 3.5]]) {
          ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.fill();
        }
        break;
      case 'slowball': { // hourglass
        ctx.beginPath();
        ctx.moveTo(-5, -6); ctx.lineTo(5, -6); ctx.lineTo(0, 0); ctx.lineTo(5, 6); ctx.lineTo(-5, 6);
        ctx.lineTo(0, 0); ctx.closePath();
        ctx.stroke();
        break;
      }
      case 'fastball': { // lightning bolt
        ctx.beginPath();
        ctx.moveTo(1, -7); ctx.lineTo(-4, 1); ctx.lineTo(-0.5, 1); ctx.lineTo(-2, 7);
        ctx.lineTo(4.5, -1); ctx.lineTo(1, -1); ctx.closePath();
        ctx.fill();
        break;
      }
      case 'explosiveball': { // an 8-point starburst
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? 7 : 3;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'phaseball': // a dashed ghost ring — "passes through" bricks
        ctx.setLineDash([2.5, 2.5]);
        ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        break;
      case 'netbarrier': // three horizontal bars, like a safety net stacked at the bottom
        ctx.beginPath();
        ctx.moveTo(-7, -4); ctx.lineTo(7, -4);
        ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
        ctx.moveTo(-7, 4); ctx.lineTo(7, 4);
        ctx.stroke();
        break;
      case 'extralife': { // a heart, drawn from two arcs + a point
        ctx.beginPath();
        ctx.moveTo(0, 5.5);
        ctx.bezierCurveTo(-8, -1.5, -4, -7.5, 0, -3);
        ctx.bezierCurveTo(4, -7.5, 8, -1.5, 0, 5.5);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'freezepaddle': { // a 6-spoke snowflake
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -7, Math.sin(a) * -7);
          ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7);
          ctx.stroke();
        }
        break;
      }
      default:
        return false; // caller falls back to the text label
    }
    return true;
  }

  // A light click on every real button in the UI (menus, overlays, settings, mode/difficulty
  // toggles, pause, shop, leaderboard, brick guide — anything the player presses that isn't
  // gameplay itself), via one delegated listener instead of wiring a sound into every single
  // handler individually. Deliberately click-only, not hover — a hover sound firing on every
  // mouse pass over a dense button row (mode/difficulty selectors, the shop grid) would be
  // noisy rather than pleasant. Layers fine under a button's own more specific sound (e.g. a
  // shop purchase chime) since it's very short and quiet.
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('button')) sfx.uiClick();
  });

