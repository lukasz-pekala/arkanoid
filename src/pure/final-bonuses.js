function hasPendingFinalBonuses(bricks, capsules, capsuleInfo) {
  return bricks.every(b => !b.alive || b.type === 'wall') &&
    capsules.some(c => !c.caught && capsuleInfo[c.type]?.kind === 'bonus');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { hasPendingFinalBonuses };
}
