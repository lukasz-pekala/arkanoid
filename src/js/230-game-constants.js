  // ---------- Game constants ----------
  const PADDLE_Y = H - 40;
  const PADDLE_W_BASE = 110, PADDLE_H = 14;
  const SOLO_WIDTH_MULT = 1.7; // single-mode paddle is one full-width paddle
  let PADDLE_W = PADDLE_W_BASE;
  const BALL_R = 8;
  const BALL_SPEED_BASE = 400;      // lowered from 411 per user feedback that the ball felt too fast
  const BALL_SPEED_INCREMENT = 15;  // per-level speedup, lowered from 20 to soften the late-level ramp
  const BARRIER_Y = H - 6;
  const BRICK_ROWS = 5, BRICK_COLS = 10;
  const BRICK_W = 78, BRICK_H = 24, BRICK_GAP = 6;
  const BRICK_TOP = 70;
  const BRICK_LEFT = (W - (BRICK_COLS * (BRICK_W + BRICK_GAP) - BRICK_GAP)) / 2;

  const BRICK_COLORS = ['#e77968', '#e8a65e', '#d2bd67', '#5eb99c', '#62aec9'];

  // ---------- Seeded RNG (level layouts are deterministic per level+difficulty so
  // "beat your best score/time" comparisons on a replayed level are actually fair —
  // in-run randomness like capsule drops still uses Math.random as before) ----------
  //@include pure/rng.js

  // Daily Challenge ignores mode/difficulty in its seed — same brick layout for every
  // player on a given calendar day, which is the whole point of a shared daily leaderboard.
  function levelRng(n) {
    return mulberry32(levelSeed(n, { dailyChallengeActive, difficulty, gameMode, dailySeedNum: dailyRunSeed ?? dailySeedNumber() }));
  }

