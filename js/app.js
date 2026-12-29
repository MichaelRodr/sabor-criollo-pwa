import { TRANSLATIONS } from './i18n.js';
import { getStockProducts, getStockProductById, decrementStockForOrder } from './stock-store.js';
import { createAuthController } from './auth-ui.js';
import { recordOrder, getCurrentUser } from './auth-store.js';
import { escapeHtml, sanitizeImageUrl } from './sanitize.js';

let authCtrl = null;

const STORAGE_KEYS = {
  lang: 'sc_lang',
  cart: 'sc_cart',
  fulfill: 'sc_fulfillment',
  lastCartActivity: 'sc_cart_last_activity',
  reminderShownFor: 'sc_reminder_shown_for'
};

// 10 minutes in milliseconds for abandoned cart reminder
const REMINDER_DELAY_MS = 10 * 60 * 1000;
const DELIVERY_FEE = 8.0;

const CATEGORIES = [
  { id: 'all', icon: 'apps', labelKey: 'filterAll' },
  { id: 'savory', icon: 'bakery_dining', labelKey: 'filterSavory' },
  { id: 'desserts', icon: 'cake', labelKey: 'filterDesserts' },
  { id: 'cans', icon: 'local_drink', labelKey: 'filterCans' },
  { id: 'liters', icon: 'water_bottle', labelKey: 'filterLiters' },
  { id: 'juices', icon: 'nutrition', labelKey: 'filterJuices' },
  { id: 'energy', icon: 'bolt', labelKey: 'filterEnergy' }
];

const state = {
  lang: localStorage.getItem(STORAGE_KEYS.lang) || 'pt',
  view: 'home',
  category: 'all',
  search: '',
  cart: loadCart(),
  fulfillment: localStorage.getItem(STORAGE_KEYS.fulfill) || 'delivery',
  activeProduct: null,
  activeOptionId: null,
  modalQty: 1,
  lastCartActivity: Number(localStorage.getItem(STORAGE_KEYS.lastCartActivity)) || 0,
  reminderShownFor: Number(localStorage.getItem(STORAGE_KEYS.reminderShownFor)) || 0,
  deferredInstallPrompt: null
};

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cart);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(state.cart));
}

function t(key) {
  return (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang][key]) || TRANSLATIONS.pt[key] || key;
}

const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatPrice(value) {
  return BRL_FORMATTER.format(Number(value) || 0);
}

function getCategoryLabel(catId) {
  const found = CATEGORIES.find((c) => c.id === catId);
  return found ? t(found.labelKey) : catId;
}

function getProductById(id) {
  return getStockProductById(id);
}

/* ============================================================
   DOM Elements
   ============================================================ */
const els = {
  topAppBar: document.getElementById('topAppBar'),
  featuredGrid: document.getElementById('featuredGrid'),
  catalogGrid: document.getElementById('catalogGrid'),
  filterChipRow: document.getElementById('filterChipRow'),
  searchInput: document.getElementById('searchInput'),
  searchClearBtn: document.getElementById('searchClearBtn'),
  headerCartBadge: document.getElementById('headerCartBadge'),
  bottomCartBadge: document.getElementById('bottomCartBadge'),
  scrim: document.getElementById('scrim'),
  productModal: document.getElementById('productModal'),
  modalImage: document.getElementById('modalImage'),
  modalCategory: document.getElementById('modalCategory'),
  modalTitle: document.getElementById('modalTitle'),
  modalPrice: document.getElementById('modalPrice'),
  modalStockMeta: document.getElementById('modalStockMeta'),
  modalDesc: document.getElementById('modalDesc'),
  modalVariants: document.getElementById('modalVariants'),
  modalTags: document.getElementById('modalTags'),
  modalQtyVal: document.getElementById('modalQtyVal'),
  modalAddBtnLabel: document.getElementById('modalAddBtnLabel'),
  cartDrawer: document.getElementById('cartDrawer'),
  cartItemsContainer: document.getElementById('cartItemsContainer'),
  cartFooter: document.getElementById('cartFooter'),
  cartSubtotalVal: document.getElementById('cartSubtotalVal'),
  cartFeeVal: document.getElementById('cartFeeVal'),
  cartTotalVal: document.getElementById('cartTotalVal'),
  cartTimerStrip: document.getElementById('cartTimerStrip'),
  cartTimerValue: document.getElementById('cartTimerValue'),
  reminderBanner: document.getElementById('reminderBanner'),
  confirmModal: document.getElementById('confirmModal'),
  orderCodeVal: document.getElementById('orderCodeVal'),
  snackbar: document.getElementById('snackbar'),
  snackbarText: document.getElementById('snackbarText'),
  snackbarAction: document.getElementById('snackbarAction'),
  installBtn: document.getElementById('installBtn'),
  contactForm: document.getElementById('contactForm'),
  contactName: document.getElementById('contactName'),
  contactEmail: document.getElementById('contactEmail'),
  contactMessage: document.getElementById('contactMessage')
};

