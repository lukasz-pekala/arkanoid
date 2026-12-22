  // ---------- Sound (lightweight WebAudio beeps, no external assets) ----------
  let audioCtx = null;
  let muted = false;
  let volume = 0.7; // 0..1 master volume multiplier, independent of the mute toggle
  // Every sound in this file used to connect straight to audioCtx.destination, which is fine
  // for one beep at a time but sums linearly the moment several fire in the same instant —
  // e.g. a blast catching 5+ bricks fires 5+ full-volume brickBreak tones AND the explosion's
  // own boom/crackle, all in the same frame. Linear summing at that point just clips/distorts
  // instead of getting louder, which reads as harsh. masterBus is a shared compressor every
  // sound routes through instead — it gently glues simultaneous sounds together (louder
  // moments get denser, not distorted) the way a real mix bus would, without needing to touch
  // each individual sound's own volume.
  let masterBus = null;
  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return;
    }
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterBus = audioCtx.createDynamicsCompressor();
      masterBus.threshold.value = -20;
      masterBus.knee.value = 14;
      masterBus.ratio.value = 6;
      masterBus.attack.value = 0.003;
      masterBus.release.value = 0.18;
      masterBus.connect(audioCtx.destination);
    } catch (e) { audioCtx = null; masterBus = null; }
  }
  function beep(freq, dur, type, vol) {
    if (muted || volume <= 0) return;
    ensureAudio();
    if (!audioCtx) return;
    try {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'square';
      osc.frequency.value = freq;
      const now = audioCtx.currentTime;
      gain.gain.setValueAtTime((vol || 0.16) * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain); gain.connect(masterBus);
      osc.start(now);
      osc.stop(now + dur);
    } catch (e) { /* ignore */ }
  }
  function playJingle(notes) { // notes: [{freq, delay, dur, type}]
    if (muted || volume <= 0) return;
    ensureAudio();
    if (!audioCtx) return;
    for (const n of notes) {
      try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = n.type || 'triangle';
        osc.frequency.value = n.freq;
        const start = audioCtx.currentTime + n.delay;
        gain.gain.setValueAtTime((n.vol || 0.16) * volume, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
        osc.connect(gain); gain.connect(masterBus);
        osc.start(start);
        osc.stop(start + n.dur);
      } catch (e) { /* ignore */ }
    }
  }
  // A cached buffer of white noise, reused by every noise-based sound below instead of
  // regenerating fresh random samples per call. Every oscillator-based sound above is a pure
  // tone (beep/playJingle) — fine for blips and jingles, but an explosion or a rocket's engine
  // whoosh reads as flat and synthetic without an actual noise component underneath it, the
  // same way a real explosion is mostly a broadband crack/rumble, not a musical note.
  let noiseBuffer = null;
  function getNoiseBuffer() {
    ensureAudio();
    if (!audioCtx) return null;
    if (noiseBuffer) return noiseBuffer;
    const len = audioCtx.sampleRate * 2; // 2s — plenty to loop for a sustained whoosh, or slice for a one-shot burst
    noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }
  // One-shot filtered-noise transient — the percussive "crack"/"crackle"/"puff" layer that sits
  // under or alongside a tonal beep/jingle. opts: { filterType, freq, freqFrom, freqTo, Q, dur,
  // vol }. A freqFrom/freqTo pair sweeps the filter's cutoff across the sound's lifetime (e.g.
  // a bright crack collapsing into a dull rumble); freq alone holds it static.
  function noiseBurst(opts) {
    opts = opts || {};
    if (muted || volume <= 0) return;
    const buf = getNoiseBuffer();
    if (!buf) return;
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filter = audioCtx.createBiquadFilter();
      filter.type = opts.filterType || 'lowpass';
      if (opts.Q != null) filter.Q.value = opts.Q;
      const now = audioCtx.currentTime;
      const dur = opts.dur || 0.3;
      const freqFrom = opts.freqFrom != null ? opts.freqFrom : (opts.freq || 1000);
      const freqTo = opts.freqTo != null ? opts.freqTo : freqFrom;
      filter.frequency.setValueAtTime(freqFrom, now);
      if (freqTo !== freqFrom) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqTo), now + dur);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime((opts.vol != null ? opts.vol : 0.2) * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter); filter.connect(gain); gain.connect(masterBus);
      src.start(now);
      src.stop(now + dur);
    } catch (e) { /* ignore */ }
  }
  // A sustained, LOOPING filtered-noise "engine" whoosh — every other sound in this file is a
  // one-shot fire-and-forget call, but a rocket in flight needs an ongoing sound for as long as
  // it's actually airborne. Returns a handle with .stop() (or null if audio is unavailable/
  // muted, in which case there's nothing to stop). The caller is responsible for calling
  // .stop() exactly once the rocket dies — on brick impact, on leaving the screen, or on a
  // hard game reset — or the loop just keeps hissing forever with nothing to end it.
  // ROCKET_RAMP_TIME (used below) is declared later in the file as a plain top-level const —
  // safe to reference here because, like every other forward-reference in this codebase, this
  // function is only ever called after that declaration has already run at script-init time.
  function startRocketFlightLoop() {
    if (muted || volume <= 0) return null;
    const buf = getNoiseBuffer();
    if (!audioCtx || !buf) return null;
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.9;
      const gain = audioCtx.createGain();
      const now = audioCtx.currentTime;
      // Filter sweeps low->high alongside the rocket's own launch->cruise speed ramp, so the
      // whoosh audibly "spools up" instead of starting at full pitch the instant it fires.
      filter.frequency.setValueAtTime(500, now);
      filter.frequency.linearRampToValueAtTime(1500, now + ROCKET_RAMP_TIME);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.09 * volume, now + 0.06);
      src.connect(filter); filter.connect(gain); gain.connect(masterBus);
      src.start(now);
      let stopped = false;
      return {
        stop() {
          if (stopped) return;
          stopped = true;
          try {
            const t = audioCtx.currentTime;
            gain.gain.cancelScheduledValues(t);
            gain.gain.setValueAtTime(gain.gain.value, t);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
            src.stop(t + 0.12);
          } catch (e) { /* ignore */ }
        }
      };
    } catch (e) { return null; }
  }
  // Three voiced syllables generated with a vocal-tract filter bank. A cooldown
  // keeps a pile of collected gifts from stacking overlapping voices.
  let lastSantaLaughAt = -Infinity;
  function santaLaugh() {
    if (muted || volume <= 0) return;
    ensureAudio();
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    if (now - lastSantaLaughAt < 2.2) return;
    lastSantaLaughAt = now;
    const notes = [150, 164, 182];
    for (let i=0; i<notes.length; i++) {
      const start = now + i*.25, duration = .21;
      const voice = audioCtx.createOscillator(), envelope = audioCtx.createGain();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(notes[i]*.88, start);
      voice.frequency.exponentialRampToValueAtTime(notes[i]*1.09, start+.075);
      voice.frequency.exponentialRampToValueAtTime(notes[i], start+duration);
      envelope.gain.setValueAtTime(.0001,start);
      envelope.gain.exponentialRampToValueAtTime(.045*volume,start+.025);
      envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
      envelope.connect(masterBus);
      const filters = [570, 950, 2400].map((frequency,j) => {
        const filter = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
        filter.type = 'bandpass'; filter.frequency.value = frequency; filter.Q.value = 5;
        gain.gain.value = [1,.55,.18][j];
        voice.connect(filter); filter.connect(gain); gain.connect(envelope);
        return [filter,gain];
      });
      voice.onended = () => {
        voice.disconnect(); envelope.disconnect();
        for (const [filter,gain] of filters) { filter.disconnect(); gain.disconnect(); }
      };
      voice.start(start); voice.stop(start+duration+.01);
    }
  }
  const sfx = {
    santaLaugh,
    snowLaunch: () => resonantCue('snowLaunch', [
      { freq: 210, end: 100, dur: .13, vol: .09, type: 'triangle' }
    ], { from: 1500, to: 400, dur: .14, vol: .06 }),
    winterBell: () => resonantCue('winterBell', [
      { freq: 784, end: 780, dur: .18, vol: .06 },
      { freq: 1176, delay: .04, dur: .21, vol: .035 },
      { freq: 1568, delay: .08, dur: .25, vol: .025 }
    ]),
    winterIce: () => resonantCue('winterIce', [
      { freq: 1450, end: 970, dur: .13, vol: .045 },
      { freq: 2100, end: 1500, delay: .025, dur: .18, vol: .025 }
    ], { from: 4500, to: 1300, dur: .09, vol: .045 }),
    // Pitch rises a step per combo tier (0-4), so a hot streak audibly climbs instead of
    // sounding identical to the very first hit of a run. Takes the raw combo count (not a
    // pre-bucketed tier) and buckets it here via Math.min(..., 4).
    paddleHit: (combo) => impactCue('paddle', combo),
    brickHit: () => impactCue('hit'),
    // Pitched by the broken brick's HP-tier index (0=red/lowest .. 4=blue/highest), so a
    // level's brick-break chatter has some melodic variety instead of one flat note.
    brickBreak: (tier) => impactCue('break', tier),
    bankWall: () => impactCue('bankWall'),
    bankReturn: () => impactCue('bankReturn'),
    salvageBeacon: () => resonantCue('salvageBeacon', [
      { freq: 620, dur: 0.23, vol: 0.045 }, { freq: 830, delay: 0.16, dur: 0.3, vol: 0.035 }
    ]),
    fire: () => beep(180, 0.05, 'sawtooth', 0.10),
    // A heavier, lower "whump" for the Rocket Launcher — distinct from the cannon's quick
    // sawtooth blip, reads as launching something with actual mass behind it. Layered with a
    // short lowpass noise puff (the physical "whoosh of exhaust" a pair of pure tones alone
    // can't sell) so the launch itself has some weight to match the ground-scorch VFX it fires
    // alongside (see fireAction()).
    rocketLaunch: () => {
      playJingle([{ freq: 90, delay: 0, dur: 0.09, type: 'sawtooth', vol: 0.16 }, { freq: 60, delay: 0.06, dur: 0.14, type: 'sawtooth', vol: 0.12 }]);
      noiseBurst({ filterType: 'lowpass', freqFrom: 2200, freqTo: 500, dur: 0.2, vol: 0.17 });
    },
    // Sustained engine whoosh for as long as a rocket projectile is actually airborne — see
    // startRocketFlightLoop() above for why this is the one sfx entry that isn't fire-and-
    // forget. Returns a handle ({ stop() }) or null (audio unavailable/muted) — the caller
    // holds onto it and calls .stop() itself once the rocket dies, instead of just invoking
    // this again the way every other sfx entry is called.
    rocketFlightStart: () => startRocketFlightLoop(),
    // A short denial blip for pressing fire/switch on something that can't respond right now
    // (an unowned weapon slot, or firing with an empty magazine) — distinct from silence, which
    // reads as "did my input even register?"
    weaponDenied: () => beep(140, 0.05, 'square', 0.07),
    capsule: () => impactCue('pickup'),
    lifeLost: () => beep(100, 0.3, 'sawtooth', 0.18),
    levelClear: () => playJingle([{ freq: 523, delay: 0, dur: 0.12 }, { freq: 659, delay: 0.1, dur: 0.12 }, { freq: 784, delay: 0.2, dur: 0.22 }]),
    shipHit: () => beep(90, 0.25, 'sawtooth', 0.18),
    asteroidBreak: () => beep(440, 0.07, 'triangle', 0.13),
    purchase: () => beep(880, 0.1, 'sine', 0.14),
    // A bassy tone plus a short cracking noise burst underneath it — the tone alone read as a
    // musical "boop" rather than an actual detonation; the noise layer is what sells the
    // percussive crack a real small blast has.
    // BUGFIX: the noise layer used to open at 2400Hz — nearly unfiltered broadband noise,
    // which is bright/hissy rather than a "thud." Dropped the whole sweep well into low/mid
    // territory so it reads as a compact thump, not a firework-style sparkle.
    explosion: () => {
      beep(75, 0.28, 'sawtooth', 0.22);
      noiseBurst({ filterType: 'lowpass', freqFrom: 950, freqTo: 220, dur: 0.22, vol: 0.15, Q: 0.7 });
    },
    gameOver: () => playJingle([{ freq: 300, delay: 0, dur: 0.18, type: 'sawtooth' }, { freq: 220, delay: 0.16, dur: 0.18, type: 'sawtooth' }, { freq: 140, delay: 0.32, dur: 0.35, type: 'sawtooth' }]),
    iceCrack: () => playJingle([{ freq: 1500, delay: 0, dur: 0.05, type: 'sine', vol: 0.11 }, { freq: 1100, delay: 0.035, dur: 0.09, type: 'sine', vol: 0.09 }]),
    metalClank: () => beep(160, 0.08, 'square', 0.13),
    goldBreak: () => playJingle([{ freq: 784, delay: 0, dur: 0.06, type: 'sine', vol: 0.12 }, { freq: 988, delay: 0.05, dur: 0.06, type: 'sine', vol: 0.12 }, { freq: 1319, delay: 0.1, dur: 0.18, type: 'sine', vol: 0.13 }]),
    // A fast crackling buzz (rapid, jittery notes rather than a clean tone) for a Conductor's
    // chain zap — distinct from the warm/soft iceCrack/goldBreak jingles, reads as electrical.
    electricZap: () => playJingle([
      { freq: 2600, delay: 0, dur: 0.03, type: 'square', vol: 0.1 },
      { freq: 1700, delay: 0.025, dur: 0.03, type: 'sawtooth', vol: 0.09 },
      { freq: 3100, delay: 0.05, dur: 0.025, type: 'square', vol: 0.08 },
      { freq: 2100, delay: 0.075, dur: 0.04, type: 'sawtooth', vol: 0.1 },
      { freq: 3400, delay: 0.11, dur: 0.03, type: 'square', vol: 0.07 }
    ]),
    // A warm, unhurried rising triad (longer and softer than goldBreak's quick sparkle) —
    // Extra Life is rare enough that it deserves its own distinct "big moment" jingle rather
    // than the default capsule blip.
    extraLife: () => playJingle([
      { freq: 523, delay: 0, dur: 0.12, type: 'triangle', vol: 0.14 },
      { freq: 659, delay: 0.1, dur: 0.12, type: 'triangle', vol: 0.14 },
      { freq: 784, delay: 0.2, dur: 0.14, type: 'triangle', vol: 0.15 },
      { freq: 1047, delay: 0.32, dur: 0.3, type: 'sine', vol: 0.16 }
    ]),
    // A soft, unobtrusive tick for "this is about to run out" — quiet enough not to be
    // annoying at 2s and 1s remaining on a paddle weapon/buff/hazard.
    expiryTick: () => beep(1000, 0.05, 'sine', 0.07),
    // One-shot cues for the ball's fast/slow status kicking in — an ascending chirp for
    // Hyper Ball (unwelcome, speeding up) and a descending one for Slow Ball (a bonus,
    // slowing down). Replaces a former continuous drone that played for the whole duration
    // of the effect (read as an annoying constant buzz) with a single clear cue at the
    // moment the status is applied, same as every other capsule pickup.
    speedUp: () => playJingle([{ freq: 440, delay: 0, dur: 0.06, type: 'triangle', vol: 0.11 }, { freq: 700, delay: 0.05, dur: 0.09, type: 'triangle', vol: 0.12 }]),
    slowDown: () => playJingle([{ freq: 700, delay: 0, dur: 0.06, type: 'triangle', vol: 0.11 }, { freq: 340, delay: 0.05, dur: 0.13, type: 'triangle', vol: 0.11 }]),
    // One quick rising blip per zapped brick (capped below), so a Conductor's chain has
    // audio scale matching the cascade size instead of always sounding the same.
    chainRise: (n) => {
      const count = Math.max(1, Math.min(n, 8));
      const notes = [];
      for (let i = 0; i < count; i++) {
        notes.push({ freq: 500 + i * 90, delay: i * 0.045, dur: 0.05, type: 'sine', vol: 0.09 });
      }
      playJingle(notes);
    },
    // A bigger, longer, layered boom + rumble tail for a blast that caught several bricks
    // (the default single-brick pop is the existing top-level `explosion` above).
    // Same tonal boom as before, PLUS two noise layers doing the actual "explosion" heavy
    // lifting: a low crack right at the moment of impact, and a longer lowpass sweep
    // collapsing into a dull rumble — together they're what turn "three low notes" into
    // something that actually sounds like debris and a shockwave, not just a bass drop.
    // BUGFIX: both noise layers used to sit far too high (a 1500Hz bandpass crack, a sweep
    // opening at 3200Hz — i.e. almost unfiltered broadband noise). Bright noise like that
    // reads as a sparkly crackle — a firework, not a blast — no matter how deep the tonal
    // layer underneath it is. Dropped both well into thud/rumble territory instead.
    explosionBig: () => {
      playJingle([
        { freq: 65, delay: 0, dur: 0.4, type: 'sawtooth', vol: 0.24 },
        { freq: 45, delay: 0.04, dur: 0.45, type: 'sawtooth', vol: 0.18 },
        { freq: 95, delay: 0, dur: 0.12, type: 'square', vol: 0.1 }
      ]);
      noiseBurst({ filterType: 'bandpass', freq: 650, Q: 1.2, dur: 0.13, vol: 0.13 });
      noiseBurst({ filterType: 'lowpass', freqFrom: 1000, freqTo: 120, dur: 0.55, vol: 0.24, Q: 0.6 });
    },
    // A bigger, brassier version of levelClear (defined above) for a standout clear.
    levelClearBig: () => playJingle([
      { freq: 523, delay: 0, dur: 0.14, type: 'triangle', vol: 0.16 },
      { freq: 659, delay: 0.09, dur: 0.14, type: 'triangle', vol: 0.16 },
      { freq: 784, delay: 0.18, dur: 0.14, type: 'triangle', vol: 0.17 },
      { freq: 1047, delay: 0.27, dur: 0.18, type: 'triangle', vol: 0.18 },
      { freq: 784, delay: 0.27, dur: 0.18, type: 'sawtooth', vol: 0.07 },
      { freq: 1319, delay: 0.42, dur: 0.35, type: 'sine', vol: 0.18 }
    ]),
    // A very light tap for menu/UI buttons — quiet enough to sit under any button's own,
    // more specific sound (e.g. a shop purchase chime) without fighting it.
    uiClick: () => impactCue('ui'),
    // A soft two-note thump (not a beep) at 1 life remaining — tension without being shrill.
    lowLifePulse: () => playJingle([{ freq: 90, delay: 0, dur: 0.12, type: 'sine', vol: 0.1 }, { freq: 70, delay: 0.09, dur: 0.16, type: 'sine', vol: 0.09 }]),
    // A quiet single tick synced to the Extra Life capsule's own heartbeat pulse while it falls.
    heartbeatTick: () => beep(150, 0.05, 'sine', 0.06),
    // A distinct layered stinger for an asteroid-stage life loss, on top of the existing
    // shipHit collision sfx — reads as "you lost a life" the same way lifeLost does for a
    // dropped ball, but with its own lower/harsher color so the two are never confused.
    fleetLifeLost: () => playJingle([{ freq: 80, delay: 0, dur: 0.22, type: 'square', vol: 0.16 }, { freq: 55, delay: 0.1, dur: 0.3, type: 'sawtooth', vol: 0.14 }]),
    // A soft chime when the ball crosses from one paddle's side to the other in co-op without
    // being lost — a little audio "nice save, your turn" between teammates.
    paddleAssist: () => playJingle([{ freq: 660, delay: 0, dur: 0.07, type: 'sine', vol: 0.08 }, { freq: 880, delay: 0.05, dur: 0.09, type: 'sine', vol: 0.09 }]),
    // A quick, quiet blip for a minor achievement vs. a bigger fanfare (reuses extraLife's
    // rising-triad shape) for a major/milestone one.
    achievementMinor: () => beep(760, 0.07, 'sine', 0.1),
    achievementMajor: () => playJingle([
      { freq: 523, delay: 0, dur: 0.1, type: 'triangle', vol: 0.13 },
      { freq: 659, delay: 0.08, dur: 0.1, type: 'triangle', vol: 0.13 },
      { freq: 784, delay: 0.16, dur: 0.1, type: 'triangle', vol: 0.14 },
      { freq: 1047, delay: 0.26, dur: 0.26, type: 'sine', vol: 0.15 }
    ]),
    // Every 10,000 points, a short ascending three-note chime — separate from any other cue
    // so a milestone reads as "score", not as a pickup or a kill.
    scoreMilestone: () => playJingle([{ freq: 1047, delay: 0, dur: 0.08, type: 'sine', vol: 0.12 }, { freq: 1319, delay: 0.07, dur: 0.08, type: 'sine', vol: 0.12 }, { freq: 1568, delay: 0.14, dur: 0.16, type: 'sine', vol: 0.13 }])
  };

