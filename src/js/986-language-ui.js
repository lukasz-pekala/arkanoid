  const languageFlag = document.getElementById('languageFlag');
  const languageSelect = document.getElementById('languageSelect');
  const languageOptions = [...languageSelect.querySelectorAll('[data-language]')];
  function closeLanguageMenu(restoreFocus = false) {
    languageSelect.classList.add('hidden');
    languageFlag.setAttribute('aria-expanded', 'false');
    if (restoreFocus) languageFlag.focus();
  }
  languageFlag.addEventListener('click', () => {
    if (!languageSelect.classList.contains('hidden')) { closeLanguageMenu(); return; }
    languageSelect.classList.remove('hidden');
    languageFlag.setAttribute('aria-expanded', 'true');
    languageOptions.find(b => b.dataset.language === language)?.focus();
  });
  languageOptions.forEach(button => button.addEventListener('click', () => {
    setLanguage(button.dataset.language);
    closeLanguageMenu(true);
  }));
  document.addEventListener('pointerdown', e => {
    if (!document.getElementById('languageControl').contains(e.target)) closeLanguageMenu();
  });
  document.getElementById('languageControl').addEventListener('keydown', e => {
    if (e.key === 'Escape' && !languageSelect.classList.contains('hidden')) {
      e.preventDefault(); e.stopPropagation(); closeLanguageMenu(true);
    } else if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault(); e.stopPropagation();
      if (languageSelect.classList.contains('hidden')) { languageFlag.click(); return; }
      const i = languageOptions.indexOf(document.activeElement);
      languageOptions[(i + (e.key === 'ArrowDown' ? 1 : -1) + languageOptions.length) % languageOptions.length].focus();
    }
  });
  document.getElementById('languageControl').addEventListener('focusout', e => {
    if (!document.getElementById('languageControl').contains(e.relatedTarget)) closeLanguageMenu();
  });
  document.getElementById('settingsLanguage').addEventListener('change', e => setLanguage(e.target.value));
  applyLanguage();
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') translateTree(record.target);
      else for (const node of record.addedNodes) translateTree(node);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
