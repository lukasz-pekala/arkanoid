  // ---------- Screen shake ----------
  const shake = { time: 0, duration: 0, magnitude: 0 };
  function triggerShake(magnitude, duration) {
    if (reduceMotion) magnitude *= 0.35;
    if (magnitude < shake.magnitude && shake.time > 0) return;
    shake.magnitude = magnitude;
    shake.duration = duration;
    shake.time = duration;
  }