/* ============================================================
   I18N Application
   ============================================================ */
function applyLanguage(lang, showToast = false) {
  if (!TRANSLATIONS[lang]) return;
  state.lang = lang;
  localStorage.setItem(STORAGE_KEYS.lang, lang);

  const langMap = { pt: 'pt-BR', es: 'es-ES', en: 'en-US' };
  document.documentElement.lang = langMap[lang] || 'pt-BR';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    el.innerHTML = t(key);
  });

  // Update placeholders
  els.searchInput.placeholder = t('searchPlaceholder');
  els.contactName.placeholder = t('formNamePh');
  els.contactEmail.placeholder = t('formEmailPh');
  els.contactMessage.placeholder = t('formMessagePh');

  // Update language pill active state
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });

  renderFilterChips();
  renderFeatured();
  renderCatalog();
  renderCart();

  if (state.activeProduct) {
    renderProductModal();
  }

  if (authCtrl) {
    authCtrl.refreshLanguage();
  }

  if (showToast) {
    openSnackbar(t('langChangedToast'));
  }
}

/* ============================================================
   Navigation (SPA views)
   ============================================================ */
function navigateTo(view, options = {}) {
  const valid = ['home', 'catalog', 'about', 'contact', 'account', 'admin'];
  if (!valid.includes(view)) view = 'home';
  state.view = view;

  document.querySelectorAll('.page-view').forEach((section) => {
    section.classList.toggle('active', section.id === `view-${view}`);
  });

  document.querySelectorAll('[data-nav]').forEach((el) => {
    if (el.classList.contains('nav-pill') || el.classList.contains('bnav-item')) {
      el.classList.toggle('active', el.dataset.nav === view);
    }
  });

  if (options.category) {
    state.category = options.category;
    renderFilterChips();
    renderCatalog();
  }

  if (authCtrl) {
    authCtrl.onNavigate(view);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
  history.replaceState(null, '', `#${view}`);
}

/* ============================================================
   Product Cards Rendering
   ============================================================ */
function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  const pName = product.name?.[state.lang] || product.name?.pt || '';
  const pUnit = product.unit?.[state.lang] || product.unit?.pt || '';
  const pDesc = product.shortDesc?.[state.lang] || product.shortDesc?.pt || '';
  const pImg = sanitizeImageUrl(product.image);
  const pId = escapeHtml(product.id);
  card.setAttribute('aria-label', `${pName} — ${t('detailsHint')}`);

  const qty = Math.max(0, Number(product.stockQty ?? 10));
  const min = Math.max(0, Number(product.minStock ?? 5));
  const isOut = qty === 0;
  const isLow = qty > 0 && qty <= min;

  let badgeHtml = '';
  if (isOut) {
    badgeHtml = `<span class="card-badge out">${escapeHtml(t('stockStatusOut'))}</span>`;
  } else if (isLow) {
    badgeHtml = `<span class="card-badge low">${escapeHtml(t('popupLowStock'))} (${qty})</span>`;
  } else if (product.badge) {
    const bKey = ['popular', 'fresh', 'low', 'out'].includes(product.badge.key) ? product.badge.key : '';
    badgeHtml = `<span class="card-badge ${bKey}">${escapeHtml(product.badge[state.lang] || product.badge.pt)}</span>`;
  }

  const classLabel = product.classification ? ` • ${escapeHtml(product.classification)}` : '';

  card.innerHTML = `
    <div class="card-media">
      <img src="${escapeHtml(pImg)}" alt="${escapeHtml(pName)}" loading="lazy" />
      ${badgeHtml}
    </div>
    <div class="card-body">
      <div class="card-meta-row">
        <span>${escapeHtml(getCategoryLabel(product.category))}${classLabel}</span>
        <span>${escapeHtml(pUnit)}</span>
      </div>
      <h3 class="card-title">${escapeHtml(pName)}</h3>
      <p class="card-desc">${escapeHtml(pDesc)}</p>
      <div class="card-footer">
        <div class="price-block">
          <span class="price-label">${escapeHtml(t('fromLabel'))}</span>
          <span class="price-value">${escapeHtml(formatPrice(product.price))}</span>
        </div>
        <button type="button" class="quick-add-btn" data-quick-add="${pId}" ${isOut ? 'disabled' : ''}>
          <span class="material-symbols-outlined">${isOut ? 'block' : 'add'}</span>
          <span>${escapeHtml(isOut ? t('stockStatusOut') : t('quickAdd'))}</span>
        </button>
      </div>
    </div>
  `;

  card.addEventListener('click', (e) => {
    const quickBtn = e.target.closest('[data-quick-add]');
    if (quickBtn) {
      e.stopPropagation();
      if (isOut) return;
      const firstOption = product.options[0];
      addToCart(product.id, firstOption.id, 1);
      return;
    }
    openProductModal(product.id);
  });

  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openProductModal(product.id);
    }
  });

  return card;
}

