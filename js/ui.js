// ===== 유틸 =====
function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function fmtDate(iso) {
  if (!iso) return '-';
  return iso.slice(0, 10);
}
function fmtDatetime(iso) {
  if (!iso) return '-';
  return iso.slice(0, 16).replace('T', ' ');
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast' + (type ? ' ' + type : '');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.add('hidden'), 2500);
}

function showModal(msg, onConfirm) {
  const m = document.getElementById('modal');
  document.getElementById('modal-message').textContent = msg;
  m.classList.remove('hidden');
  const cancel  = document.getElementById('modal-cancel');
  const confirm = document.getElementById('modal-confirm');
  const close = () => m.classList.add('hidden');
  cancel.onclick  = close;
  document.getElementById('modal-backdrop').onclick = close;
  confirm.onclick = () => { close(); onConfirm(); };
}

function catBadge(cat) {
  const cls = { physical:'badge-cat-physical', functional:'badge-cat-functional', stability:'badge-cat-stability' };
  const label = { physical:'물성평가', functional:'기능성', stability:'보관성능' };
  return `<span class="badge ${cls[cat] || ''}">${label[cat] || cat}</span>`;
}

// ===== 화면 전환 =====
const screens = {};
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
    s.classList.add('hidden');
  });
  const target = document.getElementById('screen-' + name);
  if (target) { target.classList.remove('hidden'); target.classList.add('active'); }

  document.querySelectorAll('.nav-link').forEach(a => {
    a.classList.toggle('active', a.dataset.screen === name);
  });
}

