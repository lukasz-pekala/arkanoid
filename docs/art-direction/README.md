# Orbital salvage

The art direction combines dark blue space, turquoise instrument lighting and warm planetary surfaces. The original drydock illustration lives in `src/art/orbital-drydock.svg` and is embedded in the single-file build.

- [Main menu](menu.png)
- [Playfield](gameplay.png)

The playfield uses a cached, deterministic backdrop. Hull detailing is shared with the brick guide. The ships and asteroids retain their existing collision geometry.

The sound palette uses Web Audio synthesis for impacts, interface feedback and pickups. The score contains four arrangements of a shared orbital motif.

| Track | Tempo | Character |
| --- | --- | --- |
| Drydock Signal | 108 BPM | Balanced orbital pulse |
| Ion Tides | 96 BPM | Spacious, slower phrasing |
| Vector Run | 126 BPM | Fast arpeggios and percussion |
| Umbra Relay | 104 BPM | Darker, restrained pulse |

During play, the arpeggio enters in bar 3 and the detuned synth enters in bar 5, swelling over the next four bars. Automatic selection rotates every two sectors and uses Vector Run for the flight scene. Sound settings also offer a fixed track and a separate music and ambience toggle. Audio starts after browser interaction and follows the master volume and mute controls.

Listen to the 24-second stereo previews of [Drydock Signal](../soundtrack/orbital-salvage-drydock-signal.wav), [Ion Tides](../soundtrack/orbital-salvage-ion-tides.wav), [Vector Run](../soundtrack/orbital-salvage-vector-run.wav) and [Umbra Relay](../soundtrack/orbital-salvage-umbra-relay.wav). They use the same synthesizer voices as the game. Regenerate them with `node scripts/render-soundtrack.mjs`, using `SMOKE_BROWSER` to specify a Chrome or Chromium executable.

Run `node scripts/capture-art.mjs` to refresh the screenshots. Set `SMOKE_BROWSER` to a Chrome or Chromium executable if needed.
