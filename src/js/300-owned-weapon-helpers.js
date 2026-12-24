  // ---------- Owned-weapon helpers ----------
  // Holiday cannon tiers add barrels while sharing the normal gun ammunition pool.
  function holidayCannonCount(type) {
    return holidayActive && type === 'cannon' ? weaponTiers.cannon : 0;
  }
  function weaponAmmoPool(type) {
    return holidayActive && type === 'rocket' ? 'gun' : WEAPON_DEFS[type].ammoPool;
  }
  function snowballFanCount() { return 3 + 2 * weaponTierIndex('rocket'); }
  function weaponDisplayName(type) {
    if (holidayActive && type === 'cannon') return ['Single Snowball Cannon', 'Double Snowball Cannon', 'Triple Snowball Cannon'][weaponTierIndex(type)];
    if (holidayActive && type === 'rocket') return 'Snowball Launcher';
    return WEAPON_DEFS[type].name;
  }
  function weaponTierIndex(type) { return Math.max(0, weaponTiers[type] - 1); } // clamp for array lookups
  function weaponMaxTier(type) { return WEAPON_DEFS[type].costs.length; }
  // Cost to advance `type` to its next tier (unlock, if not yet owned) — null once maxed.
  function weaponNextCost(type) {
    const tier = weaponTiers[type];
    if (tier >= weaponMaxTier(type)) return null;
    if (holidayActive && type === 'rocket' && tier === 0) return 30;
    return WEAPON_DEFS[type].costs[tier];
  }
  // UX7: first-equip nudge — set when a brand-new weapon is bought (not a tier-up of one
  // already owned), consumed the moment the player is actually back looking at the HUD (see
  // shopContinueBtn below). Buying happens inside the Shop overlay, which sits above the HUD —
  // pulsing HUD elements right now would finish playing out unseen behind the overlay, so the
  // visual nudge is deferred to when it'll actually be visible; the toast (which layers above
  // every overlay, shop included) still fires immediately as the first, always-visible cue.
  let pendingWeaponNudge = null;
  function buyWeaponTier(type) {
    const cost = weaponNextCost(type);
    if (cost === null || cores < cost) return;
    const coresBefore = cores;
    const wasOwned = weaponsOwned[type];
    cores -= cost;
    weaponTiers[type] += 1;
    weaponsOwned[type] = true;
    // Include a shot or a full snowball volley with each purchase.
    if (type === 'rocket') {
      const pool = weaponAmmoPool(type);
      weaponAmmo[pool] = Math.min(999, weaponAmmo[pool] + (holidayActive ? snowballFanCount() : 1));
    }
    recomputeUpgradeEffects();
    sfx.purchase();
    updateHud();
    lastBoughtKey = 'weapon:' + type;
    lastMaxedKey = weaponTiers[type] >= weaponMaxTier(type) ? ('weapon:' + type) : null;
    if (!wasOwned) {
      const def = WEAPON_DEFS[type];
      const name = holidayActive && type === 'rocket' ? 'Snowball Launcher' : def.name;
      const message = language === 'pl' ? `Odblokowano: ${tr(name)}!` : `${name} unlocked!`;
      showToast(message, true, def.icon);
      pendingWeaponNudge = type;
    }
    renderShop(coresBefore);
  }
  // Cycles a paddle to the next OWNED weapon in WEAPON_ORDER (wrapping). A no-op (with a denial
  // blip) if the player owns nothing beyond the default Single Cannon.
  // GFX: which weapon type each player key just switched to, consumed (cleared) by the very
  // next updateHud() call so the HUD chip's justEquipped glow fires exactly once per swap
  // rather than replaying every frame — same one-shot-flag pattern as the shop's
  // lastBoughtKey/lastMaxedKey.
  let weaponEquipFlash = { red: null, green: null };
  // Returns true if the swap actually happened, false if it was denied (nothing else owned
  // to cycle to) — MOBILE's touchSwapWeapon uses this to only fire a haptic buzz on a real swap.
  function cycleWeapon(playerKey) {
    const p = paddles[playerKey];
    const owned = WEAPON_ORDER.filter(w => weaponsOwned[w]);
    if (owned.length <= 1) { sfx.weaponDenied(); flashWeaponDenied(playerKey); return false; }
    const idx = owned.indexOf(p.equippedWeapon);
    p.equippedWeapon = owned[(idx + 1) % owned.length];
    p.fireCooldown = 0;
    weaponEquipFlash[playerKey] = p.equippedWeapon;
    updateHud();
    return true;
  }
  // Direct-select by WEAPON_ORDER index (0-3). No-ops with a denial blip if that slot isn't
  // owned yet, rather than silently failing.
  function selectWeaponByIndex(playerKey, idx) {
    const type = WEAPON_ORDER[idx];
    if (!type || !weaponsOwned[type]) { sfx.weaponDenied(); flashWeaponDenied(playerKey); return; }
    const p = paddles[playerKey];
    p.equippedWeapon = type;
    p.fireCooldown = 0;
    weaponEquipFlash[playerKey] = type;
    updateHud();
  }

