  // Soft attacks, falling resonances and filtered transients form the salvage
  // palette. Repeated impacts share a short cooldown to keep chain reactions clear.
  const lastSoundAt = new Map();
  function resonantCue(name, notes, noise) {
    if (muted || volume <= 0) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    if (lastSoundAt.has(name) && now - lastSoundAt.get(name) < 0.035) return;
    lastSoundAt.set(name, now);
    try {
      for (const note of notes) {
        const start = now + (note.delay || 0);
        const osc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        const gain = audioCtx.createGain();
        const duration = note.dur;
        osc.type = note.type || 'sine';
        osc.frequency.setValueAtTime(note.freq, start);
        osc.frequency.exponentialRampToValueAtTime(note.end || note.freq, start + duration);
        filter.type = 'lowpass';
        filter.frequency.value = note.cutoff || 2400;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, note.vol * volume), start + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(filter); filter.connect(gain); gain.connect(masterBus);
        osc.onended = () => { osc.disconnect(); filter.disconnect(); gain.disconnect(); };
        osc.start(start); osc.stop(start + duration + 0.01);
      }
      if (noise) noiseBurst({ filterType: 'lowpass', freqFrom: noise.from, freqTo: noise.to,
        dur: noise.dur, vol: noise.vol, Q: 0.7 });
    } catch (e) { /* Audio may be unavailable in embedded browsers. */ }
  }
  function impactCue(kind, value) {
    const tier = Math.min(4, Math.max(0, value || 0));
    if (kind === 'paddle') {
      const f = 230 * Math.pow(2, tier / 12);
      resonantCue(kind, [{ freq: f, end: f * 0.72, dur: 0.10, vol: 0.13, type: 'triangle' },
        { freq: f * 2.01, end: f * 1.8, dur: 0.055, vol: 0.045 }]);
    } else if (kind === 'hit') {
      resonantCue(kind, [{ freq: 390, end: 260, dur: 0.065, vol: 0.09, type: 'triangle' }],
        { from: 1400, to: 480, dur: 0.035, vol: 0.035 });
    } else if (kind === 'break') {
      const f = 510 * Math.pow(2, tier / 6);
      resonantCue(kind, [{ freq: f, end: f * 0.82, dur: 0.14, vol: 0.10 },
        { freq: f * 1.5, end: f * 1.35, delay: 0.018, dur: 0.10, vol: 0.045 }],
        { from: 2300, to: 650, dur: 0.07, vol: 0.05 });
    } else if (kind === 'ui') {
      resonantCue(kind, [{ freq: 680, end: 820, dur: 0.065, vol: 0.055 }]);
    } else if (kind === 'pickup') {
      resonantCue(kind, [0, 3, 7].map((n, i) => ({ freq: 440 * Math.pow(2, n / 12),
        delay: i * 0.045, dur: 0.17, vol: 0.07, type: 'triangle' })));
    } else if (kind === 'bankWall') {
      resonantCue(kind, [{ freq: 330, end: 440, dur: 0.09, vol: 0.06 }]);
    } else if (kind === 'bankReturn') {
      resonantCue(kind, [0, 7, 12].map((n, i) => ({ freq: 440 * Math.pow(2, n / 12),
        delay: i * 0.035, dur: 0.18, vol: 0.065, type: 'triangle' })));
    }
  }