function renderFeatured() {
  els.featuredGrid.innerHTML = '';
  getStockProducts().filter((p) => p.featured)
    .slice(0, 6)
    .forEach((product) => els.featuredGrid.appendChild(createProductCard(product)));
}

function renderFilterChips() {
  els.filterChipRow.innerHTML = '';
  CATEGORIES.forEach((cat) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `m3-chip ${state.category === cat.id ? 'active' : ''}`;
    chip.setAttribute('role', 'tab');
    chip.setAttribute('aria-selected', state.category === cat.id ? 'true' : 'false');
    chip.innerHTML = `
      <span class="material-symbols-outlined">${cat.icon}</span>
      <span>${t(cat.labelKey)}</span>
    `;
    chip.addEventListener('click', () => {
      state.category = cat.id;
      renderFilterChips();
      renderCatalog();
    });
    els.filterChipRow.appendChild(chip);
  });
}

function renderCatalog() {
  const q = state.search.trim().toLowerCase();
  const filtered = getStockProducts().filter((p) => {
    const matchesCat = state.category === 'all' || p.category === state.category;
    if (!matchesCat) return false;
    if (!q) return true;
    const haystack = [
      p.name.pt, p.name.es, p.name.en,
      p.classification || '',
      p.shortDesc?.pt || '', p.shortDesc?.es || '', p.shortDesc?.en || '',
      ...(p.tags?.pt || []), ...(p.tags?.es || []), ...(p.tags?.en || [])
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  });

  els.catalogGrid.innerHTML = '';
  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = `
      <span class="material-symbols-outlined">search_off</span>
      <h3 style="font-family:var(--font-display);margin-bottom:6px;">${t('emptySearchTitle')}</h3>
      <p style="color:var(--md-on-surface-variant);margin-bottom:16px;">${t('emptySearchDesc')}</p>
      <button type="button" class="btn btn-tonal" id="emptyClearFiltersBtn">${t('clearFilters')}</button>
    `;
    els.catalogGrid.appendChild(empty);
    document.getElementById('emptyClearFiltersBtn').addEventListener('click', () => {
      state.category = 'all';
      state.search = '';
      els.searchInput.value = '';
      els.searchClearBtn.classList.remove('visible');
      renderFilterChips();
      renderCatalog();
    });
    return;
  }

  filtered.forEach((product) => els.catalogGrid.appendChild(createProductCard(product)));
}

