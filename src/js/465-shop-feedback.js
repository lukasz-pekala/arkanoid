  // Add accessible purchase feedback after the shop cards have been built.
  function enhanceShopCards(root, balance) {
    for (const card of root.querySelectorAll('.shopItem')) {
      const title = card.querySelector('h3')?.textContent || '';
      const buttons = [...card.querySelectorAll('button')];
      const costs = [];
      for (const button of buttons) {
        const match = button.textContent.match(/—\s*(\d+)/);
        if (match) costs.push(Number(match[1]));
        button.setAttribute('aria-label', tr(title) + ': ' + tr(button.textContent));
      }
      const note = document.createElement('div');
      note.className = 'shopAvailability';
      if (card.classList.contains('maxed')) {
        note.textContent = 'Fully upgraded';
      } else if (buttons.length && buttons.every(button => button.disabled)) {
        const cheapest = Math.min(...costs);
        note.textContent = Number.isFinite(cheapest) && cheapest > balance
          ? tr(holidayActive ? 'Missing gingerbread' : 'Missing cores') + ': ' + (cheapest - balance)
          : 'Ammo capacity reached';
      } else {
        continue;
      }
      card.appendChild(note);
    }
  }
