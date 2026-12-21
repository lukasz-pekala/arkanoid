  // ---------- Onboarding #2: first-encounter brick tooltips ----------
  // The achievement toasts above (firstGold/firstMetal/etc.) fire on that brick's DEATH, which
  // for a multi-hit type like Metal or Conductor is well after the player already started
  // interacting with it. This fires on the very first HIT instead — while the player is still
  // looking at the brick and deciding what to do about it — with a plain (non-achievement)
  // explainer rather than a celebratory toast. Shown once ever per type, independent of the
  // "show pickup notifications" setting (pickupToasts defaults off; this is a rare, one-time
  // onboarding moment, not the repeated per-pickup spam that setting exists to let players
  // silence).
  const BRICK_TIPS_KEY = 'galaxyBreakersSeenBrickTips';
  let memorySeenBrickTips = null;
  const BRICK_TIPS = {
    gold: 'Gold Brick — one hit, and it always drops a bonus. Snag it fast!',
    metal: 'Metal Brick — extra tough, and immune to splash damage from explosions.',
    conductor: 'Conductor Brick — breaking it chains through same-color neighbors!',
    explosive: 'TNT Brick — breaks in a blast that damages nearby bricks too!'
  };
  function loadSeenBrickTips() {
    try {
      const raw = localStorage.getItem(BRICK_TIPS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return memorySeenBrickTips || {}; }
  }
  function showBrickTipOnce(type) {
    const tip = BRICK_TIPS[type];
    if (!tip) return;
    const seen = loadSeenBrickTips();
    if (seen[type]) return;
    seen[type] = true;
    try { localStorage.setItem(BRICK_TIPS_KEY, JSON.stringify(seen)); } catch (e) { memorySeenBrickTips = seen; markStorageUnavailable(); }
    showToast(tip, false);
  }

