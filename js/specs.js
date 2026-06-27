const Specs = (() => {
  function uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }
  function now() { return new Date().toISOString(); }

  return {
    getAll() {
      return Store.getSpecs().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    getById(id) {
      return Store.getSpecs().find(s => s.id === id) || null;
    },

    create(productName) {
      const specs = Store.getSpecs();
      const spec = {
        id:           uuid(),
        productName:  productName.trim(),
        status:       'draft',
        createdAt:    now(),
        finalizedAt:  null,
        items:        [],
      };
      specs.push(spec);
      Store.setSpecs(specs);
      return spec;
    },

    saveItems(specId, selectedItems, overrides = {}) {
      const specs = Store.getSpecs();
      const idx = specs.findIndex(s => s.id === specId);
      if (idx === -1) return null;
      specs[idx].items = selectedItems.map(item => ({
        itemId:          item.id,
        snapshotVersion: item.version,
        overrideCriteria: overrides[item.id] || '',
        // Full snapshot
        category:    item.category,
        no:          item.no,
        itemName:    item.itemName,
        subItemName: item.subItemName,
        criteria:    item.criteria,
      }));
      Store.setSpecs(specs);
      return specs[idx];
    },

    finalize(specId) {
      const specs = Store.getSpecs();
      const idx = specs.findIndex(s => s.id === specId);
      if (idx === -1) return null;
      specs[idx].status = 'final';
      specs[idx].finalizedAt = now();
      Store.setSpecs(specs);
      return specs[idx];
    },

    delete(specId) {
      const specs = Store.getSpecs().filter(s => s.id !== specId);
      Store.setSpecs(specs);
    },

    getRecentSpecs(n = 5) {
      return this.getAll().slice(0, n);
    },
  };
})();
