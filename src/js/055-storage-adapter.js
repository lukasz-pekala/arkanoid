  // Session values shadow persistent storage after a failed write or removal.
  const storedValueOverrides = new Map();
  function readStoredValue(key, fallback = null) {
    if (storedValueOverrides.has(key)) {
      const value = storedValueOverrides.get(key);
      return value === null ? fallback : value;
    }
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_) { return fallback; }
  }
  // Saved JSON may be syntactically valid but have an unusable top-level shape.
  function readStoredJson(key, fallback) {
    try {
      const value = JSON.parse(readStoredValue(key));
      if (Array.isArray(fallback)) return Array.isArray(value) ? value.filter(v => v && typeof v === 'object' && !Array.isArray(v)) : fallback;
      return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback;
    } catch (_) { return fallback; }
  }
  function writeStoredValue(key, value) {
    value = String(value);
    try {
      localStorage.setItem(key, value);
      storedValueOverrides.delete(key);
      return true;
    } catch (_) {
      storedValueOverrides.set(key, value);
      markStorageUnavailable();
      return false;
    }
  }
  function removeStoredValue(key) {
    try {
      localStorage.removeItem(key);
      storedValueOverrides.delete(key);
      return true;
    } catch (_) {
      storedValueOverrides.set(key, null);
      markStorageUnavailable();
      return false;
    }
  }
  function collectStoredValues(prefix) {
    const keys = new Set(storedValueOverrides.keys());
    try {
      for (let i = 0; i < localStorage.length; i++) keys.add(localStorage.key(i));
    } catch (_) {}
    const data = {};
    for (const key of keys) {
      if (key && key.startsWith(prefix)) {
        const value = readStoredValue(key);
        if (value !== null) data[key] = value;
      }
    }
    return data;
  }
