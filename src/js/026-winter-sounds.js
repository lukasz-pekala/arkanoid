  // Short, decoded once per session and mixed through the game's limiter.
  const winterClips = {cast:'__ICE_CAST__', freeze:'__ICE_FREEZE__', fall:'__ICE_FALL__'};
  const winterBuffers = {};
  let winterLoading;
  function preloadWinterSounds() {
    ensureAudio();
    if (!audioCtx) return;
    if (!winterLoading) winterLoading = Promise.all(Object.entries(winterClips).map(async ([name,data]) => {
      const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      winterBuffers[name] = await audioCtx.decodeAudioData(bytes.buffer);
    })).catch(() => { winterLoading = null; });
    return winterLoading;
  }
  function playWinterSound(name) {
    if (muted || volume <= 0) return;
    if (!winterBuffers[name]) { preloadWinterSounds(); return; }
    ensureAudio();
    if (!audioCtx || !masterBus) return;
    const source = audioCtx.createBufferSource(), gain = audioCtx.createGain();
    source.buffer = winterBuffers[name];
    gain.gain.value = volume * ({cast:.65, freeze:1.2, fall:2.1})[name];
    source.connect(gain); gain.connect(masterBus);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start();
  }
