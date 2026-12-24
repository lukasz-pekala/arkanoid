  //@include pure/campaign-strategies.js
  function currentCampaignRules(n) {
    return campaignStrategy(holidayActive).levelRules(n, DIFFICULTY_PRESETS[difficulty], LEVELS_PER_CYCLE);
  }
