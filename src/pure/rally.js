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

// Forecast the next bounce from the current paddle position. Segments stop at
// the first brick (including walls), the ceiling, or a bounded number of side
// reflections. Coordinates describe the centre of a ball with the given radius.
function rallyBouncePreview(landingX, paddleX, paddleWidth, paddleY, radius, width, blockers) {
  if (![landingX, paddleX, paddleWidth, paddleY, radius, width].every(Number.isFinite) ||
      paddleWidth <= 0 || radius < 0 || width <= radius * 2 ||
      landingX < paddleX - radius || landingX > paddleX + paddleWidth + radius) return [];
  const hit = (landingX - (paddleX + paddleWidth / 2)) / (paddleWidth / 2);
  const angle = hit * Math.PI / 3;
  let dx = Math.sin(angle), dy = -Math.cos(angle);
  if (dy >= -0.001) return [];
  let x = Math.max(radius, Math.min(width - radius, landingX)), y = paddleY - radius;
  const segments = [];
  for (let bounce = 0; bounce < 4; bounce++) {
    const sideDistance = dx > 0.000001 ? (width - radius - x) / dx
      : dx < -0.000001 ? (radius - x) / dx : Infinity;
    const ceilingDistance = (radius - y) / dy;
    let distance = Math.min(sideDistance, ceilingDistance);
    let hitBrick = false;
    for (const b of blockers || []) {
      let enter = 0, exit = distance;
      for (const [pos, velocity, low, high] of [
        [x, dx, b.x - radius, b.x + b.w + radius],
        [y, dy, b.y - radius, b.y + b.h + radius]
      ]) {
        if (Math.abs(velocity) < 0.000001) {
          if (pos < low || pos > high) { enter = Infinity; break; }
        } else {
          let a = (low - pos) / velocity, z = (high - pos) / velocity;
          if (a > z) [a, z] = [z, a];
          enter = Math.max(enter, a); exit = Math.min(exit, z);
          if (enter > exit) break;
        }
      }
      if (enter > 0.000001 && enter <= exit && enter < distance) {
        distance = enter; hitBrick = true;
      }
    }
    if (!Number.isFinite(distance) || distance < 0) break;
    const nextX = x + dx * distance, nextY = y + dy * distance;
    segments.push({ x1:x, y1:y, x2:nextX, y2:nextY, hit:hitBrick });
    x = nextX; y = nextY;
    if (hitBrick || ceilingDistance <= sideDistance) break;
    dx = -dx;
  }
  return segments;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rallyLandingX, rallyLaunchVelocity, rallyCeilingVelocity, rallyBouncePreview };
}
