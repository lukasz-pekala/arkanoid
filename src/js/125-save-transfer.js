  // ---------- Save export / import ----------
  // All persistence is localStorage keys under the galaxyBreakers* prefix. Export bundles them
  // into one downloadable JSON file; import validates it back in. This is the cheap insurance
  // against a lost/corrupt profile (new device, cleared site data) and the escape hatch if a
  // future settings-schema change ever misbehaves — and it must stay stricter than the game
  // itself: a hand-edited or hostile file can only ever write galaxyBreakers* string values.
  function collectSaveData() {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf('galaxyBreakers') === 0) data[k] = localStorage.getItem(k);
      }
    } catch (e) { /* storage unavailable: caller sees an empty object and warns */ }
    return data;
  }
  function exportSaves() {
    if (!storageAvailable) { showToast('Storage is unavailable in this browser — nothing to export', false); return; }
    const data = collectSaveData();
    if (!Object.keys(data).length) { showToast('No saved data found yet — play a little first', false); return; }
    const payload = { app: 'galaxy-breakers', schemaVersion: SETTINGS_SCHEMA_VERSION, exportedAt: new Date().toISOString(), data };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'galaxy-breakers-save.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Save data exported', false);
  }
  function importSavesFromText(text) {
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) { showToast('Import failed — that file is not valid JSON', false); return; }
    // Accept both this exporter's wrapper and a bare { galaxyBreakersKey: "value" } object.
    const data = parsed && parsed.app === 'galaxy-breakers' ? parsed.data : parsed;
    if (!data || typeof data !== 'object' || Array.isArray(data)) { showToast('Import failed — unrecognised save file', false); return; }
    const entries = Object.keys(data).filter(k => /^galaxyBreakers[A-Za-z0-9_]*$/.test(k) && typeof data[k] === 'string');
    if (!entries.length) { showToast('Import failed — no galaxy-breakers save keys in that file', false); return; }
    if (!confirm(`Import ${entries.length} saved item(s)? This replaces your current progress, settings and high scores.`)) return;
    try {
      for (const k of entries) localStorage.setItem(k, data[k]);
    } catch (e) {
      markStorageUnavailable();
      showToast('Import failed — browser storage is unavailable', false);
      return;
    }
    showToast('Save imported — reloading…', true);
    setTimeout(() => location.reload(), 400);
  }
  const exportSavesBtn = document.getElementById('exportSavesBtn');
  const importSavesBtn = document.getElementById('importSavesBtn');
  const importSavesInput = document.getElementById('importSavesInput');
  if (exportSavesBtn) exportSavesBtn.addEventListener('click', exportSaves);
  if (importSavesBtn && importSavesInput) {
    importSavesBtn.addEventListener('click', () => importSavesInput.click());
    importSavesInput.addEventListener('change', () => {
      const file = importSavesInput.files && importSavesInput.files[0];
      importSavesInput.value = '';
      if (!file) return;
      if (file.size > 1024 * 1024) { showToast('Import failed — file is larger than 1 MB', false); return; }
      file.text().then(importSavesFromText, () => showToast('Import failed — could not read that file', false));
    });
  }
