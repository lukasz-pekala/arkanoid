// Campaign rules are independent of daily modifiers and rendering.
const HOLIDAY_LEVEL_RULES = [
  { ice: 0.20, reward: 20 },
  { ice: 0.30, reward: 5 },
  { ice: 0.50, reward: 10, minGold: 2 },
  { ice: 0.30, reward: 10, bossHp: 10, firstHazard: 4, hazardMin: 7, hazardSpread: 3 },
  { ice: 0.60, reward: 0, softenEndgame: true }
];

const classicCampaign = {
  id: 'classic',
  levelRules(n, difficulty, cycle) {
    const rows = 5 + Math.min(2, Math.floor((n - 1) / 2));
    const boss = n % 5 === 0 && rows === 7;
    return {
      rows, boss, grid: boss ? 'boss' : 'classic',
      ice: difficulty.impedimentChance * 0.6,
      bossHp: 18 + n, firstHazard: 2.5, hazardMin: 5, hazardSpread: 3,
      reward: 0, minGold: 0, snowContents: false, softenEndgame: false,
      next: n % cycle === 0 ? 'flight' : 'continue'
    };
  }
};
const holidayCampaign = {
  id: 'holiday',
  levelRules(n) {
    const rule = HOLIDAY_LEVEL_RULES[n - 1];
    if (!rule) throw new RangeError('Invalid holiday level: ' + n);
    return {
      rows: n === 4 ? 7 : 5 + Math.min(2, Math.floor((n - 1) / 2)),
      boss: n === 4, grid: 'holiday', bossHp: 10, firstHazard: 4,
      hazardMin: 7, hazardSpread: 3, minGold: 0, snowContents: n === 1,
      softenEndgame: false, ...rule, next: n === 5 ? 'gifts' : 'shop'
    };
  }
};
function campaignStrategy(isHoliday) {
  return isHoliday ? holidayCampaign : classicCampaign;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { campaignStrategy };
}
