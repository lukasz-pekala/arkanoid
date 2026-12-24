  // Add accessible purchase feedback after the shop cards have been built.
  function enhanceShopCards(root, balance, locale = 'en') {
    for (const card of root.querySelectorAll('.shopItem')) {
      const title = card.querySelector('h3')?.textContent || '';
      const buttons = [...card.querySelectorAll('button')];
      const costs = [];
      for (const button of buttons) {
        const match = button.textContent.match(/—\s*(\d+)/);
        if (match) {
          const cost = Number(match[1]);
          costs.push(cost);
          const price = holidayActive
            ? (locale === 'pl' ? cost + ' ' + (cost === 1 ? 'piernik' : cost % 10 >= 2 && cost % 10 <= 4 && !(cost % 100 >= 12 && cost % 100 <= 14) ? 'pierniki' : 'pierników') : cost + ' gingerbread')
            : cost + (locale === 'pl' ? ' ' + (cost === 1 ? 'rdzeń' : cost % 10 >= 2 && cost % 10 <= 4 && !(cost % 100 >= 12 && cost % 100 <= 14) ? 'rdzenie' : 'rdzeni') : ' cores');
          button.textContent = button.textContent.replace(match[0], '— ' + price);
        }
        button.setAttribute('aria-label', tr(title) + ': ' + tr(button.textContent));
      }
      const note = document.createElement('div');
      note.className = 'shopAvailability';
      if (card.classList.contains('maxed')) {
        note.textContent = 'Fully upgraded';
      } else if (buttons.length && buttons.every(button => button.disabled)) {
        const cheapest = Math.min(...costs);
        const missing = cheapest - balance;
        note.textContent = Number.isFinite(cheapest) && cheapest > balance
          ? locale === 'pl'
            ? 'Brakuje ' + missing + ' ' + (holidayActive ? (missing === 1 ? 'piernika' : 'pierników') : (missing === 1 ? 'rdzenia' : 'rdzeni'))
            : 'Need ' + missing + (holidayActive ? ' more gingerbread' : ' more cores')
          : tr('Ammo capacity reached');
      } else {
        continue;
      }
      card.appendChild(note);
    }
  }
