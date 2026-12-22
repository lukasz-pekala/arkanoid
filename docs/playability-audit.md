# Playability and feedback audit

## Findings and changes

| Area | Finding | Change |
| --- | --- | --- |
| Launch | A random angle made repeated attempts difficult to aim. | Paddle position now controls the launch angle, with a visible direction guide. |
| Tracking | Side-wall reflections made the landing point hard to anticipate. | A short marker predicts the paddle intercept, including side-wall bounces. |
| Rally | Side-wall banks had no distinct reward. | A return that banks off a side wall and hits a brick earns 50 points and 4 special charge, once per paddle return. |
| Endgame | Near-vertical balls could stay in an empty column. | Ceiling bounces add a small lateral component when needed, preserving speed. After eight seconds without a break, the final three targets receive a beacon. |
| SFX | Ordinary breaks played a hit cue and a break cue together. | Ordinary breaks now use the break cue alone. Banks and the endgame beacon have short, distinct cues. |
| VFX | Big-blast color overlays could obscure the whole field. | Color accents stay at the perimeter. Brick impacts use bounded local ripples and moving balls have a short tail. |

The guide predicts free flight to the paddle and cannot account for a brick collision before the intercept. Reduced motion and reduced flash settings damp the new effects. Bank rewards change scores, so older local high scores remain visible but are not directly comparable to new runs.

## Validation

Physics and bank reward rules have automated tests. The browser smoke test covers launch, pause, restart and Daily Challenge. These checks do not measure enjoyment or balance in human play; the bank bonus and eight-second beacon are initial tuning values.
