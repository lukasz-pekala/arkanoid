  // Co-op counters are kept separately from the shared score and campaign progress.
  function createCoopStats() {
    return { red: { returns: 0, assists: 0 }, green: { returns: 0, assists: 0 } };
  }
  let coopStats = createCoopStats();
  function recordCoopReturn(player, previousPlayer, mode) {
    if (mode === 'single' || !Object.hasOwn(coopStats, player)) return false;
    coopStats[player].returns++;
    const assist = !!previousPlayer && previousPlayer !== player && Object.hasOwn(coopStats, previousPlayer);
    if (assist) coopStats[player].assists++;
    return assist;
  }
  function handleCoopPaddleReturn(ballLike, player) {
    if (gameMode === 'single' || !Object.hasOwn(coopStats, player)) return;
    const assist = recordCoopReturn(player, ballLike.lastCoopPaddle, gameMode);
    ballLike.lastCoopPaddle = player;
    if (!assist) return;
    sfx.paddleAssist();
    if (paddleAssistCalloutCount < PADDLE_ASSIST_CALLOUT_MAX) {
      paddleAssistCalloutCount++;
      showToast('Nice assist! Ball crossed paddles');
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
