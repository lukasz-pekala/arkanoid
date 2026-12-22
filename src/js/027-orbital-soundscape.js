  //@include pure/soundtrack.js
  let soundscapeEnabled = true, soundtrackChoice = 'auto';
  let soundscapeBus = null, soundscapeGain = -1;
  let scoreChannel = null, scoreKey = '', scoreStep = 0, nextScoreBeat = 0, scoreIntensity = 0;

  function midiFrequency(note) { return 440 * Math.pow(2, (note - 69) / 12); }

  function scoreVoice(event, start, eighth, output) {
    const duration = event.length * eighth;
    if (event.voice === 'hat') {
      const source = audioCtx.createBufferSource(), filter = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
      source.buffer = getNoiseBuffer();
      filter.type = 'highpass'; filter.frequency.value = 6500;
      gain.gain.setValueAtTime(event.level, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      source.connect(filter); filter.connect(gain); gain.connect(output);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
      source.start(start); source.stop(start + duration + 0.01);
      return;
    }
    const voice = event.voice, freq = midiFrequency(event.midi);
    const filter = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
    filter.type = 'lowpass';
    const cutoff = { pad: 650, synth: 1800, lead: 2100, bell: 2600, solo: 2400, arp: 1700, bass: 500, kick: 220 }[voice];
    filter.frequency.setValueAtTime(cutoff, start);
    if (voice === 'synth') {
      filter.frequency.setValueAtTime(450, start);
      filter.frequency.exponentialRampToValueAtTime(1800, start + duration * 0.65);
      filter.frequency.exponentialRampToValueAtTime(650, start + duration);
    }
    const attack = Math.min(duration * 0.3, { pad: 0.4, synth: 0.25, lead: 0.025, bell: 0.012, solo: 0.025, arp: 0.008, bass: 0.012, kick: 0.005 }[voice]);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(event.level, start + attack);
    if (voice === 'pad' || voice === 'synth') {
      gain.gain.setValueAtTime(event.level * 0.8, start + duration * 0.7);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    filter.connect(gain); gain.connect(output);
    const types = voice === 'synth' ? ['sawtooth', 'sawtooth'] : voice === 'solo' ? ['sawtooth', 'triangle'] : voice === 'bell' ? ['sine', 'sine'] :
      [({ pad: 'triangle', lead: 'triangle', bell: 'sine', arp: 'triangle', bass: 'triangle', kick: 'sine' })[voice]];
    let remaining = types.length;
    types.forEach((type, i) => {
      const osc = audioCtx.createOscillator(), voiceGain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(voice === 'kick' ? 135 : freq, start);
      if (voice === 'kick') osc.frequency.exponentialRampToValueAtTime(42, start + duration * 0.7);
      if (voice === 'solo' && i === 0) {
        osc.frequency.setValueAtTime(freq * 0.95, start);
        osc.frequency.exponentialRampToValueAtTime(freq, start + Math.min(0.06, duration * 0.25));
      }
      if (voice === 'bell' && i === 1) osc.frequency.setValueAtTime(freq * 2.01, start);
      if (voice === 'synth') osc.detune.value = i ? 9 : -9;
      voiceGain.gain.value = voice === 'bell' ? (i ? 0.18 : 0.8) : 1 / types.length;
      osc.connect(voiceGain);
      const pan = voice === 'synth' && audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = i ? 0.65 : -0.65;
        voiceGain.connect(pan); pan.connect(filter);
      } else voiceGain.connect(filter);
      osc.onended = () => {
        osc.disconnect(); voiceGain.disconnect(); if (pan) pan.disconnect();
        if (--remaining === 0) { filter.disconnect(); gain.disconnect(); }
      };
      osc.start(start); osc.stop(start + duration + 0.02);
    });
    // A quiet dotted echo gives the shared lead motif a longer tail.
    if (voice === 'lead') {
      scoreVoice({ ...event, voice: 'bell', level: event.level * 0.22, length: 1.2 }, start + eighth * 0.75, eighth, output);
    }
  }

  function updateSoundscape() {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    if (!soundscapeBus) {
      soundscapeBus = audioCtx.createGain();
      soundscapeBus.gain.value = 0;
      soundscapeBus.connect(masterBus);
      const noise = audioCtx.createBufferSource(), low = audioCtx.createBiquadFilter(), air = audioCtx.createGain();
      noise.buffer = getNoiseBuffer(); noise.loop = true;
      low.type = 'lowpass'; low.frequency.value = 160; air.gain.value = 0.035;
      noise.connect(low); low.connect(air); air.connect(soundscapeBus); noise.start();
    }
    const scene = ['menu', 'playing', 'spaceship'].includes(state) ? state : null;
    const active = soundscapeEnabled && !muted && volume > 0 && !document.hidden && scene;
    const target = active ? volume * 0.65 : 0;
    if (target !== soundscapeGain) {
      soundscapeBus.gain.setTargetAtTime(target, now, 0.08);
      soundscapeGain = target;
    }
    if (!active) { nextScoreBeat = 0; return; }
    const autoTrack = scene === 'menu' ? 0 : scene === 'spaceship' ? 2 : Math.floor((level - 1) / 2) % ORBITAL_TRACKS.length;
    const selected = soundtrackChoice === 'auto' ? autoTrack : ORBITAL_TRACKS.findIndex(t => t.id === soundtrackChoice);
    const trackIndex = selected < 0 ? autoTrack : selected;
    const key = scene + ':' + trackIndex + ':' + (holidayActive ? 'holiday' : 'orbital');
    if (key !== scoreKey) {
      if (scoreChannel) {
        const old = scoreChannel;
        old.gain.setTargetAtTime(0, now, 0.22);
        setTimeout(() => old.disconnect(), 3000);
      }
      scoreChannel = audioCtx.createGain();
      scoreChannel.gain.value = 0;
      scoreChannel.connect(soundscapeBus);
      scoreChannel.gain.setTargetAtTime(1, now, 0.22);
      scoreKey = key; scoreStep = 0; nextScoreBeat = now + 0.05;
    }
    const eighth = 30 / ORBITAL_TRACKS[trackIndex].bpm;
    if (!nextScoreBeat || nextScoreBeat < now - 0.15) nextScoreBeat = now + 0.04;
    // Schedule ahead of the audio clock, with a bound after a stalled frame.
    while (nextScoreBeat < now + 0.2) {
      // Sample progress only at bar boundaries to keep changes musical.
      if (scoreStep % 8 === 0) {
        const total = scene === 'playing' ? bricks.length : 0;
        scoreIntensity = total ? 1 - bricks.filter(b => b.alive).length / total : 0;
      }
      for (const event of orbitalScoreEvents(trackIndex, scoreStep, scene, { holiday: holidayActive, intensity: scoreIntensity })) {
        scoreVoice(event, nextScoreBeat, eighth, scoreChannel);
      }
      scoreStep++;
      nextScoreBeat += eighth;
    }
  }
