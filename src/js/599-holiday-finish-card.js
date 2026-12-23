  // Preserve the original overlay structure when leaving the holiday results.
  let holidayFinishCard = null;
  let holidayFinishPlaceholders = [];
  function showHolidayFinishCard() {
    restoreHolidayFinishCard();
    const card = document.createElement('section');
    card.className = 'holidayFinishCard';
    card.setAttribute('aria-label', language === 'pl' ? 'Podsumowanie kampanii' : 'Campaign results');
    for (const id of ['menuHero', 'overlayMessage', 'holidayRunSummary', 'menuButtons']) {
      const node = document.getElementById(id);
      const marker = document.createComment('holiday result position');
      node.before(marker);
      holidayFinishPlaceholders.push([node, marker]);
      card.appendChild(node);
    }
    overlay.appendChild(card);
    holidayFinishCard = card;
  }
  function restoreHolidayFinishCard() {
    for (const [node, marker] of holidayFinishPlaceholders) marker.replaceWith(node);
    holidayFinishPlaceholders = [];
    if (holidayFinishCard) holidayFinishCard.remove();
    holidayFinishCard = null;
  }