// ===== 홈 화면 =====
function renderHome() {
  // Backup warning
  const meta = Store.getMeta();
  const warningEl = document.getElementById('backup-warning');
  if (meta.lastBackupAt) {
    const days = Math.floor((Date.now() - new Date(meta.lastBackupAt)) / 86400000);
    if (days >= 7) {
      document.getElementById('backup-days').textContent = days;
      warningEl.classList.remove('hidden');
    } else {
      warningEl.classList.add('hidden');
    }
  } else {
    warningEl.classList.add('hidden');
  }

  // Recent specs
  const recent = Specs.getRecentSpecs(5);
  const container = document.getElementById('recent-specs-list');
  const emptyEl   = document.getElementById('recent-specs-empty');
  if (!recent.length) {
    container.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');
  container.innerHTML = recent.map(s => `
    <div class="spec-card" data-spec-id="${esc(s.id)}">
      <div class="spec-card-name">${esc(s.productName)}</div>
      <div class="spec-card-meta">
        ${s.status === 'final'
          ? '<span class="badge badge-success">완성</span>'
          : '<span class="badge badge-draft">임시저장</span>'}
        &nbsp;${s.items.length}개 항목 &nbsp;•&nbsp; ${fmtDate(s.createdAt)}
      </div>
    </div>
  `).join('');
  container.querySelectorAll('.spec-card').forEach(el => {
    el.addEventListener('click', () => openSpecDetail(el.dataset.specId));
  });
}

// ===== 검토항목 목록 =====
let itemState = { cat: '', keyword: '' };

function renderItems() {
  const items = Items.getAll({ category: itemState.cat, keyword: itemState.keyword });
  const tbody = document.getElementById('item-table-body');
  const emptyEl = document.getElementById('item-table-empty');
  if (!items.length) {
    tbody.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');
  tbody.innerHTML = items.map(item => `
    <tr>
      <td>${esc(item.no)}</td>
      <td>
        <div class="item-name">${esc(item.itemName)}</div>
        ${item.subItemName ? `<div class="item-sub">${esc(item.subItemName)}</div>` : ''}
      </td>
      <td>${catBadge(item.category)}</td>
      <td><span class="badge badge-ver">v${item.version}</span></td>
      <td>
        <button class="btn btn-ghost" style="padding:4px 10px;font-size:0.8rem"
          data-edit-id="${esc(item.id)}">편집</button>
      </td>
    </tr>
  `).join('');
  tbody.querySelectorAll('[data-edit-id]').forEach(btn => {
    btn.addEventListener('click', () => openItemPanel(btn.dataset.editId));
  });
}

// ===== 항목 편집 패널 =====
let _panelMode = 'add'; // 'add' | 'edit'

function openItemPanel(itemId = null) {
  _panelMode = itemId ? 'edit' : 'add';
  const panel = document.getElementById('item-panel');
  panel.classList.remove('hidden');

  // 탭 초기화
  switchPanelTab('form');

  const titleEl = document.getElementById('panel-title');
  const deactivateBtn = document.getElementById('btn-item-deactivate');
  const memoGroup = document.getElementById('edit-memo-group');

  if (_panelMode === 'add') {
    titleEl.textContent = '새 항목 등록';
    deactivateBtn.style.display = 'none';
    memoGroup.style.display = 'none';
    document.getElementById('item-edit-id').value = '';
    document.getElementById('item-edit-category').value = itemState.cat || 'physical';
    document.getElementById('item-edit-no').value = '';
    document.getElementById('item-edit-name').value = '';
    document.getElementById('item-edit-sub').value = '';
    document.getElementById('item-edit-criteria').value = '';
    document.getElementById('item-edit-memo').value = '';
  } else {
    const item = Items.getById(itemId);
    if (!item) return;
    titleEl.textContent = '항목 편집';
    deactivateBtn.style.display = '';
    memoGroup.style.display = '';
    document.getElementById('item-edit-id').value = item.id;
    document.getElementById('item-edit-category').value = item.category;
    document.getElementById('item-edit-no').value = item.no;
    document.getElementById('item-edit-name').value = item.itemName;
    document.getElementById('item-edit-sub').value = item.subItemName;
    document.getElementById('item-edit-criteria').value = item.criteria;
    document.getElementById('item-edit-memo').value = '';
    renderHistoryList(item);
  }
}

function closeItemPanel() {
  document.getElementById('item-panel').classList.add('hidden');
}

function switchPanelTab(tabName) {
  document.querySelectorAll('[data-panel-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.panelTab === tabName);
  });
  document.getElementById('panel-tab-form').classList.toggle('hidden', tabName !== 'form');
  document.getElementById('panel-tab-history').classList.toggle('hidden', tabName !== 'history');
}

function renderHistoryList(item) {
  const list = document.getElementById('history-list');
  if (!item.history || !item.history.length) {
    list.innerHTML = '<p class="empty-msg">변경 이력이 없습니다.</p>';
    return;
  }
  const reversed = [...item.history].reverse();
  list.innerHTML = reversed.map((h, idx) => `
    <div class="history-item">
      <div class="history-item-header" data-hist-idx="${idx}">
        <span class="badge badge-ver history-ver-badge">v${h.version}</span>
        <span class="history-date">${fmtDatetime(h.changedAt)}</span>
        ${h.memo ? `<span class="history-memo">"${esc(h.memo)}"</span>` : ''}
        <span style="margin-left:auto;font-size:0.8rem;color:var(--muted)">▼</span>
      </div>
      <div class="history-item-body" id="hist-body-${idx}">
        <div class="history-field">
          <div class="history-field-label">검사항목</div>
          <div class="history-field-value">${esc(h.snapshot.itemName)}
            ${h.snapshot.subItemName ? ' / ' + esc(h.snapshot.subItemName) : ''}</div>
        </div>
        <div class="history-field">
          <div class="history-field-label">검사기준</div>
          <div class="history-field-value">${esc(h.snapshot.criteria)}</div>
        </div>
      </div>
    </div>
  `).join('');
  list.querySelectorAll('.history-item-header').forEach(header => {
    header.addEventListener('click', () => {
      const body = document.getElementById('hist-body-' + header.dataset.histIdx);
      body.classList.toggle('open');
    });
  });
}

function saveItemPanel() {
  const category = document.getElementById('item-edit-category').value;
  const no       = document.getElementById('item-edit-no').value.trim();
  const itemName = document.getElementById('item-edit-name').value.trim();
  const subItem  = document.getElementById('item-edit-sub').value.trim();
  const criteria = document.getElementById('item-edit-criteria').value.trim();
  const memo     = document.getElementById('item-edit-memo').value.trim();
  const id       = document.getElementById('item-edit-id').value;

  if (!itemName) { showToast('검사항목명을 입력하세요.', 'error'); return; }
  if (!criteria) { showToast('검사기준을 입력하세요.', 'error'); return; }

  if (_panelMode === 'add') {
    Items.add({ category, no, itemName, subItemName: subItem, criteria });
    showToast('항목이 등록되었습니다.', 'success');
  } else {
    Items.update(id, { category, no, itemName, subItemName: subItem, criteria, memo });
    showToast('항목이 수정되었습니다.', 'success');
  }
  closeItemPanel();
  renderItems();
}

// ===== 기술서 작성 마법사 =====
let wizardState = { step: 1, productName: '', selected: {}, cat: '' };

function initWizard() {
  wizardState = { step: 1, productName: '', selected: {}, cat: '' };
  document.getElementById('spec-product-name').value = '';
  goWizardStep(1);
}

function goWizardStep(step) {
  wizardState.step = step;
  document.querySelectorAll('.wizard-step').forEach((el, i) => {
    el.classList.toggle('hidden', i + 1 !== step);
  });
  document.querySelectorAll('.step-indicator .step').forEach((el, i) => {
    el.classList.toggle('active', i + 1 === step);
    el.classList.toggle('done',   i + 1 < step);
  });
  if (step === 2) renderWizardItems();
  if (step === 3) renderWizardReview();
}

function renderWizardItems() {
  const items = Items.getAll({ category: wizardState.cat });
  const tbody = document.getElementById('wizard-item-body');
  tbody.innerHTML = items.map(item => `
    <tr>
      <td><input type="checkbox" class="wizard-check" data-item-id="${esc(item.id)}"
        ${wizardState.selected[item.id] ? 'checked' : ''}></td>
      <td>${esc(item.no)}</td>
      <td>
        <div class="item-name">${esc(item.itemName)}</div>
        ${item.subItemName ? `<div class="item-sub">${esc(item.subItemName)}</div>` : ''}
      </td>
      <td>${catBadge(item.category)}</td>
    </tr>
  `).join('');
  tbody.querySelectorAll('.wizard-check').forEach(cb => {
    cb.addEventListener('change', () => {
      if (cb.checked) wizardState.selected[cb.dataset.itemId] = true;
      else delete wizardState.selected[cb.dataset.itemId];
      updateWizardCount();
    });
  });
  updateWizardCount();

  // check-all
  const all = document.getElementById('wizard-check-all');
  all.checked = false;
  all.onchange = () => {
    tbody.querySelectorAll('.wizard-check').forEach(cb => {
      cb.checked = all.checked;
      if (all.checked) wizardState.selected[cb.dataset.itemId] = true;
      else delete wizardState.selected[cb.dataset.itemId];
    });
    updateWizardCount();
  };
}

function updateWizardCount() {
  const cnt = Object.keys(wizardState.selected).length;
  document.getElementById('wizard-selected-count').textContent = cnt + '개 선택';
}

function renderWizardReview() {
  const ids = Object.keys(wizardState.selected);
  document.getElementById('wizard-review-title').textContent = wizardState.productName;
  document.getElementById('wizard-review-count').textContent = ids.length + '개 항목';

  const allItems = Items.getAll();
  const selectedItems = allItems.filter(i => wizardState.selected[i.id]);

  const grouped = { physical: [], functional: [], stability: [] };
  for (const item of selectedItems) {
    if (grouped[item.category]) grouped[item.category].push(item);
  }

  const CAT_LABELS = { physical: '1. 물성평가', functional: '2. 기능성 평가', stability: '3. 보관성능' };
  const container = document.getElementById('wizard-review-list');
  container.innerHTML = '';
  for (const cat of ['physical', 'functional', 'stability']) {
    if (!grouped[cat].length) continue;
    const section = document.createElement('div');
    section.className = 'review-section';
    section.innerHTML = `<div class="review-section-title">${CAT_LABELS[cat]}</div>`;
    for (const item of grouped[cat]) {
      const div = document.createElement('div');
      div.className = 'review-item';
      div.innerHTML = `
        <div class="review-item-header">
          <span class="review-item-name">${esc(item.no)} ${esc(item.itemName)}
            ${item.subItemName ? `<span class="item-sub" style="display:inline"> / ${esc(item.subItemName)}</span>` : ''}
          </span>
        </div>
        <div class="review-item-criteria-label">원본 검사기준:</div>
        <div class="review-item-criteria-text">${esc(item.criteria)}</div>
        <div class="review-override-label">이번 제품 전용 기준 (선택):</div>
        <textarea class="form-textarea-sm" data-override-id="${esc(item.id)}"
          placeholder="기준을 수정할 경우에만 입력. 비워두면 원본 기준 사용."></textarea>
      `;
      section.appendChild(div);
    }
    container.appendChild(section);
  }
}

function saveWizard() {
  const ids = Object.keys(wizardState.selected);
  if (!ids.length) { showToast('항목을 1개 이상 선택하세요.', 'error'); return; }

  const spec = Specs.create(wizardState.productName);
  const allItems = Items.getAll();
  const selected = allItems.filter(i => wizardState.selected[i.id]);

  const overrides = {};
  document.querySelectorAll('[data-override-id]').forEach(ta => {
    const val = ta.value.trim();
    if (val) overrides[ta.dataset.overrideId] = val;
  });

  Specs.saveItems(spec.id, selected, overrides);
  Specs.finalize(spec.id);

  showToast('기술서가 저장되었습니다.', 'success');
  showScreen('spec-list');
  renderSpecList();
}

// ===== 기술서 목록 =====
function renderSpecList() {
  const sort = document.getElementById('spec-sort').value;
  let specs = Specs.getAll();
  if (sort === 'name') specs.sort((a, b) => a.productName.localeCompare(b.productName));

  const container = document.getElementById('spec-list-container');
  const emptyEl   = document.getElementById('spec-list-empty');
  if (!specs.length) {
    container.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');
  container.innerHTML = specs.map(s => `
    <div class="spec-card" data-spec-id="${esc(s.id)}">
      <div class="spec-card-name">${esc(s.productName)}</div>
      <div class="spec-card-meta">
        ${s.status === 'final'
          ? '<span class="badge badge-success">완성</span>'
          : '<span class="badge badge-draft">임시저장</span>'}
        &nbsp;${s.items.length}개 항목 &nbsp;•&nbsp; ${fmtDate(s.createdAt)}
      </div>
    </div>
  `).join('');
  container.querySelectorAll('.spec-card').forEach(el => {
    el.addEventListener('click', () => openSpecDetail(el.dataset.specId));
  });
}

// ===== 기술서 상세 =====
let _currentSpecId = null;

function openSpecDetail(specId) {
  _currentSpecId = specId;
  const spec = Specs.getById(specId);
  if (!spec) return;

  const content = document.getElementById('spec-detail-content');

  const grouped = { physical: [], functional: [], stability: [] };
  for (const item of spec.items) {
    if (grouped[item.category]) grouped[item.category].push(item);
  }

  const CAT_TITLES = {
    physical:   '1. 물성평가',
    functional: '2. 기능성 평가',
    stability:  '3. 제품 안정성 평가 ( 보관성능 )',
  };

  let html = `
    <div class="spec-doc-header">
      <div class="spec-doc-title">목표 품질 기술서 &lt; Ink Quality Inspection Check List &gt;</div>
      <div class="spec-doc-theme">테 마 : <strong>${esc(spec.productName)}</strong></div>
      <div style="font-size:0.8rem;color:var(--muted);margin-top:4px">
        ${s_statusBadge(spec.status)} &nbsp; ${spec.items.length}개 항목 &nbsp; 작성일 ${fmtDate(spec.createdAt)}
        ${spec.finalizedAt ? ' &nbsp; 확정일 ' + fmtDate(spec.finalizedAt) : ''}
      </div>
    </div>
  `;

  for (const cat of ['physical', 'functional', 'stability']) {
    const catItems = grouped[cat];
    if (!catItems.length) continue;
    html += `
      <div class="spec-section">
        <div class="spec-section-title">${CAT_TITLES[cat]}</div>
        <table class="spec-table">
          <thead><tr>
            <th style="width:55px">No.</th>
            <th style="width:130px">검사항목</th>
            <th style="width:100px">소항목</th>
            <th>검 사 기 준</th>
            <th style="width:48px">체크</th>
          </tr></thead>
          <tbody>
            ${catItems.map(item => `
              <tr>
                <td>${esc(item.no)}</td>
                <td>${esc(item.itemName)}</td>
                <td>${esc(item.subItemName || '')}</td>
                <td class="criteria-cell">${esc(item.overrideCriteria || item.criteria)}</td>
                <td style="text-align:center">√</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  content.innerHTML = html;
  showScreen('spec-detail');
}

function s_statusBadge(status) {
  return status === 'final'
    ? '<span class="badge badge-success">완성</span>'
    : '<span class="badge badge-draft">임시저장</span>';
}

// ===== 설정 화면 =====
function renderSettings() {
  const usageKB = Store.getStorageUsageKB();
  const maxKB   = 5120; // 5 MB 기준
  const pct     = Math.min(100, Math.round(usageKB / maxKB * 100));
  document.getElementById('storage-bar-fill').style.width = pct + '%';
  document.getElementById('storage-usage-label').textContent = usageKB + ' KB / 5,120 KB (' + pct + '%)';

  const meta = Store.getMeta();
  const lastBackup = document.getElementById('last-backup-label');
  if (meta.lastBackupAt) {
    const days = Math.floor((Date.now() - new Date(meta.lastBackupAt)) / 86400000);
    lastBackup.textContent = fmtDate(meta.lastBackupAt) + ' (' + days + '일 전)';
  } else {
    lastBackup.textContent = '없음';
  }
}

// ===== 시드 데이터 모달 =====
function checkFirstRun() {
  if (!Store.isFirstRun()) return;
  document.getElementById('seed-modal').classList.remove('hidden');
}

// ===== 이벤트 바인딩 =====
document.addEventListener('DOMContentLoaded', () => {

  // 네비게이션
  document.querySelectorAll('.nav-link').forEach(a => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const screen = a.dataset.screen;
      showScreen(screen);
      if (screen === 'home')      renderHome();
      if (screen === 'items')     renderItems();
      if (screen === 'new-spec')  initWizard();
      if (screen === 'spec-list') renderSpecList();
      if (screen === 'settings')  renderSettings();
    });
  });

  // 홈 버튼
  document.querySelector('[data-action="goto-new-spec"]').addEventListener('click', () => {
    showScreen('new-spec');
    initWizard();
  });
  document.querySelector('[data-action="goto-items"]').addEventListener('click', () => {
    showScreen('items');
    renderItems();
  });
  document.getElementById('goto-backup').addEventListener('click', (e) => {
    e.preventDefault();
    showScreen('settings');
    renderSettings();
  });

  // 검토항목 탭 & 검색
  document.getElementById('item-cat-tabs').addEventListener('click', (e) => {
    if (!e.target.classList.contains('tab')) return;
    document.querySelectorAll('#item-cat-tabs .tab').forEach(t => t.classList.remove('active'));
    e.target.classList.add('active');
    itemState.cat = e.target.dataset.cat;
    renderItems();
  });
  document.getElementById('item-search').addEventListener('input', (e) => {
    itemState.keyword = e.target.value;
    renderItems();
  });

  // 새 항목 추가
  document.getElementById('btn-add-item').addEventListener('click', () => openItemPanel(null));

  // 패널 닫기
  document.getElementById('btn-panel-close').addEventListener('click', closeItemPanel);
  document.getElementById('btn-panel-cancel').addEventListener('click', closeItemPanel);
  document.getElementById('panel-overlay').addEventListener('click', closeItemPanel);

  // 패널 탭
  document.querySelectorAll('[data-panel-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchPanelTab(btn.dataset.panelTab));
  });

  // 패널 저장 / 숨기기
  document.getElementById('btn-item-save').addEventListener('click', saveItemPanel);
  document.getElementById('btn-item-deactivate').addEventListener('click', () => {
    const id = document.getElementById('item-edit-id').value;
    showModal('이 항목을 숨기겠습니까? (이력은 보존됩니다)', () => {
      Items.deactivate(id);
      closeItemPanel();
      renderItems();
      showToast('항목이 숨겨졌습니다.');
    });
  });

  // 마법사 step1
  document.getElementById('btn-step1-next').addEventListener('click', () => {
    const name = document.getElementById('spec-product-name').value.trim();
    if (!name) { showToast('제품명을 입력하세요.', 'error'); return; }
    wizardState.productName = name;
    goWizardStep(2);
  });
  document.getElementById('spec-product-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('btn-step1-next').click();
  });

  // 마법사 step2 탭
  document.getElementById('wizard-cat-tabs').addEventListener('click', (e) => {
    if (!e.target.classList.contains('tab')) return;
    document.querySelectorAll('#wizard-cat-tabs .tab').forEach(t => t.classList.remove('active'));
    e.target.classList.add('active');
    wizardState.cat = e.target.dataset.cat;
    renderWizardItems();
  });
  document.getElementById('btn-step2-prev').addEventListener('click', () => goWizardStep(1));
  document.getElementById('btn-step2-next').addEventListener('click', () => {
    if (!Object.keys(wizardState.selected).length) {
      showToast('항목을 1개 이상 선택하세요.', 'error'); return;
    }
    goWizardStep(3);
  });

  // 마법사 step3
  document.getElementById('btn-step3-prev').addEventListener('click', () => goWizardStep(2));
  document.getElementById('btn-step3-save').addEventListener('click', saveWizard);

  // 기술서 목록 정렬
  document.getElementById('spec-sort').addEventListener('change', renderSpecList);

  // 기술서 상세 버튼
  document.getElementById('btn-back-to-list').addEventListener('click', () => {
    showScreen('spec-list');
    renderSpecList();
  });
  document.getElementById('btn-export-xlsx').addEventListener('click', () => {
    const spec = Specs.getById(_currentSpecId);
    if (spec) Export.toXlsx(spec);
  });
  document.getElementById('btn-print-spec').addEventListener('click', () => window.print());
  document.getElementById('btn-delete-spec').addEventListener('click', () => {
    showModal('이 기술서를 삭제하겠습니까?', () => {
      Specs.delete(_currentSpecId);
      showToast('기술서가 삭제되었습니다.');
      showScreen('spec-list');
      renderSpecList();
    });
  });

  // 설정 - 백업
  document.getElementById('btn-backup').addEventListener('click', () => {
    Export.backupAll();
    showToast('백업 파일이 저장되었습니다.', 'success');
    renderSettings();
  });

  // 설정 - 복원
  document.getElementById('restore-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    showModal('현재 데이터를 모두 덮어씁니다. 계속하겠습니까?', async () => {
      try {
        await Export.restoreAll(file);
        showToast('복원 완료!', 'success');
        renderHome();
        renderSettings();
        showScreen('home');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
    e.target.value = '';
  });

  // 시드 모달
  document.getElementById('seed-load').addEventListener('click', () => {
    Items.bulkInsert(SeedData.map(d => ({
      category: d.cat, no: d.no,
      itemName: d.itemName, subItemName: d.subItemName, criteria: d.criteria,
    })));
    Store.updateMeta({ initializedAt: new Date().toISOString(), appVersion: '1.0' });
    document.getElementById('seed-modal').classList.add('hidden');
    showToast(SeedData.length + '개 항목이 등록되었습니다.', 'success');
    renderHome();
  });
  document.getElementById('seed-skip').addEventListener('click', () => {
    Store.updateMeta({ initializedAt: new Date().toISOString(), appVersion: '1.0' });
    document.getElementById('seed-modal').classList.add('hidden');
  });

  // ===== 초기화 =====
  checkFirstRun();
  showScreen('home');
  renderHome();
});
