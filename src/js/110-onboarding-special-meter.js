  // Explain the burst when it first becomes available.
  const SPECIAL_TIP_KEY = 'galaxyBreakersSeenBurstGuide';
  let memorySeenSpecialTip = null;
  function showSpecialMeterTipOnce() {
    let seen = false;
    try { seen = readStoredValue(SPECIAL_TIP_KEY) === '1'; } catch (e) { seen = !!memorySeenSpecialTip; }
    if (seen) return false;
    try { writeStoredValue(SPECIAL_TIP_KEY, '1'); } catch (e) { memorySeenSpecialTip = true; markStorageUnavailable(); }
    if (holidayActive) {
      showToast(language === 'pl' ? 'Deszcz śnieżek gotowy! Naciśnij V lub dotknij panelu.' : 'Snowball rain ready! Press V or tap the panel.', false, null, 4200);
      return true;
    }
    showToast(isTouchDevice ? 'Salvage Burst ready — tap the charge panel to clear vulnerable bricks!' :
      'Salvage Burst ready — press V or click the charge panel to clear vulnerable bricks!', false, null, 4200);
    return true;
  }

  const BANK_TIP_KEY = 'galaxyBreakersSeenBankGuide';
  let memorySeenBankGuide = false;
  function showBankGuideOnce() {
    if (memorySeenBankGuide) return;
    let seen = memorySeenBankGuide;
    try { seen = readStoredValue(BANK_TIP_KEY) === '1'; } catch (e) { /* use memory */ }
    if (seen) { memorySeenBankGuide = true; return; }
    memorySeenBankGuide = true;
    try { writeStoredValue(BANK_TIP_KEY, '1'); } catch (e) { /* use memory */ }
    showToast('Bank shot — return the ball off a side wall into a brick for +50 points and +4 burst charge.', false, null, 4500);
  }
  specialMeterWrapEl.addEventListener('click', () => {
    if (state !== 'playing') return;
    if (specialMeter >= SPECIAL_METER_MAX) triggerSpecialBurst();
    else showToast('Break bricks and chain hits to charge. Bank shots add 4. Full charge clears vulnerable bricks.', false, null, 4000);
    specialMeterWrapEl.blur();
  });

