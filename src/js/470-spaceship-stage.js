  // ---------- Spaceship stage ----------
  function shipFire(playerKey) {
    if (state !== 'spaceship' || holidayActive) return;
    const s = ships[playerKey];
    if (s.cooldown > 0) return;
    shipShots.push({ x: s.x, y: s.y - 14, vy: -SHIP_PROJECTILE_SPEED, owner: playerKey });
    s.cooldown = SHIP_FIRE_COOLDOWN;
    sfx.fire();
  }

  function pickAsteroidType() {
    const totalWeight = ASTEROID_TYPES.reduce((s, t) => s + t.weight, 0);
    let r = Math.random() * totalWeight;
    for (const t of ASTEROID_TYPES) {
      if (r < t.weight) return t;
      r -= t.weight;
    }
    return ASTEROID_TYPES[0];
  }

  function spawnAsteroid() {
    const type = pickAsteroidType();
    const x = FLIGHT_LEFT + Math.random() * (FLIGHT_RIGHT - FLIGHT_LEFT);
    const craters = [];
    for (let i = 0; i < 4; i++) {
      craters.push({ a: Math.random() * Math.PI * 2, d: Math.random() * 0.5 + 0.15, r: Math.random() * 0.28 + 0.12 });
    }
    asteroids.push({
      x, y: -40, vx: (Math.random() - 0.5) * 50, vy: type.speed,
      r: type.r, hp: type.hp, maxHp: type.hp, value: type.value,
      rot: Math.random() * Math.PI * 2, rotSpeed: (Math.random() - 0.5) * 1.6,
      craters
    });
  }

  // Tumbling rock-chunk shards (reusing the particle system's angular 'shard' kind) layered
  // over the generic burst, so an asteroid breaking apart reads as debris rather than the
  // same soft dot-burst every other kill in the game uses.
  function spawnAsteroidDebris(a) {
    spawnParticles(a.x, a.y, '#c9a876');
    spawnParticles(a.x, a.y, '#8a7a63', {
      kind: 'shard', count: 6, life: 0.5, size: 3.5 + a.r * 0.06,
      speedMin: 40, speedMax: 130, spin: 5
    });
  }

  function startSpaceshipStage() {
    state = 'spaceship';
    sceneMode = 'spaceship';
    overlay.classList.add('hidden');
    asteroids = [];
    shipShots = [];
    spaceshipTimer = SPACESHIP_DURATION;
    spaceshipSpawnTimer = 0.7;
    if (holidayActive) {
      preloadSantaCheer();
      holidayGiftsCaught = 0;
      holidayCheer = 0;
      showToast(language === 'pl'
        ? 'Łap prezenty ruchem w lewo i w prawo. Każdy daje 1 piernik i 10 punktów. Każdy wynik kończy kampanię.'
        : 'Move left and right to catch gifts. Each gives 1 gingerbread and 10 points. Any score completes the campaign.', false, null, 6000);
      announceSR(tr('Catch falling gifts! Move left and right.'));
      queueMechanicPreview('gifts');
    }
    ships.red.x = W * 0.32; ships.red.y = H * 0.75; ships.red.invuln = 0.6; ships.red.cooldown = 0;
    ships.green.x = W * 0.68; ships.green.y = H * 0.75; ships.green.invuln = 0.6; ships.green.cooldown = 0;
    stageTimerEl.classList.remove('hidden');
    updateHud();
  }

  function updateShopIntro() {
    if (holidayActive) {
      const recommendations = language === 'pl' ? [
        'Szersza paletka ułatwi odbijanie piłki.',
        'Przed lodowym placem warto rozważyć szerszą paletkę lub dodatkowe życie.',
        'Przed Grinchem dodatkowe życie pomaga przetrwać dłuższą walkę.',
        'Przed ostatnią bramą szersza paletka daje więcej miejsca na odbicia.'
      ] : [
        'A wider paddle makes returns easier.',
        'The frozen yard is next. Consider a wider paddle or an extra life.',
        'Grinch is next. An extra life helps during the longer fight.',
        'The final gate is next. A wider paddle gives you more room to return.'
      ];
      const nextName = holidayName(level + 1);
      const reward = currentCampaignRules(level + 1).reward || 0;
      const rewardText = language === 'pl'
        ? ` Nagroda za następną bramę: ${reward} pierników.`
        : ` Next gate reward: ${reward} gingerbread.`;
      shopIntroEl.textContent = (language === 'pl' ? 'Przed Tobą: ' : 'Up next: ') + nextName + '. ' + recommendations[level - 1] + rewardText + (language === 'pl' ? ' Zakupy są opcjonalne.' : ' Purchases are optional.');
    } else shopIntroEl.textContent = `Asteroid field cleared! Cores banked: ${cores}.`;
  }
  function openShop() {
    state = 'shop';
    document.getElementById('shopCurrencyLabel').classList.toggle('gingerbreadCurrency', holidayActive);
    document.getElementById('shopPanel').classList.toggle('holidayShop', holidayActive);
    document.querySelector('.shopEyebrow').textContent = holidayActive ? '✦ SANTA’S WORKSHOP' : '✦ MISSION WORKSHOP';
    document.querySelector('.shopBriefIcon').textContent = holidayActive ? '❄' : '✦';
    document.getElementById('shopTitle').textContent = tr(holidayActive ? 'Santa’s Workshop' : 'SUPPLY DEPOT');
    // Discard combat notices before entering a new modal; purchases may still
    // create their own feedback after the workshop opens.
    toastContainerEl.replaceChildren();
    stageTimerEl.classList.add('hidden');
    overlay.classList.add('hidden');
    updateShopIntro();
    lastBoughtKey = null;
    renderShop();
    shopOverlay.classList.remove('hidden');
    // DESKTOP: keyboard-only shop navigation — move focus into the shop the moment it opens,
    // so a keyboard-only player starts right at the first buy button instead of having to Tab
    // in from wherever focus happened to be (often nowhere in particular, mid-game).
    const firstShopBtn = shopItemsEl.querySelector('button');
    if (firstShopBtn) firstShopBtn.focus();
  }

  //@include pure/economy.js
  function upgradeCost(def) { return computeUpgradeCost(def, upgrades[def.key]); }

  // Ammo pack pricing. Gun Ammo: pack-of-50 is priced at 20% off the pack-of-20's per-round
  // rate (1 core/round → 0.8 core/round). Rockets: a pack-of-5 costs exactly the same as 4
  // singles, i.e. one rocket free per pack, per the requested pricing.
  const GUN_AMMO_PACK20 = 20, GUN_AMMO_PACK20_COST = 20;
  const GUN_AMMO_PACK50 = 50, GUN_AMMO_PACK50_COST = 40;
  const ROCKET_SINGLE_COST = 15;
  const ROCKET_PACK5 = 5, ROCKET_PACK5_COST = 60;
  function buyAmmoPack(pool, amount, cost) {
    if (cores < cost || weaponAmmo[pool] + amount > 999) return;
    const coresBefore = cores;
    cores -= cost;
    weaponAmmo[pool] = Math.min(999, weaponAmmo[pool] + amount);
    sfx.purchase();
    updateHud();
    lastBoughtKey = 'ammo:' + pool + ':' + amount;
    renderShop(coresBefore);
  }

  const WEAPON_SHOP_DESC = {
    cannon: 'Always owned. Draws from the shared Gun Ammo pool (starts with 20). Upgrade for a faster fire rate.',
    doublecannon: 'Fires two bolts per trigger — burns Gun Ammo twice as fast as Single Cannon. Upgrade for a faster fire rate.',
    rocket: 'Slow, but clears a whole blast area on impact — like a TNT brick. Runs on its own Rocket Ammo pool. Unlock and radius upgrades each include +1 rocket.',
    field: 'Catches the ball on contact so you can aim your next release. Upgrade to hold it longer.'
  };
  function weaponCurrentText(type) {
    if (weaponTiers[type] <= 0) return '';
    const idx = weaponTierIndex(type), def = WEAPON_DEFS[type];
    if (def.isField) return `Current: ${def.holdTime[idx]}s hold per catch`;
    if (def.isRocket) return holidayActive ? `Current: ${3+2*idx} snowballs per volley` : `Current: ${def.blastRadius[idx]}px blast radius`;
    if (holidayCannonCount(type)) return `Current: ${holidayCannonCount(type)} snowballs per shot`;
    return `Current: ${def.cooldown[idx]}s between shots`;
  }
  // UX: shop stat-delta preview — the "Current:" line above only ever showed where a weapon
  // stands right now, so buying a tier-up was a leap of faith with no idea what number you were
  // actually paying to change. This shows the number the NEXT tier (or, for tier 0, the initial
  // unlock) would give, so both figures are visible on the card at once.
  function weaponNextText(type) {
    const tier = weaponTiers[type];
    if (tier >= weaponMaxTier(type)) return '';
    const idx = tier; // 0-based index of the tier about to be bought
    const def = WEAPON_DEFS[type];
    let val;
    if (def.isField) val = `${def.holdTime[idx]}s hold per catch`;
    else if (def.isRocket) val = holidayActive ? `${3+2*idx} snowballs per volley` : `${def.blastRadius[idx]}px blast radius`;
    else if (holidayActive && type === 'cannon') val = `${idx + 1} snowballs per shot`;
    else val = `${def.cooldown[idx]}s between shots`;
    return tier === 0 ? `Unlocks at: ${val}` : `Next tier: ${val}`;
  }
  // Same idea for the flat-stat UPGRADES cards below (Paddle Plating etc.) — next level's total
  // bonus, alongside the existing "Current:" line.
  function upgradeNextText(def, level) {
    if (level >= def.max) return '';
    return `Next tier: +${def.perLevel * (level + 1)}${def.unit} ${def.suffix}`;
  }
  function extraLifeCost() { return computeExtraLifeCost(extraLivesBought, EXTRA_LIFE_BASE_COST, EXTRA_LIFE_GROWTH); }

  let lastBoughtKey = null; // drives the purchase-flash animation on the card just bought
  // VFX: shop card purchase confetti — lastBoughtKey above flashes EVERY purchase identically,
  // so capping out a weapon's final tier or an upgrade's max level got exactly the same flash
  // as a routine level-1 buy. This tracks specifically "the purchase that just happened also
  // hit the max" so renderShop can give that one card its own bigger celebration.
  let lastMaxedKey = null;
  function buyUpgrade(key) {
    const def = UPGRADES.find(u => u.key === key);
    if (!def) return;
    const level = upgrades[key];
    if (level >= def.max) return;
    const cost = upgradeCost(def);
    if (cores < cost) return;
    const coresBefore = cores;
    cores -= cost;
    upgrades[key] += 1;
    recomputeUpgradeEffects();
    sfx.purchase();
    updateHud();
    lastBoughtKey = key;
    lastMaxedKey = upgrades[key] >= def.max ? key : null;
    renderShop(coresBefore);
  }

  function buyExtraLife() {
    const cost = extraLifeCost();
    if (cores < cost) return;
    const coresBefore = cores;
    cores -= cost;
    extraLivesBought += 1;
    lives += 1;
    sfx.purchase();
    updateHud();
    lastBoughtKey = 'extraLife';
    renderShop(coresBefore);
  }

  function renderShop(animateFromCores) {
    if (animateFromCores !== undefined) animateCount(shopCoresValEl, animateFromCores, cores, 500);
    else shopCoresValEl.textContent = fmtNum(cores);
    // DESKTOP: keyboard-only shop navigation — every buy button here gets torn down and
    // rebuilt from scratch on EVERY purchase (shopItemsEl.innerHTml below), which used to
    // silently drop keyboard focus back to <body> after every single Enter/Space buy — a
    // keyboard-only player would have to Tab in from the top of the page again after each
    // purchase. Remember which button (by position) was focused, and restore focus to the
    // button now sitting at that same position once the new cards are in place.
    let focusedBtnIndex = -1;
    if (document.activeElement && shopItemsEl.contains(document.activeElement)) {
      focusedBtnIndex = Array.from(shopItemsEl.querySelectorAll('button')).indexOf(document.activeElement);
    }
    shopItemsEl.innerHTML = '';
    function section(title, note) {
      const heading = document.createElement('div'); heading.className = 'shopSection';
      const name = document.createElement('h2'); name.textContent = title;
      const caption = document.createElement('span'); caption.textContent = note;
      heading.append(name, caption); shopItemsEl.appendChild(heading);
    }
    section('Weapons', 'Choose your loadout');
    // Weapon cards (unlock, then up to 2 fire-rate/utility tiers) — rendered first since
    // picking a loadout is a bigger decision than the flat stat upgrades below.
    for (const type of WEAPON_ORDER) {
      if (holidayActive && type === 'doublecannon') continue;
      const def = WEAPON_DEFS[type];
      const tier = weaponTiers[type];
      const maxTier = weaponMaxTier(type);
      const maxed = tier >= maxTier;
      const cost = weaponNextCost(type);
      const card = document.createElement('div');
      card.className = 'shopItem' + (holidayActive && type === 'cannon' ? ' snowCannonCard' : '') + (maxed ? ' maxed' : '') + (lastBoughtKey === 'weapon:' + type ? ' justBought' : '') + (lastMaxedKey === 'weapon:' + type ? ' justMaxed' : '');
      const head = document.createElement('div'); head.className = 'head';
      const icon = document.createElement('div'); icon.className = 'icon'; icon.textContent = holidayCannonCount(type) ? '❄'.repeat(holidayCannonCount(type)) : holidayActive && type === 'rocket' ? '❄' : def.icon;
      const h3 = document.createElement('h3'); h3.textContent = weaponDisplayName(type);
      head.appendChild(icon); head.appendChild(h3);
      const p = document.createElement('p'); p.textContent = holidayActive && type === 'cannon' ? 'Upgrade from one to two, then three snowballs per shot. Each snowball uses one round of Gun Ammo.' : holidayActive && type === 'rocket' ? 'Launches a snowball fan. Each upgrade adds two snowballs; unlock and upgrades include one volley.' : WEAPON_SHOP_DESC[type];
      const current = document.createElement('div'); current.className = 'current';
      current.textContent = weaponCurrentText(type);
      const next = document.createElement('div'); next.className = 'next';
      next.textContent = weaponNextText(type);
      const pips = document.createElement('div'); pips.className = 'pips';
      for (let i = 0; i < maxTier; i++) {
        const pip = document.createElement('div');
        pip.className = 'pip' + (i < tier ? ' filled' : '');
        pips.appendChild(pip);
      }
      const row = document.createElement('div'); row.className = 'row';
      const lvlSpan = document.createElement('span'); lvlSpan.className = 'level'; lvlSpan.textContent = `Lv ${tier}/${maxTier}`;
      const btn = document.createElement('button');
      const bonusRocketNote = type === 'rocket' ? (holidayActive ? ' (+1 volley)' : ' (+1 rocket)') : '';
      btn.textContent = maxed ? 'MAXED' : `${tier === 0 ? 'Unlock' : 'Buy'} — ${cost}${bonusRocketNote}`;
      btn.disabled = maxed || cores < cost;
      btn.addEventListener('click', () => buyWeaponTier(type));
      row.appendChild(lvlSpan); row.appendChild(btn);
      card.appendChild(head); card.appendChild(p); card.appendChild(current); card.appendChild(next); card.appendChild(pips); card.appendChild(row);
      shopItemsEl.appendChild(card);
    }
    section('Supplies', 'Refill and prepare');
    // Gun Ammo card — two pack sizes, always available since Single Cannon is always owned.
    {
      const card = document.createElement('div');
      card.className = 'shopItem' + (lastBoughtKey && lastBoughtKey.indexOf('ammo:gun:') === 0 ? ' justBought' : '');
      const head = document.createElement('div'); head.className = 'head';
      const icon = document.createElement('div'); icon.className = 'icon'; icon.textContent = '▤';
      const h3 = document.createElement('h3'); h3.textContent = 'Gun Ammo';
      head.appendChild(icon); head.appendChild(h3);
      const p = document.createElement('p'); p.textContent = holidayActive ? 'Refills snowball cannon ammunition.' : 'Refills the shared Single/Double Cannon pool.';
      const current = document.createElement('div'); current.className = 'current';
      current.textContent = `Current: ${weaponAmmo.gun} rounds`;
      const row = document.createElement('div'); row.className = 'row';
      const lvlSpan = document.createElement('span'); lvlSpan.className = 'level'; lvlSpan.textContent = '';
      const btn20 = document.createElement('button');
      btn20.textContent = `+${GUN_AMMO_PACK20} — ${GUN_AMMO_PACK20_COST}`;
      btn20.disabled = cores < GUN_AMMO_PACK20_COST || weaponAmmo.gun + GUN_AMMO_PACK20 > 999;
      btn20.addEventListener('click', () => buyAmmoPack('gun', GUN_AMMO_PACK20, GUN_AMMO_PACK20_COST));
      const btn50 = document.createElement('button');
      btn50.textContent = `+${GUN_AMMO_PACK50} — ${GUN_AMMO_PACK50_COST} (20% off)`;
      btn50.disabled = cores < GUN_AMMO_PACK50_COST || weaponAmmo.gun + GUN_AMMO_PACK50 > 999;
      btn50.addEventListener('click', () => buyAmmoPack('gun', GUN_AMMO_PACK50, GUN_AMMO_PACK50_COST));
      row.appendChild(lvlSpan); row.appendChild(btn20); row.appendChild(btn50);
      card.appendChild(head); card.appendChild(p); card.appendChild(current); card.appendChild(row);
      shopItemsEl.appendChild(card);
    }
    // Rocket Ammo card — only shown once the Rocket Launcher is owned (nothing to burn it on
    // otherwise). Single rocket, plus a pack-of-5 priced the same as 4 singles.
    if (weaponsOwned.rocket) {
      const card = document.createElement('div');
      card.className = 'shopItem' + (lastBoughtKey && lastBoughtKey.indexOf('ammo:rocket:') === 0 ? ' justBought' : '');
      const head = document.createElement('div'); head.className = 'head';
      const icon = document.createElement('div'); icon.className = 'icon'; icon.textContent = holidayActive ? '❄+' : '◆+';
      const h3 = document.createElement('h3'); h3.textContent = holidayActive ? 'Snowball volleys' : 'Rockets';
      head.appendChild(icon); head.appendChild(h3);
      const p = document.createElement('p'); p.textContent = holidayActive ? 'Refills the snowball launcher.' : 'Refills the Rocket Launcher\'s own ammo pool.';
      const current = document.createElement('div'); current.className = 'current';
      const ammoUnit = holidayActive
        ? (weaponAmmo.rocket === 1 ? 'volley' : 'volleys')
        : (weaponAmmo.rocket === 1 ? 'rocket' : 'rockets');
      current.textContent = `Current: ${weaponAmmo.rocket} ${ammoUnit}`;
      const row = document.createElement('div'); row.className = 'row';
      const lvlSpan = document.createElement('span'); lvlSpan.className = 'level'; lvlSpan.textContent = '';
      const btn1 = document.createElement('button');
      btn1.textContent = `+1 — ${ROCKET_SINGLE_COST}`;
      btn1.disabled = cores < ROCKET_SINGLE_COST || weaponAmmo.rocket + 1 > 999;
      btn1.addEventListener('click', () => buyAmmoPack('rocket', 1, ROCKET_SINGLE_COST));
      const btn5 = document.createElement('button');
      btn5.textContent = `+${ROCKET_PACK5} — ${ROCKET_PACK5_COST} (20% off)`;
      btn5.disabled = cores < ROCKET_PACK5_COST || weaponAmmo.rocket + ROCKET_PACK5 > 999;
      btn5.addEventListener('click', () => buyAmmoPack('rocket', ROCKET_PACK5, ROCKET_PACK5_COST));
      row.appendChild(lvlSpan); row.appendChild(btn1); row.appendChild(btn5);
      card.appendChild(head); card.appendChild(p); card.appendChild(current); card.appendChild(row);
      shopItemsEl.appendChild(card);
    }
    section('Upgrades', 'Permanent for this run');
    for (const def of UPGRADES) {
      const level = upgrades[def.key];
      const maxed = level >= def.max;
      const cost = upgradeCost(def);
      const card = document.createElement('div');
      card.className = 'shopItem' + (maxed ? ' maxed' : '') + (lastBoughtKey === def.key ? ' justBought' : '') + (lastMaxedKey === def.key ? ' justMaxed' : '');
      const head = document.createElement('div'); head.className = 'head';
      const icon = document.createElement('div'); icon.className = 'icon';
      icon.textContent = ({paddleWidth:'↔', cannonDamage:'✹', dropRate:'⌖', shipSpeed:'➤'})[def.key] || def.icon;
      const h3 = document.createElement('h3'); h3.textContent = def.name;
      head.appendChild(icon); head.appendChild(h3);
      const p = document.createElement('p'); p.textContent = def.desc;
      const current = document.createElement('div'); current.className = 'current';
      current.textContent = level > 0 ? `Current: +${def.perLevel * level}${def.unit} ${def.suffix}` : '';
      const next = document.createElement('div'); next.className = 'next';
      next.textContent = upgradeNextText(def, level);
      const pips = document.createElement('div'); pips.className = 'pips';
      for (let i = 0; i < def.max; i++) {
        const pip = document.createElement('div');
        pip.className = 'pip' + (i < level ? ' filled' : '');
        pips.appendChild(pip);
      }
      const row = document.createElement('div'); row.className = 'row';
      const lvlSpan = document.createElement('span'); lvlSpan.className = 'level'; lvlSpan.textContent = `Lv ${level}/${def.max}`;
      const btn = document.createElement('button');
      btn.textContent = maxed ? 'MAXED' : `Buy — ${cost}`;
      btn.disabled = maxed || cores < cost;
      btn.addEventListener('click', () => buyUpgrade(def.key));
      row.appendChild(lvlSpan); row.appendChild(btn);
      card.appendChild(head); card.appendChild(p); card.appendChild(current); card.appendChild(next); card.appendChild(pips); card.appendChild(row);
      shopItemsEl.appendChild(card);
    }
    // Extra life card
    const lifeCost = extraLifeCost();
    const card = document.createElement('div');
    card.className = 'shopItem' + (lastBoughtKey === 'extraLife' ? ' justBought' : '');
    const head = document.createElement('div'); head.className = 'head';
    const icon = document.createElement('div'); icon.className = 'icon'; icon.textContent = '♥';
    const h3 = document.createElement('h3'); h3.textContent = 'Reinforced Hull';
    head.appendChild(icon); head.appendChild(h3);
    const p = document.createElement('p'); p.textContent = '+1 life, right now';
    const current = document.createElement('div'); current.className = 'current';
    current.textContent = extraLivesBought > 0 ? `Bought ${extraLivesBought}× this run` : '';
    const row = document.createElement('div'); row.className = 'row';
    const lvlSpan = document.createElement('span'); lvlSpan.className = 'level'; lvlSpan.textContent = `Owned: ${extraLivesBought}`;
    const btn = document.createElement('button');
    btn.textContent = `Buy — ${lifeCost}`;
    btn.disabled = cores < lifeCost;
    btn.addEventListener('click', buyExtraLife);
    row.appendChild(lvlSpan); row.appendChild(btn);
    card.appendChild(head); card.appendChild(p); card.appendChild(current); card.appendChild(row);
    shopItemsEl.appendChild(card);
    decorateHolidayShop();
    enhanceShopCards(shopItemsEl, cores);
    translateTree(shopItemsEl);
    lastBoughtKey = null; // one-shot — only flashes on the render right after a purchase
    lastMaxedKey = null;
    // DESKTOP: keyboard-only shop navigation — restore focus (see focusedBtnIndex above). A
    // card can appear/disappear between renders (e.g. the Rocket Ammo card showing up the
    // instant the Rocket Launcher is bought), which can shift a button's index — clamping to
    // the new button list's bounds keeps focus landing somewhere sane on the same card family
    // rather than silently failing when the exact old index no longer exists.
    if (focusedBtnIndex >= 0) {
      const freshBtns = Array.from(shopItemsEl.querySelectorAll('button'));
      if (freshBtns.length) freshBtns[Math.min(focusedBtnIndex, freshBtns.length - 1)].focus();
    }
  }

  // UX7: briefly highlights whichever control actually equips a newly-bought weapon — the
  // touch SWAP button, or (desktop) the weapon strip below the play field — so a purchase
  // translates into "oh, I can use that now" instead of getting lost among the rest of the
  // shop screen. Fires once the player is looking at the HUD again (see pendingWeaponNudge
  // above for why this is deferred rather than fired at purchase time).
  function nudgeWeaponControls() {
    const target = isTouchDevice ? weaponSwapBtn : weaponStripEl;
    if (holidayActive && pendingWeaponNudge === 'rocket') {
      const swap = isTouchDevice ? (language === 'pl' ? 'ZMIANA' : 'SWAP') : keyDisplayName('q');
      const fire = isTouchDevice ? (language === 'pl' ? 'STRZAŁ' : 'FIRE') : keyDisplayName(keymap.fire);
      showToast(language === 'pl' ? 'Wybierz broń: ' + swap + ' · strzał: ' + fire
        : 'Switch weapon: ' + swap + ' · fire: ' + fire, false, null, 5000);
    }
    target.classList.add('nudge');
    setTimeout(() => target.classList.remove('nudge'), 4000);
  }
  // Playability#3: a quick red flash on a player's currently-equipped weapon chip whenever
  // firing/cycling/selecting is denied (dry ammo, nothing else owned, unowned slot) — sfx
  // already covers this (weaponDenied()), but a HUD-visible cue means the reason ("that
  // weapon/action can't respond right now") is clear even with sound off, and draws the eye
  // straight to the chip that's actually empty rather than leaving the player to guess.
  function flashWeaponDenied(playerKey) {
    const type = paddles[playerKey].equippedWeapon;
    const chip = weaponStripEl.querySelector(`[data-weapon="${type}"]`);
    if (!chip) return;
    chip.classList.remove('denied');
    void chip.offsetWidth; // restart the animation if it's already mid-flash from a rapid retry
    chip.classList.add('denied');
    setTimeout(() => chip.classList.remove('denied'), 400);
  }
  shopContinueBtn.addEventListener('click', () => {
    shopOverlay.classList.add('hidden');
    level += 1;
    buildLevel(level);
    state = 'playing';
    updateHud();
    if (pendingWeaponNudge) { nudgeWeaponControls(); pendingWeaponNudge = null; }
  });

