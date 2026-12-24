  // Co-op counters are kept separately from the shared score and campaign progress.
  function createCoopStats() {
    return { red: { returns: 0, assists: 0 }, green: { returns: 0, assists: 0 } };
  }
  let coopStats = createCoopStats();
  function recordCoopReturn(player, previousPlayer, mode) {
    if (mode === 'single' || !Object.hasOwn(coopStats, player)) return;
    coopStats[player].returns++;
    if (previousPlayer && previousPlayer !== player && Object.hasOwn(coopStats, previousPlayer)) {
      coopStats[player].assists++;
    }
  }
  function snapshotCoopStats() {
    return { red: { ...coopStats.red }, green: { ...coopStats.green } };
  }
  function restoreCoopStats(snapshot) {
    coopStats = createCoopStats();
    if (!snapshot) return;
    for (const player of ['red', 'green']) {
      for (const field of ['returns', 'assists']) {
        const n = snapshot[player]?.[field];
        if (Number.isSafeInteger(n) && n >= 0) coopStats[player][field] = n;
      }
    }
  }
