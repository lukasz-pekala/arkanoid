// Pure Daily Challenge streak math.
//
// Single source of truth, inlined into the game by scripts/build.js (see
// `//@include pure/streak.js` in src/js/165-daily-streak.js) and unit-tested in Node.
// Everything here takes explicit YYYY-MM-DD date keys (the same shape dailyDateKey()
// produces) so tests can pin any calendar sequence — including month/year boundaries
// and leap days — without a clock. No DOM, no localStorage.

function streakDayNumber(key) {
  if (typeof key !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / 86400000;
}

// Whole days from aKey to bKey (b - a): 1 = consecutive days, 0 = same day, negative = earlier.
function streakDayDiff(aKey, bKey) {
  const a = streakDayNumber(aKey), b = streakDayNumber(bKey);
  if (a === null || b === null) return null;
  return Math.round(b - a);
}

// Record "played the Daily Challenge on todayKey" into a previous streak record
// ({ last, streak, best } — any subset, possibly missing/garbage from old saves)
// and return the next record. Playing twice on the same day is idempotent, playing
// the next calendar day extends the streak, any longer gap (or a backwards date,
// e.g. a device clock that moved) restarts it at 1.
function nextDailyStreak(prev, todayKey) {
  const p = prev && typeof prev === 'object' ? prev : {};
  const prevStreak = Number.isFinite(p.streak) && p.streak > 0 ? Math.floor(p.streak) : 0;
  const prevBest = Number.isFinite(p.best) && p.best > 0 ? Math.floor(p.best) : 0;
  if (p.last === todayKey && prevStreak > 0) {
    return { last: todayKey, streak: prevStreak, best: Math.max(prevBest, prevStreak) };
  }
  const streak = streakDayDiff(p.last, todayKey) === 1 ? prevStreak + 1 : 1;
  return { last: todayKey, streak, best: Math.max(prevBest, streak) };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { streakDayDiff, nextDailyStreak };
}
