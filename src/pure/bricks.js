// Pure level-layout generation — which grid cells hold a brick, for a given level number.
//
// Single source of truth (see the note at the top of rng.js — same build inlining applies here). No closure state, no DOM: rows/cols/n go in, a boolean grid comes out.

// Each pattern returns true/false for whether cell (r, c) — out of a `rows`x`cols` grid —
// holds a brick. Cycled by level number so consecutive levels actually look different.
const LEVEL_PATTERNS = [
  () => true, // full grid
  (r, c, rows, cols) => { // pyramid, widening toward the bottom row
    const width = Math.max(1, Math.round((r + 1) / rows * cols));
    const start = Math.floor((cols - width) / 2);
    return c >= start && c < start + width;
  },
  (r, c, rows, cols) => { // diamond
    const rMid = (rows - 1) / 2, cMid = (cols - 1) / 2;
    const rd = Math.abs(r - rMid) / (rows / 2), cd = Math.abs(c - cMid) / (cols / 2);
    return (rd + cd) <= 1.05;
  },
  (r, c) => (r + c) % 2 === 0, // checkerboard
  (r, c, rows, cols) => r === 0 || r === rows - 1 || c === 0 || c === cols - 1, // hollow frame
  (r, c) => (c % 3) !== 2, // vertical columns with gaps
  (r, c) => { // zigzag
    const offset = r % 2 === 0 ? 0 : 2;
    return (c + offset) % 4 < 3;
  },
  (r, c, rows, cols) => { // fortress: dense core, sparser ring
    const rMid = (rows - 1) / 2, cMid = (cols - 1) / 2;
    if (Math.abs(r - rMid) <= 1 && Math.abs(c - cMid) <= 2) return true;
    return (r + c) % 2 === 0;
  }
];

function brickGrid(rows, cols, n) {
  const pattern = LEVEL_PATTERNS[(n - 1) % LEVEL_PATTERNS.length];
  const grid = [];
  let any = false;
  for (let r = 0; r < rows; r++) {
    grid.push([]);
    for (let c = 0; c < cols; c++) {
      const on = !!pattern(r, c, rows, cols);
      grid[r].push(on);
      any = any || on;
    }
  }
  if (!any) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) grid[r][c] = true; // safety net
  return grid;
}

// A deliberate, hand-authored, left-right-symmetric pictorial layout (an "invader" silhouette)
// used every 5th level instead of the usual procedural patterns — the level itself reads as a
// boss encounter before a single hit is thrown. Exactly BRICK_ROWS+2 rows by design, matching
// the row count buildLevel always settles on once n >= 5.
const BOSS_PATTERN_ROWS = [
  '...XXXX...',
  '.XXXXXXXX.',
  'XX.XXXX.XX',
  'XXXXXXXXXX',
  '..X.XX.X..',
  '.X.X..X.X.',
  'X.X....X.X'
];
function bossBrickGrid() {
  return BOSS_PATTERN_ROWS.map(row => row.split('').map(ch => ch === 'X'));
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LEVEL_PATTERNS, brickGrid, BOSS_PATTERN_ROWS, bossBrickGrid };
}
