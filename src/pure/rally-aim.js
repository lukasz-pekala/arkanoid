 // Find reachable paddle positions that send the next bounce toward a live target.
 // The preview uses the same collision geometry and angle as the game.
 function rallyAimSuggestion(landingX, paddleX, paddleWidth, paddleY, radius, width, blockers) {
   if (![landingX, paddleX, paddleWidth, paddleY, radius, width].every(Number.isFinite) ||
       paddleWidth <= 0 || radius < 0 || width <= radius * 2 || paddleWidth > width ||
       landingX < radius || landingX > width - radius) return null;
   const targets = (blockers || []).filter(b => b.alive !== false && b.w > 0 && b.h > 0);
   let best = null;
   for (const target of targets) {
     if (target.type === 'wall') continue;
     const ty = target.y + target.h / 2;
     const dy = paddleY - radius - ty;
     if (dy <= 0) continue;
     const center = target.x + target.w / 2;
     // Reflect the target across either side wall to consider one-wall shots.
     for (const tx of [center, 2 * radius - center, 2 * (width - radius) - center]) {
       const angle = Math.atan2(tx - landingX, dy);
       if (Math.abs(angle) > Math.PI / 3) continue;
       const candidate = landingX - paddleWidth / 2 - (angle / (Math.PI / 3)) * paddleWidth / 2;
       if (candidate < 0 || candidate > width - paddleWidth) continue;
       const segments = rallyBouncePreview(landingX, candidate, paddleWidth, paddleY, radius, width, targets);
       const last = segments[segments.length - 1];
       if (!last || !last.hit) continue;
       const epsilon = 0.001;
       if (last.x2 < target.x - radius - epsilon || last.x2 > target.x + target.w + radius + epsilon ||
           last.y2 < target.y - radius - epsilon || last.y2 > target.y + target.h + radius + epsilon) continue;
       const cost = Math.abs(candidate - paddleX) + (segments.length - 1) * paddleWidth * 0.25;
       if (!best || cost < best.cost) best = { paddleX: candidate, target, segments, cost };
     }
   }
   return best;
 }
 if (typeof module !== 'undefined' && module.exports) module.exports = { rallyAimSuggestion };
