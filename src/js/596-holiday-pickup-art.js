  // Shared illustrations for falling pickups and the capsule guide. Coordinates are centered.
  function updateHolidayIntroGoal() {
    document.getElementById('overlayMessage').textContent = language === 'pl'
      ? 'Klocki tworzą bramy zamknięte przez Grincha. Rozbij je piłką, otwórz pięć bram i odzyskaj dzwonki. Pierniki wydawaj na ulepszenia w warsztacie Mikołaja. Gwiazdy dają punkty. Na końcu złap prezenty.'
      : 'Bricks form the gates locked by the Grinch. Break them with the ball to open five gates and recover the bells. Spend gingerbread on upgrades in Santa’s workshop. Stars award points. Catch the presents at the end.';
  }
  function drawHolidayPickupArt(ctx, type) {
    const supported = ['extralife','ammoRocket','naughtyCoal','christmasStar','widepaddle'];
    if (!supported.includes(type)) return false;
    ctx.save();
    ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#35223a';
    function shape(color, points) {
      ctx.fillStyle = color; ctx.beginPath(); points(); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    function circle(x,y,r,color) {
      ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    }
    if (type === 'extralife') {
      shape('#e43d59', () => {
        ctx.moveTo(0,9); ctx.bezierCurveTo(-3,6,-13,-1,-9,-7);
        ctx.bezierCurveTo(-6,-12,-1,-9,0,-5);
        ctx.bezierCurveTo(3,-11,9,-10,10,-5); ctx.bezierCurveTo(12,0,5,6,0,9);
      });
      circle(-5,-5,1.5,'#fff1df');
    } else if (type === 'ammoRocket') {
      shape('#c5f2ff', () => { ctx.arc(-3,0,7,0,Math.PI*2); });
      ctx.strokeStyle='#4b9fc2'; ctx.beginPath(); ctx.moveTo(-7,-2); ctx.quadraticCurveTo(-5,-5,-2,-5); ctx.stroke();
      ctx.strokeStyle='#35223a'; ctx.beginPath(); ctx.moveTo(6,0); ctx.lineTo(11,0);
      ctx.moveTo(8.5,-2.5); ctx.lineTo(8.5,2.5); ctx.stroke();
    } else if (type === 'naughtyCoal') {
      shape('#514757', () => { ctx.moveTo(-10,4); ctx.lineTo(-7,-5); ctx.lineTo(1,-9);
        ctx.lineTo(8,-5); ctx.lineTo(10,3); ctx.lineTo(4,8); ctx.lineTo(-5,8); });
      ctx.strokeStyle='#a89bb0'; ctx.beginPath(); ctx.moveTo(-6,-3); ctx.lineTo(0,-6);
      ctx.lineTo(4,-4); ctx.moveTo(4,1); ctx.lineTo(7,-2); ctx.stroke();
      shape('#ffd25d', () => { ctx.moveTo(6,1); ctx.lineTo(11,10); ctx.lineTo(1,10); });
      ctx.fillStyle='#35223a'; ctx.fillRect(5.3,4,1.5,3); circle(6,8.5,.9,'#35223a');
    } else if (type === 'christmasStar') {
      shape('#ffd15d', () => {
        for (let i=0;i<10;i++) {
          const a=i*Math.PI/5-Math.PI/2, r=i%2 ? 4.5 : 10;
          const x=Math.cos(a)*r, y=Math.sin(a)*r;
          if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        }
      });
    } else {
      shape('#8ee4a7', () => { ctx.moveTo(-10,-4); ctx.lineTo(10,-4); ctx.lineTo(10,4); ctx.lineTo(-10,4); });
      ctx.strokeStyle='#35223a'; ctx.beginPath(); ctx.moveTo(-7,0); ctx.lineTo(7,0);
      ctx.moveTo(-4,-3); ctx.lineTo(-7,0); ctx.lineTo(-4,3);
      ctx.moveTo(4,-3); ctx.lineTo(7,0); ctx.lineTo(4,3); ctx.stroke();
    }
    ctx.restore(); return true;
  }
  // A corner warning mark keeps hazards identifiable without relying on color.
  function drawHolidayHazardMark(ctx) {
    ctx.save();
    ctx.fillStyle = '#ffe3a2'; ctx.strokeStyle = '#24182a'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(7,-10); ctx.lineTo(12,-2); ctx.lineTo(2,-2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#24182a'; ctx.fillRect(6.4,-7.7,1.3,3);
    ctx.fillRect(6.4,-3.8,1.3,1.3); ctx.restore();
  }
  function holidayPickupFeedback(type) {
    const pl = language === 'pl';
    const feedback = {
      extralife: ['Extra life · +1 life','Dodatkowe życie · +1 życie'],
      widepaddle: ['Wide paddle · ' + PERK_DURATION + 's','Szersza paletka · ' + PERK_DURATION + ' s'],
      quickpaddle: ['Quick paddle · ' + PERK_DURATION + 's','Szybsza paletka · ' + PERK_DURATION + ' s'],
      bigball: ['Big ball · ' + PERK_DURATION + 's','Duża piłka · ' + PERK_DURATION + ' s'],
      slowball: ['Slow ball · ' + PERK_DURATION + 's','Wolna piłka · ' + PERK_DURATION + ' s'],
      phaseball: ['Phase ball · ' + PERK_DURATION + 's','Przenikająca piłka · ' + PERK_DURATION + ' s'],
      netbarrier: ['Safety net · ' + PERK_DURATION + 's','Siatka ochronna · ' + PERK_DURATION + ' s'],
      multiball: ['Multiball · +2 balls','Wielopiłka · +2 piłki'],
      explosiveball: ['Fireball · +4 charges','Ognista piłka · +4 ładunki'],
      ammoGun: ['Snowball ammo · +20','Amunicja do śnieżek · +20'],
      ammoRocket: ['Snowball volley · +1','Salwa śnieżek · +1'],
      freezepaddle: ['Frozen paddle · 0.5s','Zamrożona paletka · 0,5 s'],
      shrinkpaddle: ['Small paddle · ' + IMPEDIMENT_DURATION + 's','Mała paletka · ' + IMPEDIMENT_DURATION + ' s'],
      slowpaddle: ['Slow paddle · ' + IMPEDIMENT_DURATION + 's','Wolna paletka · ' + IMPEDIMENT_DURATION + ' s'],
      fastball: ['Fast ball · ' + IMPEDIMENT_DURATION + 's','Szybka piłka · ' + IMPEDIMENT_DURATION + ' s'],
      smallball: ['Small ball · ' + IMPEDIMENT_DURATION + 's','Mała piłka · ' + IMPEDIMENT_DURATION + ' s']
    };
    return feedback[type]?.[pl ? 1 : 0] || holidayPickupName(type) || tr(CAPSULE_INFO[type].name);
  }
  function decorateHolidayShop() {
    if (!holidayActive) return;
    const pl = language === 'pl';
    const cards = [...shopItemsEl.querySelectorAll('.shopItem')];
    for (const card of cards) {
      const title = card.querySelector('h3')?.textContent || '';
      const buttons = [...card.querySelectorAll('button')];
      for (const button of buttons) {
        if (!button.disabled) continue;
        const price = Number(button.textContent.match(/—\s*(\d+)/)?.[1]);
        const reason = button.textContent === 'MAXED'
          ? (pl ? 'Osiągnięto maksymalny poziom.' : 'Maximum level reached.')
          : price > cores
            ? (pl ? 'Brakuje ' + (price - cores) + ' pierników.' : 'Need ' + (price - cores) + ' more gingerbread.')
            : (pl ? 'Osiągnięto limit amunicji.' : 'Ammo capacity reached.');
        const hint = document.createElement('small');
        hint.className = 'holidayPurchaseReason';
        hint.textContent = button.textContent + ' · ' + reason;
        button.parentElement.appendChild(hint);
        button.title = reason;
        button.setAttribute('aria-label', button.textContent + ' · ' + reason);
      }
      const icon = card.querySelector('.icon');
      if (icon && title === 'Snowball Launcher') icon.textContent = '❄⁺';
      if (icon && title === 'Gun Ammo') icon.textContent = '❄▤';
      const note = document.createElement('small'); note.className = 'holidayShopNote';
      const life = title === 'Reinforced Hull';
      const ammo = title === 'Gun Ammo' || title === 'Snowball volleys';
      note.textContent = life ? (pl ? 'Działa od razu' : 'Applies immediately')
        : ammo ? (pl ? 'Amunicja do wykorzystania w tej kampanii' : 'Ammo for this campaign')
        : (pl ? 'Ulepszenie do końca kampanii' : 'Upgrade lasts for this campaign');
      card.appendChild(note);
      if (pl) {
        const labels = {
          'Paddle Plating': ['Szersza paletka', '+8% szerokości paletki na poziom.'],
          'Cannon Rounds': ['Moc działa', '+1 do obrażeń działa na poziom.'],
          'Salvage Scanner': ['Szansa na bonus', '+6 punktów procentowych szansy na bonus na poziom.'],
          'Thruster Boost': ['Szybsze sanie', '+15% szybkości sań na poziom.'],
          'Reinforced Hull': ['Dodatkowe życie', '+1 życie natychmiast.'],
          'Gun Ammo': ['Amunicja do śnieżek', 'Uzupełnia wspólną amunicję działa.']
        };
        if (labels[title]) {
          card.querySelector('h3').textContent = labels[title][0];
          const description = card.querySelector('p');
          if (description) description.textContent = labels[title][1];
        }
      } else {
        const names = {'Paddle Plating':'Wider paddle','Cannon Rounds':'Cannon damage',
          'Salvage Scanner':'Bonus chance','Thruster Boost':'Faster sleigh','Reinforced Hull':'Extra life',
          'Gun Ammo':'Snowball ammo'};
        if (names[title]) card.querySelector('h3').textContent = names[title];
      }
      const available = buttons.some(button => !button.disabled);
      const recommended = available && ((level === 1 && title === 'Paddle Plating' && upgrades.paddleWidth < 4) ||
        (level === 3 && ((life && lives <= 2) ||
          (title === 'Snowball Launcher' && !weaponsOwned.rocket))) ||
        (level === 4 && title === 'Paddle Plating' && upgrades.paddleWidth < 4));
      if (recommended) {
        card.classList.add('holidayRecommended');
        const badge = document.createElement('span'); badge.className = 'holidayShopBadge';
        badge.textContent = pl ? 'Polecane na następny etap' : 'Recommended for next stage';
        card.prepend(badge);
      }
    }
  }
