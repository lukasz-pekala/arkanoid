  // ---------- Onboarding #5: special-move meter explainer ----------
  // The meter itself (#specialMeterWrap) only ever carried a "V" label plus a hover-only
  // title/aria-label — fine for a screen reader, invisible to a sighted player who never
  // hovers a fixed HUD element (especially on touch, where there's no hover at all). The very
  // first time the meter actually reaches full in a given browser, fire a one-time toast (same
  // "shown once, ever" pattern as the brick tips above) spelling out what pressing V does,
  // right at the moment it becomes actionable.
  const SPECIAL_TIP_KEY = 'galaxyBreakersSeenSpecialTip';
  let memorySeenSpecialTip = null;
  function showSpecialMeterTipOnce() {
    let seen = false;
    try { seen = localStorage.getItem(SPECIAL_TIP_KEY) === '1'; } catch (e) { seen = !!memorySeenSpecialTip; }
    if (seen) return;
    try { localStorage.setItem(SPECIAL_TIP_KEY, '1'); } catch (e) { memorySeenSpecialTip = true; markStorageUnavailable(); }
    showToast('Special meter full — press V to clear the whole board!', false);
  }

