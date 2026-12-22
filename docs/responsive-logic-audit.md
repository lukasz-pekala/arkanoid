# Responsive and game logic audit

## Scope

Chromium was run with 12 viewport sizes, including touch emulation for phones and tablets. The audit checks the menu, playfield, burst panel, controls, pause and settings/help dialogs at the largest text setting. It checks bounds, selected overlaps and the playfield aspect ratio. The game runs entirely in the browser, so the logic review covered the client simulation and score accounting.

## Playfield after fixes

| Viewport | Playfield in CSS pixels |
| --- | --- |
| 320 × 568 | 307 × 212 |
| 390 × 844 | 374 × 258 |
| 568 × 320 | 307 × 211 |
| 700 × 350 | 373 × 257 |
| 844 × 390 | 431 × 297 |
| 768 × 1024 | 737 × 508 |
| 800 × 600 | 597 × 411 |
| 1024 × 768 | 840 × 579 |
| 1280 × 720 | 771 × 531 |
| 1440 × 900 | 1032 × 711 |
| 1920 × 1080 | 1293 × 891 |
| 2560 × 1440 | 1400 × 964 |

The smallest phones still have a limited playfield. Landscape places the burst guide and steering control beside the field when space permits. Larger desktop windows use more space, up to 1400 CSS pixels wide.

## Findings and fixes

- The fixed HUD covered the field on some desktop sizes. The layout now measures the HUD height and reserves space for it.
- Touch landscape layouts stretched the field and could overlap the slider. The field now preserves its aspect ratio and controls occupy the side areas.
- A rotate prompt covered gameplay. It was removed, and the touch pause button is now visible during play.
- Small-screen menu utility buttons covered scrolling content. They now occupy a separate top area.
- Enlarged settings and help dialogs could extend beyond the viewport. Panels now constrain their size and scroll internally.
- The burst panel remained visible after pausing. Pause and resume now refresh the HUD.
- The score breakdown omitted hit and boss points. A separate row now accounts for the remaining points.
- Conductor chain kills could leave the idle target beacon active. Chain kills now reset it.

## Reproduce

Run `npm run audit:responsive` with Chrome available. Set `SMOKE_BROWSER` to the browser executable if needed. Set `AUDIT_SCREENSHOTS` to a directory to capture menu and playfield screenshots. The script prints measurements and exits with a failure if a checked condition fails.

Also run `npm test`, `npm run check` and `npm run smoke`. The smoke test exercises the menu, play, pause, resume, restart and daily challenge flows.

These checks use browser emulation. Physical touch ergonomics, mobile browser chrome and real-device audio latency still need hands-on testing.
