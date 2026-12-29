import {
  IMAGE_PRESETS,
  getStockProducts,
  getStockLogs,
  getStockSummary,
  createStockProduct,
  updateStockProduct,
  adjustStockQuantity,
  deleteStockProduct,
  exportStockCsv,
  exportStockLogsCsv
} from './stock-store.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateTime(iso, lang) {
  if (!iso) return '—';
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  try {
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 19).replace('T', ' ');
  }
}

function compressImageFile(file, maxW = 720, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('IMG_ERROR'));
      img.onload = () => {
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function createStockController(deps) {
  const { t, getLang, formatPrice, openSnackbar, getCurrentUser, onCatalogChanged, openProductPopup, scrim } = deps;

  const ui = {
    search: '',
    statusFilter: 'all',
    logActionFilter: 'all',
    adjustProductId: null
  };

  const els = {
    stockModal: document.getElementById('stockProductModal'),
    stockModalTitle: document.getElementById('stockProductModalTitle'),
    stockErrorBox: document.getElementById('stockErrorBox'),
    stockForm: document.getElementById('stockProductForm'),
    spId: document.getElementById('spId'),
    spName: document.getElementById('spName'),
    spNameEs: document.getElementById('spNameEs'),
    spNameEn: document.getElementById('spNameEn'),
    spCategory: document.getElementById('spCategory'),
    spClass: document.getElementById('spClass'),
    spUnit: document.getElementById('spUnit'),
    spPrice: document.getElementById('spPrice'),
    spQty: document.getElementById('spQty'),
    spMin: document.getElementById('spMin'),
    spValuePreview: document.getElementById('spValuePreview'),
    spImagePreset: document.getElementById('spImagePreset'),
    spImageUrl: document.getElementById('spImageUrl'),
    spImageFile: document.getElementById('spImageFile'),
    spImagePreview: document.getElementById('spImagePreview'),
    spShortDesc: document.getElementById('spShortDesc'),
    spFullDesc: document.getElementById('spFullDesc'),
    spTags: document.getElementById('spTags'),
    spBadge: document.getElementById('spBadge'),
    spFeatured: document.getElementById('spFeatured'),
    spReason: document.getElementById('spReason'),

    adjustModal: document.getElementById('stockAdjustModal'),
    adjustForm: document.getElementById('stockAdjustForm'),
    adjustProductName: document.getElementById('adjustProductName'),
    adjustDelta: document.getElementById('adjustDelta'),
    adjustReason: document.getElementById('adjustReason')
  };

  function isAdmin() {
    const u = getCurrentUser();
    return Boolean(u && u.role === 'admin' && u.status !== 'blocked');
  }

  function showError(msg) {
    if (!msg) {
      els.stockErrorBox.textContent = '';
      els.stockErrorBox.classList.remove('visible');
      return;
    }
    els.stockErrorBox.textContent = msg;
    els.stockErrorBox.classList.add('visible');
  }

  function updateValuePreview() {
    const price = Math.max(0, Number(els.spPrice.value) || 0);
    const qty = Math.max(0, Math.floor(Number(els.spQty.value) || 0));
    els.spValuePreview.textContent = formatPrice(price * qty);
  }

  function populateImagePresets() {
    els.spImagePreset.innerHTML = IMAGE_PRESETS.map(
      (pr) => `<option value="${escapeHtml(pr.path)}">${escapeHtml(pr.label)}</option>`
    ).join('');
  }

  function checkClearScrim() {
    const anyOpen =
      els.stockModal.classList.contains('open') ||
      els.adjustModal.classList.contains('open') ||
      document.getElementById('authModal').classList.contains('open') ||
      document.getElementById('adminUserModal').classList.contains('open') ||
      document.getElementById('productModal').classList.contains('open') ||
      document.getElementById('cartDrawer').classList.contains('open') ||
      document.getElementById('confirmModal').classList.contains('open');
    if (!anyOpen) {
      scrim.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  function openStockModal(product = null) {
    if (!isAdmin()) return openSnackbar(t('stockErrAdminOnly'));
    showError('');
    populateImagePresets();
    els.stockForm.reset();

    if (product) {
      els.stockModalTitle.textContent = t('stockModalEdit');
      els.spId.value = product.id;
      els.spName.value = product.name.pt || '';
      els.spNameEs.value = product.name.es || '';
      els.spNameEn.value = product.name.en || '';
      els.spCategory.value = product.category || 'savory';
      els.spClass.value = product.classification || 'Clássico';
      els.spUnit.value = product.unit?.pt || '';
      els.spPrice.value = Number(product.price).toFixed(2);
      els.spQty.value = product.stockQty ?? 0;
      els.spMin.value = product.minStock ?? 5;
      els.spImageUrl.value = product.image || IMAGE_PRESETS[0].path;
      els.spImagePreview.src = product.image || IMAGE_PRESETS[0].path;
      if (IMAGE_PRESETS.some((x) => x.path === product.image)) {
        els.spImagePreset.value = product.image;
      }
      els.spShortDesc.value = product.shortDesc?.pt || '';
      els.spFullDesc.value = product.fullDesc?.pt || '';
      els.spTags.value = (product.tags?.pt || []).join(', ');
      els.spBadge.value = product.badge?.pt || '';
      els.spFeatured.checked = Boolean(product.featured);
      els.spReason.value = '';
    } else {
      els.stockModalTitle.textContent = t('stockModalCreate');
      els.spId.value = '';
      els.spCategory.value = 'savory';
      els.spClass.value = 'Clássico';
      els.spUnit.value = '1 unidade';
      els.spPrice.value = '0.00';
      els.spQty.value = '10';
      els.spMin.value = '5';
      els.spImagePreset.value = IMAGE_PRESETS[0].path;
      els.spImageUrl.value = IMAGE_PRESETS[0].path;
      els.spImagePreview.src = IMAGE_PRESETS[0].path;
      els.spFeatured.checked = false;
      els.spReason.value = '';
    }

    updateValuePreview();
    scrim.classList.add('open');
    els.stockModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeStockModal() {
    els.stockModal.classList.remove('open');
    checkClearScrim();
  }

  function openAdjustModal(product) {
    if (!isAdmin()) return openSnackbar(t('stockErrAdminOnly'));
    ui.adjustProductId = product.id;
    els.adjustForm.reset();
    els.adjustProductName.textContent = `${product.name[getLang()] || product.name.pt} (${t('stockCardQty')}: ${product.stockQty})`;
    els.adjustDelta.value = '5';
    scrim.classList.add('open');
    els.adjustModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeAdjustModal() {
    els.adjustModal.classList.remove('open');
    ui.adjustProductId = null;
    checkClearScrim();
  }

  function getCategoryName(catId) {
    const map = {
      savory: t('filterSavory'),
      desserts: t('filterDesserts'),
      cans: t('filterCans'),
      liters: t('filterLiters'),
      juices: t('filterJuices'),
      energy: t('filterEnergy')
    };
    return map[catId] || catId;
  }

  function actionMeta(action) {
    const map = {
      create: { label: t('stockLogActionCreate'), cls: 'create' },
      update: { label: t('stockLogActionUpdate'), cls: 'update' },
      adjust: { label: t('stockLogActionAdjust'), cls: 'adjust' },
      delete: { label: t('stockLogActionDelete'), cls: 'delete' },
      sale: { label: t('stockLogActionSale'), cls: 'sale' }
    };
    return map[action] || { label: action, cls: 'update' };
  }

  function renderStockTab(container) {
    if (!isAdmin()) {
      container.innerHTML = `<div class="panel-card">${t('stockErrAdminOnly')}</div>`;
      return;
    }

    const lang = getLang();
    const summary = getStockSummary();
    const products = getStockProducts();
    const q = ui.search.trim().toLowerCase();

    const filtered = products.filter((p) => {
      const qty = Math.max(0, Number(p.stockQty) || 0);
      const min = Math.max(0, Number(p.minStock) || 0);
      if (ui.statusFilter === 'out' && qty !== 0) return false;
      if (ui.statusFilter === 'low' && !(qty > 0 && qty <= min)) return false;
      if (ui.statusFilter === 'ok' && qty <= min) return false;
      if (q) {
        const hay = `${p.name.pt} ${p.name.es} ${p.name.en} ${p.classification || ''} ${getCategoryName(p.category)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const cardsHtml = filtered.length === 0
      ? `<div class="empty-state" style="grid-column:1/-1;">
          <span class="material-symbols-outlined">inventory_2</span>
          <h3 style="font-family:var(--font-display);margin-bottom:6px;">${t('stockEmptyTitle')}</h3>
          <p style="color:var(--md-on-surface-variant);">${t('stockEmptyDesc')}</p>
        </div>`
      : filtered.map((p) => {
          const qty = Math.max(0, Number(p.stockQty) || 0);
          const min = Math.max(0, Number(p.minStock) || 0);
          const unitPrice = Math.max(0, Number(p.price) || 0);
          const stockValue = qty * unitPrice;
          const statusCls = qty === 0 ? 'out' : (qty <= min ? 'low' : 'ok');
          const statusText = qty === 0 ? t('stockStatusOut') : (qty <= min ? t('stockStatusLow') : t('stockStatusOk'));
          const updatedByName = p.updatedBy?.name || '—';

          return `
            <article class="stock-card ${statusCls}">
              <div class="stock-card-media" data-stock-preview="${escapeHtml(p.id)}" role="button" tabindex="0" title="${escapeHtml(t('detailsHint'))}">
                <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name[lang] || p.name.pt)}" loading="lazy" />
                <span class="stock-status-badge ${statusCls}">${statusText}</span>
                <span class="stock-class-badge">${escapeHtml(p.classification || 'Padrão')}</span>
              </div>
              <div class="stock-card-body">
                <div class="stock-card-meta">
                  <span>${escapeHtml(getCategoryName(p.category))}</span>
                  <span>${escapeHtml(p.unit?.[lang] || p.unit?.pt || '')}</span>
                </div>
                <h3 class="stock-card-title">${escapeHtml(p.name[lang] || p.name.pt)}</h3>

                <div class="stock-metrics">
                  <div class="stock-metric">
                    <span>${t('stockCardUnitPrice')}</span>
                    <strong>${formatPrice(unitPrice)}</strong>
                  </div>
                  <div class="stock-metric">
                    <span>${t('stockCardQty')} <small>(${t('stockCardMin')} ${min})</small></span>
                    <strong class="${statusCls !== 'ok' ? 'warn' : ''}">${qty} un.</strong>
                  </div>
                  <div class="stock-metric total">
                    <span>${t('stockCardValue')}</span>
                    <strong>${formatPrice(stockValue)}</strong>
                  </div>
                </div>

                <div class="stock-updated-by">
                  <span class="material-symbols-outlined">history</span>
                  <span>${t('stockCardUpdatedBy')} <strong>${escapeHtml(updatedByName)}</strong> • ${formatDateTime(p.updatedAt, lang)}</span>
                </div>

                <div class="stock-card-actions">
                  <div class="stock-quick-step">
                    <button type="button" data-st-dec="${escapeHtml(p.id)}" aria-label="${t('stockSub1')}">${t('stockSub1')}</button>
                    <button type="button" data-st-inc="${escapeHtml(p.id)}" aria-label="${t('stockAdd1')}">${t('stockAdd1')}</button>
                  </div>
                  <button type="button" class="btn btn-tonal btn-sm" data-st-adj="${escapeHtml(p.id)}">${t('stockAdjustBtn')}</button>
                  <button type="button" class="row-action-btn" data-st-edit="${escapeHtml(p.id)}" title="${t('stockEditBtn')}">
                    <span class="material-symbols-outlined">edit</span>
                  </button>
                  <button type="button" class="row-action-btn danger" data-st-del="${escapeHtml(p.id)}" title="${t('stockDeleteBtn')}">
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
            </article>
          `;
        }).join('');

    const allLogs = getStockLogs();
    const filteredLogs = ui.logActionFilter === 'all'
      ? allLogs
      : allLogs.filter((l) => l.action === ui.logActionFilter);

    const logRowsHtml = filteredLogs.length === 0
      ? `<tr><td colspan="5" style="text-align:center;padding:28px 14px;color:var(--md-on-surface-variant);">${t('stockLogsEmpty')}</td></tr>`
      : filteredLogs.slice(0, 40).map((l) => {
          const meta = actionMeta(l.action);
          return `
            <tr>
              <td style="white-space:nowrap;font-size:0.8rem;color:var(--md-on-surface-variant);">${formatDateTime(l.at, lang)}</td>
              <td><span class="log-action-pill ${meta.cls}">${escapeHtml(meta.label)}</span></td>
              <td><strong>${escapeHtml(l.productName)}</strong></td>
              <td>
                <div style="font-size:0.82rem;line-height:1.4;">${escapeHtml(l.summary)}</div>
                ${l.reason ? `<small style="color:var(--md-on-surface-variant);"><em>${escapeHtml(l.reason)}</em></small>` : ''}
              </td>
              <td>
                <strong style="display:block;font-size:0.83rem;">${escapeHtml(l.user?.name || '—')}</strong>
                <small style="color:var(--md-on-surface-variant);">${escapeHtml(l.user?.email || '')} ${l.user?.role ? `• ${escapeHtml(l.user.role)}` : ''}</small>
              </td>
            </tr>
          `;
        }).join('');

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card coral">
          <span class="kpi-label">${t('stockKpiSkus')}</span>
          <span class="kpi-value">${summary.totalSkus}</span>
          <span class="kpi-sub">${t('adminTabStock')}</span>
        </div>
        <div class="kpi-card peach">
          <span class="kpi-label">${t('stockKpiUnits')}</span>
          <span class="kpi-value">${summary.totalUnits}</span>
          <span class="kpi-sub">SKUs</span>
        </div>
        <div class="kpi-card mint">
          <span class="kpi-label">${t('stockKpiValue')}</span>
          <span class="kpi-value">${formatPrice(summary.totalValue)}</span>
          <span class="kpi-sub">${t('stockCardUnitPrice')} × ${t('stockCardQty')}</span>
        </div>
        <div class="kpi-card cream">
          <span class="kpi-label">${t('stockKpiAlerts')}</span>
          <span class="kpi-value">${summary.lowStockCount + summary.outOfStockCount}</span>
          <span class="kpi-sub">${summary.lowStockCount} ${t('stockFilterLow').toLowerCase()} • ${summary.outOfStockCount} ${t('stockFilterOut').toLowerCase()}</span>
        </div>
      </div>

      <div class="users-toolbar">
        <div class="search-bar" style="max-width:340px;">
          <span class="material-symbols-outlined search-icon">search</span>
          <input type="search" id="stockSearchInput" class="search-input" value="${escapeHtml(ui.search)}" placeholder="${escapeHtml(t('stockSearchPh'))}" />
        </div>
        <div class="table-filters">
          <button type="button" class="m3-chip ${ui.statusFilter === 'all' ? 'active' : ''}" data-stf="all">${t('stockFilterAll')}</button>
          <button type="button" class="m3-chip ${ui.statusFilter === 'ok' ? 'active' : ''}" data-stf="ok">${t('stockFilterOk')}</button>
          <button type="button" class="m3-chip ${ui.statusFilter === 'low' ? 'active' : ''}" data-stf="low">${t('stockFilterLow')}</button>
          <button type="button" class="m3-chip ${ui.statusFilter === 'out' ? 'active' : ''}" data-stf="out">${t('stockFilterOut')}</button>
        </div>
      </div>

      <div class="stock-toolbar-actions">
        <button type="button" class="btn btn-primary btn-sm" id="stockCreateBtn">
          <span class="material-symbols-outlined" style="font-size:18px;">add_box</span>
          <span>${t('stockNewBtn')}</span>
        </button>
        <button type="button" class="btn btn-outlined btn-sm" id="stockExportBtn">
          <span class="material-symbols-outlined" style="font-size:18px;">download</span>
          <span>${t('stockExportCsv')}</span>
        </button>
        <button type="button" class="btn btn-outlined btn-sm" id="stockExportLogsBtn">
          <span class="material-symbols-outlined" style="font-size:18px;">history_edu</span>
          <span>${t('stockExportLogsCsv')}</span>
        </button>
      </div>

      <div class="stock-grid">${cardsHtml}</div>

      <div class="panel-card" style="margin-top:28px;">
        <div class="stock-logs-head">
          <div>
            <h3 class="card-title">${t('stockLogsTitle')}</h3>
            <p style="font-size:0.86rem;color:var(--md-on-surface-variant);margin-top:2px;">${t('stockLogsSub')}</p>
          </div>
          <div class="table-filters">
            <button type="button" class="m3-chip ${ui.logActionFilter === 'all' ? 'active' : ''}" data-slf="all">${t('stockLogsFilterAll')}</button>
            <button type="button" class="m3-chip ${ui.logActionFilter === 'create' ? 'active' : ''}" data-slf="create">${t('stockLogActionCreate')}</button>
            <button type="button" class="m3-chip ${ui.logActionFilter === 'update' ? 'active' : ''}" data-slf="update">${t('stockLogActionUpdate')}</button>
            <button type="button" class="m3-chip ${ui.logActionFilter === 'adjust' ? 'active' : ''}" data-slf="adjust">${t('stockLogActionAdjust')}</button>
            <button type="button" class="m3-chip ${ui.logActionFilter === 'delete' ? 'active' : ''}" data-slf="delete">${t('stockLogActionDelete')}</button>
            <button type="button" class="m3-chip ${ui.logActionFilter === 'sale' ? 'active' : ''}" data-slf="sale">${t('stockLogActionSale')}</button>
          </div>
        </div>

        <div class="table-scroll" style="margin-top:14px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>${t('stockLogColDateTime')}</th>
                <th>${t('stockLogColAction')}</th>
                <th>${t('stockLogColProduct')}</th>
                <th>${t('stockLogColDetails')}</th>
                <th>${t('stockLogColUser')}</th>
              </tr>
            </thead>
            <tbody>${logRowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    // Wire search & filters
    const sInput = document.getElementById('stockSearchInput');
    sInput.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = sInput.selectionStart;
      renderStockTab(container);
      const next = document.getElementById('stockSearchInput');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    container.querySelectorAll('[data-stf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.statusFilter = btn.dataset.stf;
        renderStockTab(container);
      });
    });

    container.querySelectorAll('[data-slf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.logActionFilter = btn.dataset.slf;
        renderStockTab(container);
      });
    });

    document.getElementById('stockCreateBtn').addEventListener('click', () => openStockModal(null));
    document.getElementById('stockExportBtn').addEventListener('click', () => {
      exportStockCsv();
      openSnackbar(t('stockExportedToast'));
    });
    document.getElementById('stockExportLogsBtn').addEventListener('click', () => {
      exportStockLogsCsv();
      openSnackbar(t('stockExportedToast'));
    });

    // Preview storefront popup when clicking stock card image
    container.querySelectorAll('[data-stock-preview]').forEach((el) => {
      const open = () => openProductPopup(el.dataset.stockPreview);
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });

    // Quick -1 / +1
    container.querySelectorAll('[data-st-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = adjustStockQuantity(btn.dataset.stDec, -1, 'Saída rápida (-1)', getCurrentUser());
        if (!res.ok) return openSnackbar(t(res.error));
        onCatalogChanged();
        renderStockTab(container);
        openSnackbar(t('stockAdjustedToast'));
      });
    });
    container.querySelectorAll('[data-st-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = adjustStockQuantity(btn.dataset.stInc, 1, 'Entrada rápida (+1)', getCurrentUser());
        if (!res.ok) return openSnackbar(t(res.error));
        onCatalogChanged();
        renderStockTab(container);
        openSnackbar(t('stockAdjustedToast'));
      });
    });

    // Quick adjust modal
    container.querySelectorAll('[data-st-adj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = getStockProducts().find((x) => x.id === btn.dataset.stAdj);
        if (p) openAdjustModal(p);
      });
    });

    // Edit modal
    container.querySelectorAll('[data-st-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = getStockProducts().find((x) => x.id === btn.dataset.stEdit);
        if (p) openStockModal(p);
      });
    });

    // Delete
    container.querySelectorAll('[data-st-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.confirm(t('stockConfirmDelete'))) return;
        const res = deleteStockProduct(btn.dataset.stDel, getCurrentUser());
        if (!res.ok) return openSnackbar(t(res.error));
        onCatalogChanged();
        renderStockTab(container);
        openSnackbar(t('stockDeletedToast'));
      });
    });
  }

  function bindStockModalEvents(onAfterMutate) {
    document.getElementById('closeStockModalBtn').addEventListener('click', closeStockModal);
    document.getElementById('closeAdjustModalBtn').addEventListener('click', closeAdjustModal);

    els.spPrice.addEventListener('input', updateValuePreview);
    els.spQty.addEventListener('input', updateValuePreview);

    els.spImagePreset.addEventListener('change', () => {
      els.spImageUrl.value = els.spImagePreset.value;
      els.spImagePreview.src = els.spImagePreset.value;
    });

    els.spImageUrl.addEventListener('input', () => {
      if (els.spImageUrl.value.trim()) {
        els.spImagePreview.src = els.spImageUrl.value.trim();
      }
    });

    els.spImageFile.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file);
        els.spImageUrl.value = dataUrl;
        els.spImagePreview.src = dataUrl;
      } catch {
        showError('Erro ao carregar imagem.');
      }
    });

    els.stockForm.addEventListener('submit', (e) => {
      e.preventDefault();
      showError('');
      const actor = getCurrentUser();
      if (!isAdmin()) return showError(t('stockErrAdminOnly'));

      const id = els.spId.value.trim();
      const payload = {
        namePt: els.spName.value.trim(),
        nameEs: els.spNameEs.value.trim(),
        nameEn: els.spNameEn.value.trim(),
        category: els.spCategory.value,
        classification: els.spClass.value.trim() || 'Padrão',
        unit: els.spUnit.value.trim() || '1 unidade',
        price: Number(els.spPrice.value),
        stockQty: Math.max(0, Math.floor(Number(els.spQty.value) || 0)),
        minStock: Math.max(0, Math.floor(Number(els.spMin.value) || 0)),
        image: els.spImageUrl.value.trim() || els.spImagePreset.value,
        shortDesc: els.spShortDesc.value.trim(),
        fullDesc: els.spFullDesc.value.trim(),
        tags: els.spTags.value,
        badgeText: els.spBadge.value.trim(),
        featured: els.spFeatured.checked,
        reason: els.spReason.value.trim()
      };

      const res = id
        ? updateStockProduct(id, payload, actor)
        : createStockProduct(payload, actor);

      if (!res.ok) return showError(t(res.error));
      closeStockModal();
      onCatalogChanged();
      onAfterMutate();
      openSnackbar(id ? t('stockUpdatedToast') : t('stockCreatedToast'));
    });

    els.adjustForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!ui.adjustProductId) return;
      const delta = Math.trunc(Number(els.adjustDelta.value) || 0);
      const res = adjustStockQuantity(
        ui.adjustProductId,
        delta,
        els.adjustReason.value.trim(),
        getCurrentUser()
      );
      if (!res.ok) return openSnackbar(t(res.error));
      closeAdjustModal();
      onCatalogChanged();
      onAfterMutate();
      openSnackbar(t('stockAdjustedToast'));
    });

    scrim.addEventListener('click', () => {
      closeStockModal();
      closeAdjustModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeStockModal();
        closeAdjustModal();
      }
    });
  }

  return {
    bindStockModalEvents,
    renderStockTab,
    openStockModal
  };
}
