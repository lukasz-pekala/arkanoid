  const languageFlag = document.getElementById('languageFlag');
  const languageSelect = document.getElementById('languageSelect');
  languageFlag.addEventListener('click', () => {
    languageSelect.classList.toggle('hidden');
    languageFlag.setAttribute('aria-expanded', String(!languageSelect.classList.contains('hidden')));
    if (!languageSelect.classList.contains('hidden')) languageSelect.focus();
  });
  languageSelect.addEventListener('change', () => {
    setLanguage(languageSelect.value); languageSelect.classList.add('hidden');
    languageFlag.setAttribute('aria-expanded','false');
  });
  document.getElementById('settingsLanguage').addEventListener('change', e => {
    setLanguage(e.target.value); languageSelect.value = language;
  });
  languageSelect.value = language;
  applyLanguage();
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') translateTree(record.target);
      else for (const node of record.addedNodes) translateTree(node);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
