const Store = (() => {
  const KEYS = { items: 'qspec_items', specs: 'qspec_specs', meta: 'qspec_meta' };

  function load(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
  }
  function save(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  return {
    getItems()       { return load(KEYS.items)  || []; },
    setItems(v)      { save(KEYS.items, v); },
    getSpecs()       { return load(KEYS.specs)  || []; },
    setSpecs(v)      { save(KEYS.specs, v); },
    getMeta()        { return load(KEYS.meta)   || {}; },
    setMeta(v)       { save(KEYS.meta, v); },

    updateMeta(patch) {
      save(KEYS.meta, Object.assign(this.getMeta(), patch));
    },

    getStorageUsageKB() {
      let bytes = 0;
      for (const k of Object.values(KEYS)) {
        const v = localStorage.getItem(k);
        if (v) bytes += new TextEncoder().encode(v).length;
      }
      return Math.round(bytes / 1024);
    },

    exportAll() {
      const data = {};
      for (const [name, key] of Object.entries(KEYS)) data[name] = load(key);
      data._exportedAt = new Date().toISOString();
      data._version = '1.0';
      return data;
    },

    importAll(data) {
      if (data.items  !== undefined) save(KEYS.items,  data.items);
      if (data.specs  !== undefined) save(KEYS.specs,  data.specs);
      if (data.meta   !== undefined) save(KEYS.meta,   data.meta);
    },

    isFirstRun() {
      return load(KEYS.meta) === null;
    }
  };
})();
