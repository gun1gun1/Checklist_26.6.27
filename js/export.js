const Export = (() => {
  const PURPOSE_TEXT =
    '목표 품질을 기술함으로 인하여 명확한 실험의 방향을 결정하여 개발 일정을 단축시키고\n' +
    '개발 검토 결과를 수치화 및 객관화함으로 개발품의 품질을 향상시키고자 함';

  const CAT_TITLE = {
    physical:   '1. 물성평가',
    functional: '2. 기능성 평가',
    stability:  '3. 제품 안정성 평가 ( 보관성능 )',
  };
  const CAT_ORDER = ['physical', 'functional', 'stability'];

  function dateStr() {
    return new Date().toISOString().slice(0, 10).replace(/-/g, '');
  }

  function buildRows(spec) {
    const rows = [];
    const s = (v) => ({ v, t: 's' });
    const bold = (v) => ({ v, t: 's', s: { font: { bold: true } } });

    // Header
    rows.push([s(''), s('목표 품질 기술서 < Ink Quality Inspection Check List >')]);
    rows.push([s(''), s('테 마 :'), s(spec.productName)]);
    rows.push([s(''), s('*  목 적 :'), s(PURPOSE_TEXT)]);
    rows.push([]);
    rows.push([]);

    // Group items by category
    const grouped = { physical: [], functional: [], stability: [] };
    for (const item of spec.items) {
      if (grouped[item.category]) grouped[item.category].push(item);
    }

    for (const cat of CAT_ORDER) {
      const catItems = grouped[cat];
      if (!catItems.length) continue;

      rows.push([s(''), s(''), s(CAT_TITLE[cat])]);
      rows.push([]);
      rows.push([s(''), s('No.'), s('검사 항목'), s(''), s('검 사 기 준'), s('체크 사항')]);

      for (const item of catItems) {
        const effectiveCriteria = item.overrideCriteria || item.criteria;
        rows.push([
          s(''),
          s(item.no),
          s(item.itemName),
          s(item.subItemName || ''),
          s(effectiveCriteria),
          s('√'),
        ]);
      }
      rows.push([]);
      rows.push([]);
    }

    return rows;
  }

  return {
    toXlsx(spec) {
      if (typeof XLSX === 'undefined') {
        alert('SheetJS 라이브러리를 불러오지 못했습니다. 페이지를 새로 고침해 주세요.');
        return;
      }
      const rows = buildRows(spec);
      const ws = XLSX.utils.aoa_to_sheet(rows);

      // Column widths
      ws['!cols'] = [
        { wch: 2 },   // A
        { wch: 8 },   // B: No.
        { wch: 20 },  // C: 항목명
        { wch: 12 },  // D: 소항목
        { wch: 60 },  // E: 검사기준
        { wch: 8 },   // F: 체크
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, spec.productName.slice(0, 31));

      const filename = `목표품질기술서_${spec.productName}_${dateStr()}.xlsx`;
      XLSX.writeFile(wb, filename);
    },

    backupAll() {
      const data = Store.exportAll();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qspec_backup_${dateStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      Store.updateMeta({ lastBackupAt: new Date().toISOString() });
    },

    restoreAll(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = JSON.parse(e.target.result);
            if (!data.items && !data.specs) {
              reject(new Error('올바른 백업 파일이 아닙니다.'));
              return;
            }
            Store.importAll(data);
            resolve();
          } catch {
            reject(new Error('파일 파싱 오류. 올바른 JSON 파일인지 확인하세요.'));
          }
        };
        reader.onerror = () => reject(new Error('파일 읽기 실패'));
        reader.readAsText(file);
      });
    },
  };
})();