/* ============================================================
   Product Detail Modal
   ============================================================ */
function openProductModal(productId) {
  const product = getProductById(productId);
  if (!product) return;
  state.activeProduct = product;
  state.activeOptionId = product.options[0].id;
  state.modalQty = 1;

  renderProductModal();
  closeCartDrawer(false);
  els.scrim.classList.add('open');
  els.productModal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function renderProductModal() {
  const p = state.activeProduct;
  if (!p) return;

  const opt = p.options.find((o) => o.id === state.activeOptionId) || p.options[0];
  const unitPrice = p.price + opt.delta;
  const qtyAvailable = Math.max(0, Number(p.stockQty ?? 10));
  const minStock = Math.max(0, Number(p.minStock ?? 5));
  const isOut = qtyAvailable === 0;
  const isLow = qtyAvailable > 0 && qtyAvailable <= minStock;

  if (qtyAvailable > 0 && state.modalQty > qtyAvailable) {
    state.modalQty = qtyAvailable;
  }
  const total = unitPrice * state.modalQty;

  els.modalImage.src = sanitizeImageUrl(p.image);
  els.modalImage.alt = p.name?.[state.lang] || p.name?.pt || '';
  els.modalCategory.textContent = `${getCategoryLabel(p.category)} • ${opt.label[state.lang] || opt.label.pt}`;
  els.modalTitle.textContent = p.name?.[state.lang] || p.name?.pt || '';
  els.modalPrice.textContent = formatPrice(unitPrice);

  const stockCls = isOut ? 'blocked' : (isLow ? 'email' : 'active');
  const stockTxt = isOut
    ? t('popupOutOfStock')
    : `${t('popupStockLabel')} ${qtyAvailable} un.${isLow ? ` (${t('popupLowStock')})` : ''}`;
  const classTxt = p.classification
    ? `<span class="detail-tag">${escapeHtml(t('popupClassLabel'))}: <strong>${escapeHtml(p.classification)}</strong></span>`
    : '';
  els.modalStockMeta.innerHTML = `${classTxt}<span class="status-pill ${stockCls}">${escapeHtml(stockTxt)}</span>`;

  els.modalDesc.textContent = p.fullDesc?.[state.lang] || p.fullDesc?.pt || '';
  els.modalQtyVal.textContent = String(isOut ? 0 : state.modalQty);

  const modalAddBtn = document.getElementById('modalAddBtn');
  modalAddBtn.disabled = isOut;
  els.modalAddBtnLabel.textContent = isOut
    ? t('stockStatusOut')
    : `${t('modalAddToCart')} • ${formatPrice(total)}`;

  els.modalVariants.innerHTML = '';
  p.options.forEach((option) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `variant-chip ${option.id === state.activeOptionId ? 'active' : ''}`;
    const optPrice = p.price + option.delta;
    btn.textContent = `${option.label[state.lang] || option.label.pt} (${formatPrice(optPrice)})`;
    btn.addEventListener('click', () => {
      state.activeOptionId = option.id;
      renderProductModal();
    });
    els.modalVariants.appendChild(btn);
  });

  const tags = p.tags?.[state.lang] || p.tags?.pt || [];
  els.modalTags.innerHTML = '';
  els.modalTags.parentElement.style.display = tags.length > 0 ? 'block' : 'none';
  tags.forEach((tag) => {
    const span = document.createElement('span');
    span.className = 'detail-tag';
    span.textContent = tag;
    els.modalTags.appendChild(span);
  });
}

function closeProductModal(restoreScroll = true) {
  els.productModal.classList.remove('open');
  state.activeProduct = null;
  if (!els.cartDrawer.classList.contains('open') && !els.confirmModal.classList.contains('open')) {
    els.scrim.classList.remove('open');
    if (restoreScroll) document.body.style.overflow = '';
  }
}

