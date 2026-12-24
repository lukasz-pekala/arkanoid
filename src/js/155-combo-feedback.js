  // Milestones briefly emphasize the existing popup without changing scoring or timing.
  let comboFeedbackAnimation = null;
  function playComboMilestoneFeedback(streak, r, g, b) {
    if (![5, 10, 15, 20].includes(streak) || reduceMotion || reduceFlash ||
        typeof comboPopupEl.animate !== 'function') return;
    if (comboFeedbackAnimation) comboFeedbackAnimation.cancel();
    const glow = `rgba(${r},${g},${b},0.8)`;
    comboFeedbackAnimation = comboPopupEl.animate([
      { textShadow: `0 0 8px ${glow}` },
      { textShadow: `0 0 25px ${glow}, 0 0 40px ${glow}`, offset: 0.35 },
      { textShadow: `0 0 16px ${glow}` }
    ], { duration: 420, easing: 'ease-out' });
  }
