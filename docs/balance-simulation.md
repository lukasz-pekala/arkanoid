# Balance simulation

Run `node scripts/balance-simulation.cjs` for JSON lines by difficulty.
Run `node --test test/t11-simulations.test.js` for model checks.

The model counts occupied classic grid cells, awards one core per cell and
samples independent hypothetical capsule rolls using a seeded PRNG. It assumes
every cell is destroyed, no walls, no missed drops, no deaths, and a shop
visit every three levels. Purchases follow a cheapest-upgrade-first policy.
Difficulty and upgrade definitions are mirrored from the game and should be
reviewed when tuning changes. The model omits weapon purchases, drop-rate
upgrade effects, holiday levels, level repair, physics, and boss attacks.
These outputs describe a simplified economy scenario, not measured player
performance. Use multiple seeds when comparing drop counts. T14 can summarize
core balances, purchases and sampled drops with these limitations.