/* ============================================================
   Shopping Cart & 10-Minute Reminder Logic
   ============================================================ */
function touchCartActivity() {
  if (state.cart.length === 0) {
    state.lastCartActivity = 0;
    state.reminderShownFor = 0;
    localStorage.removeItem(STORAGE_KEYS.lastCartActivity);
    localStorage.removeItem(STORAGE_KEYS.reminderShownFor);
    hideReminderBanner();
    return;
  }
  state.lastCartActivity = Date.now();
  localStorage.setItem(STORAGE_KEYS.lastCartActivity, String(state.lastCartActivity));
  hideReminderBanner();
}

function getProductCartQty(productId) {
  return state.cart
    .filter((i) => i.productId === productId)
    .reduce((sum, i) => sum + (Number(i.qty) || 0), 0);
}

function addToCart(productId, optionId, qty = 1) {
  const product = getProductById(productId);
  if (!product) return;

  const maxAvail = Math.max(0, Number(product.stockQty ?? 10));
  const currentInCart = getProductCartQty(productId);
  const remaining = maxAvail - currentInCart;

  if (maxAvail === 0) {
    openSnackbar(t('popupOutOfStock'));
    return;
  }
  if (remaining <= 0) {
    openSnackbar(`${t('cartStockLimitToast')} (${maxAvail} un.)`);
    return;
  }

  const addQty = Math.min(Math.max(1, Number(qty) || 1), remaining);
  const existing = state.cart.find((i) => i.productId === productId && i.optionId === optionId);
  if (existing) {
    existing.qty += addQty;
  } else {
    state.cart.push({ productId, optionId, qty: addQty });
  }

  saveCart();
  touchCartActivity();
  renderCart();
  bumpCartBadges();

  if (addQty < qty) {
    openSnackbar(`${t('cartStockLimitToast')} (${maxAvail} un.)`, t('viewCartAction'), () => openCartDrawer());
    return;
  }

  openSnackbar(
    `${product.name[state.lang]} ${t('addedToast')}`,
    t('viewCartAction'),
    () => openCartDrawer()
  );
}

function updateCartItemQty(index, delta) {
  const item = state.cart[index];
  if (!item) return;

  if (delta > 0) {
    const product = getProductById(item.productId);
    const maxAvail = product ? Math.max(0, Number(product.stockQty ?? 10)) : Infinity;
    const currentInCart = getProductCartQty(item.productId);
    if (currentInCart + delta > maxAvail) {
      openSnackbar(`${t('cartStockLimitToast')} (${maxAvail} un.)`);
      return;
    }
  }

  item.qty += delta;
  if (item.qty <= 0) {
    state.cart.splice(index, 1);
    openSnackbar(t('cartRemoved'));
  }
  saveCart();
  touchCartActivity();
  renderCart();
}

function clearCart() {
  state.cart = [];
  saveCart();
  touchCartActivity();
  renderCart();
}

function computeTotals() {
  let count = 0;
  let subtotal = 0;
  state.cart.forEach((item) => {
    const product = getProductById(item.productId);
    if (!product) return;
    const option = product.options.find((o) => o.id === item.optionId) || product.options[0];
    subtotal += (product.price + option.delta) * item.qty;
    count += item.qty;
  });
  const fee = state.cart.length > 0 && state.fulfillment === 'delivery' ? DELIVERY_FEE : 0;
  return { count, subtotal, fee, total: subtotal + fee };
}

function bumpCartBadges() {
  els.headerCartBadge.classList.remove('bump');
  void els.headerCartBadge.offsetWidth;
  els.headerCartBadge.classList.add('bump');
  setTimeout(() => els.headerCartBadge.classList.remove('bump'), 250);
}

