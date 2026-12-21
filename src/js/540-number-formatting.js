  // ---------- Number formatting ----------
  // Shared thousands-separated formatter so scores/cores read consistently everywhere they're
  // shown — the level-milestone toast already used toLocaleString() while the HUD, level-clear
  // breakdown, shop, and level-select screens all displayed the same kind of numbers raw.
  function fmtNum(n) { return Math.round(n).toLocaleString(); }

