# Balance report — classic campaign

## Method

The deterministic T11 model was run for levels 1–15, seeds 0–99, for each
difficulty. A separate 30-level run measured upgrade completion. Reproduce
individual scenarios with `simulate` from `scripts/balance-simulation.cjs`.
The model counts occupied grid cells as destroyed and awards one core per cell.
At each third level it purchases the cheapest affordable remaining stat upgrade.

## Results

All four difficulties produce the same modeled core progression. The 15-level
run contains 633 occupied cells. The table shows the balance after shopping.

| Level | Cores remaining | Upgrades bought that visit |
| --- | ---: | ---: |
| 3 | 14 | 3 |
| 6 | 43 | 2 |
| 9 | 29 | 3 |
| 12 | 72 | 1 |
| 15 | 28 | 2 |
| 18 | 67 | 1 |
| 21 | 54 | 1 |
| 24 | 197 | 0 |

All 13 stat upgrades are purchased by level 21 under this policy. At level 15
the model has 3/4 paddle, 2/3 cannon damage, 3/3 drop rate and 3/3 ship speed.

Mean hypothetical capsule rolls over 100 seeds, per 15-level run

| Difficulty | Bonuses | Hazards |
| --- | ---: | ---: |
| Easy | 217.12 | 18.44 |
| Medium | 126.79 | 51.62 |
| Hard | 83.57 | 87.54 |
| Very hard | 52.19 | 107.64 |

## Interpretation and limitations

The model shows increasing hazard pressure and decreasing bonus availability
with difficulty. The upgrade-only spending policy leaves accumulating cores
after completion. Actual balances will differ. Occupied cells include walls
and the model does not simulate repair, brick types, weapon or life purchases,
flight rewards, bonus collection, deaths, retries, boss attacks or physics.
It does not apply the purchased drop-rate upgrade to capsule rolls. The
modeled probabilities are independent per cell and use mirrored preset values.
The model excludes holiday levels and does not measure real player outcomes.
The modeled 21-level completion is later than the approximate 12–13 level
estimate in the upgrade source comments, under this specific policy.

## Recommendations

- Keep current tuning until playtest data establishes actual core spending and
  upgrade completion times.
- Measure cores earned and spent by category, level reached, and collected
  bonuses/hazards separately for each difficulty.
- Extend the simulation with weapon purchases, flight rewards and effective
  drop rates before making economy recommendations.
- Check mirrored definitions against game constants when tuning changes.