function renderCart() {
  const { count, subtotal, fee, total } = computeTotals();

  els.headerCartBadge.textContent = String(count);
  els.bottomCartBadge.textContent = String(count);
  els.bottomCartBadge.classList.toggle('visible', count > 0);

  // Fulfillment toggle UI
  document.querySelectorAll('.fulfill-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.fulfill === state.fulfillment);
  });

  if (state.cart.length === 0) {
    els.cartTimerStrip.classList.add('hidden');
    els.cartFooter.style.display = 'none';
    els.cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        <span class="material-symbols-outlined">shopping_basket</span>
        <h3 style="font-family:var(--font-display);margin-bottom:6px;color:var(--md-on-surface);">${t('cartEmptyTitle')}</h3>
        <p style="font-size:0.9rem;margin-bottom:18px;">${t('cartEmptyDesc')}</p>
        <button type="button" class="btn btn-tonal" id="cartEmptyBrowseBtn">${t('cartBrowseBtn')}</button>
      </div>
    `;
    document.getElementById('cartEmptyBrowseBtn').addEventListener('click', () => {
      closeCartDrawer();
      navigateTo('catalog');
    });
    return;
  }

  els.cartTimerStrip.classList.remove('hidden');
  els.cartFooter.style.display = 'flex';
  els.cartItemsContainer.innerHTML = '';

  state.cart.forEach((item, idx) => {
    const product = getProductById(item.productId);
    if (!product) return;
    const option = product.options.find((o) => o.id === item.optionId) || product.options[0];
    const linePrice = (product.price + option.delta) * item.qty;

    const row = document.createElement('div');
    row.className = 'cart-item';
    const pName = product.name?.[state.lang] || product.name?.pt || '';
    const optLabel = option.label?.[state.lang] || option.label?.pt || '';
    row.innerHTML = `
      <img src="${escapeHtml(sanitizeImageUrl(product.image))}" alt="${escapeHtml(pName)}" />
      <div class="cart-item-info">
        <div class="cart-item-title">${escapeHtml(pName)}</div>
        <div class="cart-item-variant">${escapeHtml(optLabel)}</div>
        <div class="cart-item-bottom">
          <div class="mini-stepper">
            <button type="button" data-dec="${idx}" aria-label="Diminuir">−</button>
            <span>${Number(item.qty) || 0}</span>
            <button type="button" data-inc="${idx}" aria-label="Aumentar">+</button>
          </div>
          <span class="cart-item-price">${escapeHtml(formatPrice(linePrice))}</span>
        </div>
      </div>
    `;
    row.querySelector(`[data-dec="${idx}"]`).addEventListener('click', () => updateCartItemQty(idx, -1));
    row.querySelector(`[data-inc="${idx}"]`).addEventListener('click', () => updateCartItemQty(idx, 1));
    els.cartItemsContainer.appendChild(row);
  });

  els.cartSubtotalVal.textContent = formatPrice(subtotal);
  els.cartFeeVal.textContent = fee === 0 ? t('cartFree') : formatPrice(fee);
  els.cartTotalVal.textContent = formatPrice(total);
}

function openCartDrawer() {
  closeProductModal(false);
  els.scrim.classList.add('open');
  els.cartDrawer.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCartDrawer(restoreScroll = true) {
  els.cartDrawer.classList.remove('open');
  if (!els.productModal.classList.contains('open') && !els.confirmModal.classList.contains('open')) {
    els.scrim.classList.remove('open');
    if (restoreScroll) document.body.style.overflow = '';
  }
}

/* ============================================================
   Abandoned Cart 10-Minute Reminder Loop
   ============================================================ */
function showReminderBanner() {
  els.reminderBanner.classList.add('open');
}

function hideReminderBanner() {
  els.reminderBanner.classList.remove('open');
}

function tickCartTimer() {
  if (state.cart.length === 0 || !state.lastCartActivity) {
    els.cartTimerValue.textContent = '10:00';
    return;
  }

  const elapsed = Date.now() - state.lastCartActivity;
  const remaining = Math.max(0, REMINDER_DELAY_MS - elapsed);

  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  els.cartTimerValue.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  if (remaining === 0 && state.reminderShownFor !== state.lastCartActivity) {
    state.reminderShownFor = state.lastCartActivity;
    localStorage.setItem(STORAGE_KEYS.reminderShownFor, String(state.reminderShownFor));
    showReminderBanner();
  }
}

/* ============================================================
   Checkout Confirmation Modal (MVP Demo)
   ============================================================ */
function completeDemoOrder() {
  if (state.cart.length === 0) return;
  const code = `#SC-${Math.floor(1000 + Math.random() * 8999)}`;
  const { count, subtotal, fee, total } = computeTotals();
  const itemsSummary = state.cart
    .map((item) => {
      const p = getProductById(item.productId);
      if (!p) return '';
      const opt = p.options.find((o) => o.id === item.optionId) || p.options[0];
      return `${item.qty}× ${p.name[state.lang]} (${opt.label[state.lang]})`;
    })
    .filter(Boolean)
    .join(', ');

  const curUser = getCurrentUser();
  recordOrder({
    code,
    userId: curUser ? curUser.id : null,
    customerName: curUser ? curUser.name : 'Visitante MVP',
    customerEmail: curUser ? curUser.email : 'visitante@mvp.local',
    itemsSummary,
    itemCount: count,
    fulfillment: state.fulfillment,
    subtotal,
    fee,
    total,
    status: 'received'
  });

  decrementStockForOrder(state.cart, code, curUser);
  renderFeatured();
  renderCatalog();

  els.orderCodeVal.textContent = code;
  closeCartDrawer(false);
  clearCart();
  els.scrim.classList.add('open');
  els.confirmModal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeConfirmModal() {
  els.confirmModal.classList.remove('open');
  els.scrim.classList.remove('open');
  document.body.style.overflow = '';
}

/* ============================================================
   Snackbar Feedback
   ============================================================ */
let snackbarTimer = null;
let snackbarCallback = null;

function openSnackbar(text, actionLabel = '', onAction = null) {
  els.snackbarText.textContent = text;
  if (actionLabel && onAction) {
    els.snackbarAction.textContent = actionLabel;
    els.snackbarAction.style.display = 'inline-block';
    snackbarCallback = onAction;
  } else {
    els.snackbarAction.style.display = 'none';
    snackbarCallback = null;
  }
  els.snackbar.classList.add('open');
  clearTimeout(snackbarTimer);
  snackbarTimer = setTimeout(() => {
    els.snackbar.classList.remove('open');
  }, 3600);
}

/* ============================================================
   Wire Events & PWA Install Prompt
   ============================================================ */
function bindEvents() {
  // Navigation
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(el.dataset.nav);
    });
  });

  // Home category jump tiles
  document.querySelectorAll('[data-jump-category]').forEach((tile) => {
    tile.addEventListener('click', () => {
      navigateTo('catalog', { category: tile.dataset.jumpCategory });
    });
  });

  // Hero quick product button opens Classic Tequeños detail modal
  document.getElementById('heroQuickProductBtn').addEventListener('click', () => {
    openProductModal('tequenos-clasicos');
  });

  // Language switch
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyLanguage(btn.dataset.lang, true));
  });

  // Search
  els.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    els.searchClearBtn.classList.toggle('visible', state.search.length > 0);
    renderCatalog();
  });

  els.searchClearBtn.addEventListener('click', () => {
    state.search = '';
    els.searchInput.value = '';
    els.searchClearBtn.classList.remove('visible');
    renderCatalog();
    els.searchInput.focus();
  });

  // Modal controls
  document.getElementById('closeModalBtn').addEventListener('click', () => closeProductModal());
  document.getElementById('modalQtyMinus').addEventListener('click', () => {
    state.modalQty = Math.max(1, state.modalQty - 1);
    renderProductModal();
  });
  document.getElementById('modalQtyPlus').addEventListener('click', () => {
    const maxAvail = state.activeProduct ? Math.max(0, Number(state.activeProduct.stockQty ?? 20)) : 20;
    const cap = Math.min(20, maxAvail || 1);
    state.modalQty = Math.min(cap, state.modalQty + 1);
    renderProductModal();
  });
  document.getElementById('modalAddBtn').addEventListener('click', () => {
    if (!state.activeProduct) return;
    if (Number(state.activeProduct.stockQty ?? 10) <= 0) return;
    addToCart(state.activeProduct.id, state.activeOptionId, state.modalQty);
    closeProductModal();
  });

  // Cart drawer controls
  document.getElementById('openCartBtn').addEventListener('click', openCartDrawer);
  document.getElementById('bnavCartBtn').addEventListener('click', openCartDrawer);
  document.getElementById('closeCartBtn').addEventListener('click', () => closeCartDrawer());
  document.getElementById('clearCartBtn').addEventListener('click', clearCart);
  document.getElementById('checkoutBtn').addEventListener('click', completeDemoOrder);

  // Test button inside cart drawer so MVP reviewers can preview the 10-min reminder immediately
  document.getElementById('testReminderBtn').addEventListener('click', () => {
    closeCartDrawer();
    showReminderBanner();
  });

  // Fulfillment toggle
  document.querySelectorAll('.fulfill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fulfillment = btn.dataset.fulfill;
      localStorage.setItem(STORAGE_KEYS.fulfill, state.fulfillment);
      renderCart();
    });
  });

  // Reminder banner actions
  document.getElementById('reminderDismissBtn').addEventListener('click', () => {
    touchCartActivity(); // snooze another 10 min
  });
  document.getElementById('reminderCheckoutBtn').addEventListener('click', () => {
    hideReminderBanner();
    openCartDrawer();
  });

  // Order confirmation modal
  document.getElementById('confirmCloseBtn').addEventListener('click', () => {
    closeConfirmModal();
    navigateTo('catalog');
  });

  // Scrim closes any open dialog/drawer
  els.scrim.addEventListener('click', () => {
    closeProductModal();
    closeCartDrawer();
    closeConfirmModal();
  });

  // ESC closes open overlays
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProductModal();
      closeCartDrawer();
      closeConfirmModal();
    }
  });

  // Snackbar action button
  els.snackbarAction.addEventListener('click', () => {
    els.snackbar.classList.remove('open');
    if (snackbarCallback) snackbarCallback();
  });

  // Contact form
  els.contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!els.contactName.value.trim() || !els.contactEmail.value.trim() || !els.contactMessage.value.trim()) {
      openSnackbar(t('formError'));
      return;
    }
    els.contactForm.reset();
    openSnackbar(t('formSuccess'));
  });

  // Sticky top app bar shadow
  window.addEventListener('scroll', () => {
    els.topAppBar.classList.toggle('scrolled', window.scrollY > 12);
  }, { passive: true });

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    els.installBtn.classList.add('visible');
  });

  els.installBtn.addEventListener('click', async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    const { outcome } = await state.deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      openSnackbar(t('installSuccessToast'));
    }
    state.deferredInstallPrompt = null;
    els.installBtn.classList.remove('visible');
  });

  // Register Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

/* ============================================================
   Initialize
   ============================================================ */
async function init() {
  authCtrl = createAuthController({
    t,
    getLang: () => state.lang,
    formatPrice,
    openSnackbar,
    navigateTo,
    scrim: els.scrim,
    onCatalogChanged: () => {
      renderFeatured();
      renderCatalog();
    },
    openProductPopup: (id) => openProductModal(id)
  });
  await authCtrl.init();

  // Restore hash route if present
  const hashView = window.location.hash.replace('#', '');
  if (['home', 'catalog', 'about', 'contact', 'account', 'admin'].includes(hashView)) {
    state.view = hashView;
  }

  // Ensure cart timer state is coherent if cart persisted
  if (state.cart.length > 0 && !state.lastCartActivity) {
    touchCartActivity();
  }

  applyLanguage(state.lang, false);
  navigateTo(state.view);
  bindEvents();

  tickCartTimer();
  setInterval(tickCartTimer, 1000);
}

init();
