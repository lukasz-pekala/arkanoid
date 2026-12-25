  // Lessons preview the actual game art on isolated canvases, never live bricks.
  let winterGuideFrame = 0;
  function paintWinterLesson(c, kind, t) {
    c.save();
    c.scale(2, 2);
    c.clearRect(0, 0, 150, 88);
    const pulse = Math.abs(t - .5) * 2;
    const hit = t >= .5;
    const burst = Math.max(0, (t - .5) * 2);
    const dot = (x, y, r, color) => {
      c.fillStyle = color;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    };
    function tile(type, x, y, width, hp = 3) {
      const brick = {type, x, y, w:width, h:24, hp, maxHp:3, frozen:kind === 'frozen', crackSeed:7};
      c.save();
      drawBrickVisual(c, brick, t * 2.6);
      drawHolidayBrickTrim(brick, c);
      c.restore();
    }
    function sled(x) {
      c.save(); c.translate(x, 68);
      c.strokeStyle = '#ffdb8d'; c.fillStyle = '#dc4554'; c.lineWidth = 2;
      const body = new Path2D('M-25 -7 Q-4 0 25 -7 L19 5 H-20 Z');
      c.fill(body); c.stroke(body);
      c.stroke(new Path2D('M-20 11 H18 Q26 11 26 5 M-12 5 V11 M12 5 V11'));
      c.restore();
    }
    if (kind === 'gifts') {
      drawGift(90, 14 + Math.min(37, 48*t*t), 10, GIFT_PALETTE[0][0], c);
      sled(35 + 55 * Math.min(1, t * 1.4));
    } else if (kind === 'boss') {
      // Show the dangerous trajectory and timing rather than obscuring the shot.
      c.setLineDash([3,4]); c.strokeStyle = '#ffae80';
      c.beginPath(); c.moveTo(32, 7); c.lineTo(99, 66); c.stroke();
      c.setLineDash([]);
      c.save(); c.translate(32 + t*70, 7 + t*62); c.rotate(-.8);
      c.fillStyle = '#95ecff'; c.strokeStyle = '#fff';
      const dart = new Path2D('M-6 -9 L0 -13 L6 -9 L0 16 Z');
      c.fill(dart); c.stroke(dart); c.restore();
      sled(99 - 55 * Math.min(1, burst*2));
    } else {
      const multi = kind === 'explosive' || kind === 'conductor';
      if (multi) for (const x of [6, 100]) tile('normal', x, 20, 44, hit ? 2 : 3);
      if (kind === 'gold' && hit) {
        for (let i=-1; i<=1; i++) {
          c.save(); c.translate(75 + 45*i*burst, 34 + 38*burst*burst);
          drawHolidayPickupArt(c, ['extralife','christmasStar','ammoRocket'][i+1]); c.restore();
        }
      } else if (kind !== 'explosive' || !hit) {
        const w = multi ? 44 : 78;
        const x = kind === 'mover' ? 36 + Math.sin(t * Math.PI * 2)*28 : 75-w/2;
        tile(kind === 'frozen' ? 'normal' : kind, x, 20, w,
          hit && (kind === 'frozen' || kind === 'metal') ? 2 : 3);
      }
      if (kind !== 'mover') dot(75 + 95*(t-.5), 50 + pulse*35, 5, '#fff');
      if (hit && kind !== 'mover' && kind !== 'gold') {
        c.globalAlpha = 1 - burst;
        for (let n=0; n<12; n++) {
          const r = (multi ? 65 : 28) * burst + 6;
          const angle = n * Math.PI / 6;
          dot(75 + r*Math.cos(angle), (multi?32:44) + r*Math.sin(angle),
            multi ? 4 : 2, kind === 'explosive' ? '#ffac50' : '#a9efff');
        }
      }
    }
    c.restore();
  }

  function startWinterGuide(items) {
    const pl = language === 'pl';
    const scenes = Array.from(items.querySelectorAll('.mechanicIcon'), badge => {
      const canvas = document.createElement('canvas');
      canvas.width = 300; canvas.height = 176;
      badge.replaceChildren(canvas);
      const kind = badge.dataset.kind;
      if (kind === 'gold') badge.nextElementSibling.querySelector('strong').textContent = pl ? 'Prezent' : 'Gift brick';
      if (kind === 'boss') badge.nextElementSibling.querySelector('p').textContent = pl
        ? 'Uskakuj przed soplami. Trafienie na chwilę zamraża sanie.'
        : 'Dodge the icicles. A hit briefly freezes your sleigh.';
      return {c:canvas.getContext('2d'), kind};
    });
    const still = reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    function draw(now) {
      if (!previewDialog.open) return;
      const t = still ? .46 : (now - start) % 2600 / 2600;
      for (const {c,kind} of scenes) paintWinterLesson(c, kind, t);
      if (!still) winterGuideFrame = requestAnimationFrame(draw);
    }
    draw(start);
  }
  previewDialog.addEventListener('keydown', event => {
    if (!holidayActive || event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) closeMechanicPreview();
  });
  document.getElementById('mechanicPreviewItems').addEventListener('click', () => {
    if (holidayActive) closeMechanicPreview();
  });

  // Keep the live controls from the standard guide so key bindings stay accurate.
  const winterGuideTopics = [
    ['Pięć bram', 'Five gates',
      'Rozbij wszystkie zniszczalne klocki i odzyskaj dzwonki. Każdy klocek daje piernik. W kooperacji wynik i życia są wspólne.',
      'Break every destructible brick to recover the bells. Each brick earns one gingerbread. In co-op you share lives and points.'],
    ['Odbicia od ścian', 'Bank returns',
      'Odbij piłkę od bocznej ściany w klocek. Zyskasz 50 punktów i 4 jednostki energii raz na odbicie paletką.',
      'Bounce off a side wall into a brick for 50 points and 4 charge, once per paddle return.'],
    ['Deszcz śnieżek', 'Snowball rain',
      'Rozbijaj klocki i łącz trafienia. Przy 100% dotknij panelu lub naciśnij V. Śnieżki omijają metal, ściany i bossów.',
      'Break bricks and chain hits. At 100%, tap the panel or press V. Metal, walls and bosses resist the snowballs.'],
    ['Prezenty i bonusy', 'Gifts and bonuses',
      'Łap zielone bonusy i omijaj czerwone pułapki. Gwiazda daje 250 punktów, węgielek zabiera 10 pierników.',
      'Catch green bonuses and avoid red hazards. A star earns 250 points. Coal costs 10 gingerbread.'],
    ['Warsztat Mikołaja', 'Santa’s workshop',
      'Wydawaj pierniki na ulepszenia. Działo i wyrzutnia korzystają ze wspólnej amunicji. Zmieniaj broń przyciskiem ZMIANA lub klawiszem Q (gracz 2 używa I).',
      'Spend gingerbread on upgrades. The cannon and launcher share ammunition. Use SWAP or Q to switch weapons (I for player 2).'],
    ['Lot po prezenty', 'Gift flight',
      'Po piątej bramie kieruj saniami na boki. Każdy prezent daje 10 punktów i 1 piernik. Lot kończy kampanię.',
      'After the fifth gate, steer left and right. Each gift earns 10 points and one gingerbread. The flight ends the campaign.'],
    ['Pauza', 'Pause',
      'Naciśnij P lub dotknij przycisku pauzy, aby przerwać grę.',
      'Press P or tap the pause button to take a break.']
  ];
  howToPlayBtn.addEventListener('click', () => {
    if (!holidayActive) return;
    const list = document.getElementById('howToPlayList');
    list.querySelectorAll('.winterTopic').forEach(el => el.remove());
    const lang = language === 'pl' ? 0 : 1;
    winterGuideTopics.forEach((topic, index) => {
      const row = document.createElement('div');
      row.className = 'winterTopic howToPlayRow';
      const heading = document.createElement('h2'), detail = document.createElement('p');
      heading.textContent = topic[lang]; detail.textContent = topic[2+lang];
      row.append(heading, detail);
      if (index === 0) list.prepend(row);
      else list.append(row);
    });
  });
  for (const [id, key] of Object.entries({howToPlayBtn:'shipSpeed', brickGuideMenuBtn:'cannon', capsuleLegendMenuBtn:'life', collectionMenuBtn:'dropRate'})) {
    const art = document.createElement('span');
    art.className = 'winterHelpArt';
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = '<svg viewBox="0 0 48 48" width="38" height="38">' + workshopArt[key] + '</svg>';
    document.getElementById(id).prepend(art);
  }
