const Items = (() => {
  function uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  function now() { return new Date().toISOString(); }

  const CAT_LABEL = {
    physical:   '1. 물성평가',
    functional: '2. 기능성 평가',
    stability:  '3. 보관성능',
  };
  const CAT_ORDER = { physical: 0, functional: 1, stability: 2 };

  return {
    CAT_LABEL,

    getAll({ includeInactive = false, category = null, keyword = '' } = {}) {
      let items = Store.getItems();
      if (!includeInactive) items = items.filter(i => i.isActive);
      if (category) items = items.filter(i => i.category === category);
      if (keyword) {
        const kw = keyword.toLowerCase();
        items = items.filter(i =>
          i.itemName.toLowerCase().includes(kw) ||
          i.subItemName.toLowerCase().includes(kw) ||
          i.criteria.toLowerCase().includes(kw)
        );
      }
      return items.sort((a, b) => {
        const co = CAT_ORDER[a.category] - CAT_ORDER[b.category];
        if (co !== 0) return co;
        return parseFloat(a.no) - parseFloat(b.no);
      });
    },

    getById(id) {
      return Store.getItems().find(i => i.id === id) || null;
    },

    add(data) {
      const items = Store.getItems();
      const t = now();
      const item = {
        id:           uuid(),
        category:     data.category,
        no:           data.no || '',
        itemName:     data.itemName || '',
        subItemName:  data.subItemName || '',
        criteria:     data.criteria || '',
        isActive:     true,
        version:      1,
        createdAt:    t,
        updatedAt:    t,
        history:      [],
      };
      items.push(item);
      Store.setItems(items);
      return item;
    },

    update(id, data) {
      const items = Store.getItems();
      const idx = items.findIndex(i => i.id === id);
      if (idx === -1) return null;
      const old = items[idx];
      const snapshot = { ...old, history: [] };
      const updated = {
        ...old,
        category:    data.category    ?? old.category,
        no:          data.no          ?? old.no,
        itemName:    data.itemName    ?? old.itemName,
        subItemName: data.subItemName ?? old.subItemName,
        criteria:    data.criteria    ?? old.criteria,
        isActive:    data.isActive    ?? old.isActive,
        version:     old.version + 1,
        updatedAt:   now(),
        history:     [
          ...old.history,
          { version: old.version, changedAt: old.updatedAt, memo: data.memo || '', snapshot }
        ],
      };
      // Trim history to last 50
      if (updated.history.length > 50) updated.history = updated.history.slice(-50);
      items[idx] = updated;
      Store.setItems(items);
      return updated;
    },

    deactivate(id, memo = '') {
      return this.update(id, { memo, isActive: false });
    },

    bulkInsert(dataArray) {
      const items = Store.getItems();
      const t = now();
      for (const data of dataArray) {
        items.push({
          id:          uuid(),
          category:    data.category,
          no:          data.no || '',
          itemName:    data.itemName || '',
          subItemName: data.subItemName || '',
          criteria:    data.criteria || '',
          isActive:    true,
          version:     1,
          createdAt:   t,
          updatedAt:   t,
          history:     [],
        });
      }
      Store.setItems(items);
    },
  };
})();
