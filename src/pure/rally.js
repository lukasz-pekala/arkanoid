// Predict the paddle intercept with specular side-wall reflections.
function rallyLandingX(x, y, vx, vy, paddleY, radius, width) {
  if (![x, y, vx, vy, paddleY, radius, width].every(Number.isFinite) ||
      vy <= 0 || radius < 0 || width <= radius * 2 || y > paddleY - radius) return null;
  const span = width - 2 * radius;
  const projected = x - radius + vx * (paddleY - radius - y) / vy;
  const folded = ((projected % (2 * span)) + 2 * span) % (2 * span);
  return radius + (folded <= span ? folded : 2 * span - folded);
}

function rallyLaunchVelocity(center, width, speed) {
  const aim = Math.max(-1, Math.min(1, 1 - 2 * center / width));
  const angle = aim * 0.425;
  return { vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed };
}

// A near-vertical ceiling bounce can trap a ball in an empty column.
// Add a small, speed-preserving sideways component at the ceiling only.
function rallyCeilingVelocity(vx, vy, x, width) {
  const speed = Math.hypot(vx, vy);
  if (!speed || Math.abs(vx) >= speed * 0.12) return { vx, vy: Math.abs(vy) };
  const direction = vx ? Math.sign(vx) : (x < width / 2 ? 1 : -1);
  const nextX = direction * speed * 0.12;
  return { vx: nextX, vy: Math.sqrt(speed * speed - nextX * nextX) };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rallyLandingX, rallyLaunchVelocity, rallyCeilingVelocity };
}
