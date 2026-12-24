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
