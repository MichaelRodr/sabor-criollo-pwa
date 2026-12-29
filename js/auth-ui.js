import {
  ensureAuthSeeded,
  getUsers,
  getOrders,
  getAuditLog,
  getCurrentUser,
  loginWithEmail,
  registerWithEmail,
  loginOrCreateGoogleUser,
  logoutUser,
  updateProfile,
  adminSaveUser,
  adminToggleRole,
  adminToggleStatus,
  adminDeleteUser,
  updateOrderStatus,
  exportUsersCsv
} from './auth-store.js';

import {
  getSavedFirebaseConfig,
  saveFirebaseConfig,
  clearFirebaseConfig,
  isFirebaseConfigured,
  signInWithLiveGoogle,
  signOutLiveFirebase
} from './firebase-config.js';

import { createStockController } from './stock-ui.js';
import { ensureStockSeeded, getStockSummary } from './stock-store.js';
import { escapeHtml, sanitizeImageUrl } from './sanitize.js';

function initialsOf(name) {
  const parts = String(name || 'SC').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function relativeTime(iso, lang) {
  if (!iso) return '—';
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return lang === 'en' ? 'now' : lang === 'es' ? 'ahora' : 'agora';
  if (diffMin < 60) return `${diffMin}m`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.round(hrs / 24);
  return `${days}d`;
}

export function createAuthController(deps) {
  const { t, getLang, formatPrice, openSnackbar, navigateTo, scrim, onCatalogChanged, openProductPopup } = deps;

  const stockCtrl = createStockController({
    t,
    getLang,
    formatPrice,
    openSnackbar,
    getCurrentUser,
    onCatalogChanged: () => { if (onCatalogChanged) onCatalogChanged(); },
    openProductPopup: (id) => { if (openProductPopup) openProductPopup(id); },
    scrim
  });

  const uiState = {
    authTab: 'login',
    adminTab: 'overview',
    userSearch: '',
    roleFilter: 'all',
    statusFilter: 'all'
  };

  const els = {
    navAdminBtn: document.getElementById('navAdminBtn'),
    accountWrap: document.getElementById('accountWrap'),
    accountTriggerBtn: document.getElementById('accountTriggerBtn'),
    accountGuestIcon: document.getElementById('accountGuestIcon'),
    accountHeaderAvatar: document.getElementById('accountHeaderAvatar'),
    accountBtnLabel: document.getElementById('accountBtnLabel'),
    accountMenu: document.getElementById('accountMenu'),
    menuUserName: document.getElementById('menuUserName'),
    menuUserEmail: document.getElementById('menuUserEmail'),
    menuUserRole: document.getElementById('menuUserRole'),
    menuGoAccountBtn: document.getElementById('menuGoAccountBtn'),
    menuGoAdminBtn: document.getElementById('menuGoAdminBtn'),
    menuLogoutBtn: document.getElementById('menuLogoutBtn'),

    accountContent: document.getElementById('accountContent'),
    accountOpenAdminBtn: document.getElementById('accountOpenAdminBtn'),
    accountLogoutBtn: document.getElementById('accountLogoutBtn'),

    adminDeniedState: document.getElementById('adminDeniedState'),
    adminDashboardShell: document.getElementById('adminDashboardShell'),
    adminTabContent: document.getElementById('adminTabContent'),
    adminDeniedSignInBtn: document.getElementById('adminDeniedSignInBtn'),
    adminExportBtn: document.getElementById('adminExportBtn'),
    adminNewUserBtn: document.getElementById('adminNewUserBtn'),

    authModal: document.getElementById('authModal'),
    authMainPane: document.getElementById('authMainPane'),
    authGooglePickerPane: document.getElementById('authGooglePickerPane'),
    authModalTitle: document.getElementById('authModalTitle'),
    authModalSub: document.getElementById('authModalSub'),
    authForm: document.getElementById('authForm'),
    authNameInput: document.getElementById('authNameInput'),
    authEmailInput: document.getElementById('authEmailInput'),
    authPhoneInput: document.getElementById('authPhoneInput'),
    authPasswordInput: document.getElementById('authPasswordInput'),
    authSubmitBtn: document.getElementById('authSubmitBtn'),
    authErrorBox: document.getElementById('authErrorBox'),
    authDemoStrip: document.getElementById('authDemoStrip'),
    togglePwBtn: document.getElementById('togglePwBtn'),
    googleSignInBtn: document.getElementById('googleSignInBtn'),
    googlePickerBackBtn: document.getElementById('googlePickerBackBtn'),
    customGoogleForm: document.getElementById('customGoogleForm'),
    customGoogleName: document.getElementById('customGoogleName'),
    customGoogleEmail: document.getElementById('customGoogleEmail'),

    adminUserModal: document.getElementById('adminUserModal'),
    adminUserModalTitle: document.getElementById('adminUserModalTitle'),
    adminUserErrorBox: document.getElementById('adminUserErrorBox'),
    adminUserForm: document.getElementById('adminUserForm'),
    auId: document.getElementById('auId'),
    auName: document.getElementById('auName'),
    auEmail: document.getElementById('auEmail'),
    auPhone: document.getElementById('auPhone'),
    auProvider: document.getElementById('auProvider'),
    auRole: document.getElementById('auRole'),
    auStatus: document.getElementById('auStatus'),
    auPassword: document.getElementById('auPassword'),
    auNotes: document.getElementById('auNotes')
  };

  function showAuthError(msg) {
    if (!msg) {
      els.authErrorBox.classList.remove('visible');
      els.authErrorBox.textContent = '';
      return;
    }
    els.authErrorBox.textContent = msg;
    els.authErrorBox.classList.add('visible');
  }

  function showAdminUserError(msg) {
    if (!msg) {
      els.adminUserErrorBox.classList.remove('visible');
      els.adminUserErrorBox.textContent = '';
      return;
    }
    els.adminUserErrorBox.textContent = msg;
    els.adminUserErrorBox.classList.add('visible');
  }

  function setAuthTab(tab) {
    uiState.authTab = tab;
    const isReg = tab === 'register';
    document.querySelectorAll('[data-auth-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.authTab === tab);
    });
    document.querySelectorAll('.auth-register-only').forEach((el) => {
      el.style.display = isReg ? 'flex' : 'none';
    });
    els.authModalTitle.textContent = isReg ? t('authModalTitleRegister') : t('authModalTitleLogin');
    els.authModalSub.textContent = isReg ? t('authModalSubRegister') : t('authModalSubLogin');
    els.authSubmitBtn.textContent = isReg ? t('authSubmitRegister') : t('authSubmitLogin');
    els.authNameInput.placeholder = t('authNamePh');
    els.authEmailInput.placeholder = t('authEmailPh');
    els.authPhoneInput.placeholder = t('authPhonePh');
    els.authPasswordInput.placeholder = t('authPasswordPh');
    showAuthError('');
  }

  function openAuthModal(tab = 'login') {
    closeAccountMenu();
    setAuthTab(tab);
    els.authMainPane.style.display = 'block';
    els.authGooglePickerPane.style.display = 'none';
    els.authDemoStrip.style.display = isFirebaseConfigured() ? 'none' : 'block';
    els.authForm.reset();
    scrim.classList.add('open');
    els.authModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeAuthModal() {
    els.authModal.classList.remove('open');
    checkClearScrim();
  }

  function openAdminUserModal(user = null) {
    showAdminUserError('');
    els.adminUserForm.reset();
    if (user) {
      els.adminUserModalTitle.textContent = t('adminUserModalEdit');
      els.auId.value = user.id;
      els.auName.value = user.name;
      els.auEmail.value = user.email;
      els.auPhone.value = user.phone || '';
      els.auProvider.value = user.provider || 'email';
      els.auRole.value = user.role || 'client';
      els.auStatus.value = user.status || 'active';
      els.auNotes.value = user.notes || '';
    } else {
      els.adminUserModalTitle.textContent = t('adminUserModalAdd');
      els.auId.value = '';
      els.auProvider.value = 'email';
      els.auRole.value = 'client';
      els.auStatus.value = 'active';
    }
    scrim.classList.add('open');
    els.adminUserModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeAdminUserModal() {
    els.adminUserModal.classList.remove('open');
    checkClearScrim();
  }

  function checkClearScrim() {
    const anyOpen =
      els.authModal.classList.contains('open') ||
      els.adminUserModal.classList.contains('open') ||
      document.getElementById('productModal').classList.contains('open') ||
      document.getElementById('cartDrawer').classList.contains('open') ||
      document.getElementById('confirmModal').classList.contains('open');
    if (!anyOpen) {
      scrim.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  function closeAccountMenu() {
    els.accountMenu.classList.remove('open');
    els.accountTriggerBtn.setAttribute('aria-expanded', 'false');
  }

  function updateHeaderUI() {
    const user = getCurrentUser();
    if (!user) {
      els.accountGuestIcon.style.display = 'inline-block';
      els.accountHeaderAvatar.style.display = 'none';
      els.accountBtnLabel.textContent = t('authSignInBtn');
      els.navAdminBtn.style.display = 'none';
      els.menuGoAdminBtn.style.display = 'none';
      return;
    }

    const firstName = user.name.trim().split(/\s+/)[0];
    els.accountGuestIcon.style.display = 'none';
    els.accountHeaderAvatar.style.display = 'inline-flex';
    els.accountHeaderAvatar.classList.toggle('admin', user.role === 'admin');
    const safePhoto = sanitizeImageUrl(user.photoURL, '');
    if (safePhoto) {
      els.accountHeaderAvatar.innerHTML = `<img src="${escapeHtml(safePhoto)}" alt="" />`;
    } else {
      els.accountHeaderAvatar.textContent = initialsOf(user.name);
    }
    els.accountBtnLabel.textContent = firstName;

    els.menuUserName.textContent = user.name;
    els.menuUserEmail.textContent = user.email;
    els.menuUserRole.textContent = user.role === 'admin' ? t('accountRoleAdmin') : t('accountRoleClient');
    els.menuUserRole.className = `role-badge ${user.role}`;

    const isAdmin = user.role === 'admin';
    els.navAdminBtn.style.display = isAdmin ? 'inline-flex' : 'none';
    els.menuGoAdminBtn.style.display = isAdmin ? 'flex' : 'none';
  }

  function renderAccountView() {
    const user = getCurrentUser();
    if (!user) {
      els.accountOpenAdminBtn.style.display = 'none';
      els.accountLogoutBtn.style.display = 'none';
      els.accountContent.innerHTML = `
        <div class="admin-denied">
          <div class="denied-icon"><span class="material-symbols-outlined">account_circle</span></div>
          <h2 class="section-title" style="font-size:1.5rem;">${t('authModalTitleLogin')}</h2>
          <p class="section-desc" style="margin:8px auto 20px;">${t('accountGuestBanner')}</p>
          <button type="button" class="btn btn-primary" id="accountViewSignInBtn">${t('authSignInBtn')}</button>
        </div>
      `;
      document.getElementById('accountViewSignInBtn').addEventListener('click', () => openAuthModal('login'));
      return;
    }

    els.accountOpenAdminBtn.style.display = user.role === 'admin' ? 'inline-flex' : 'none';
    els.accountLogoutBtn.style.display = 'inline-flex';

    const orders = getOrders().filter(
      (o) => o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase()
    );

    const safeAvatarUrl = sanitizeImageUrl(user.photoURL, '');
    const avatarHtml = safeAvatarUrl
      ? `<img src="${escapeHtml(safeAvatarUrl)}" alt="" />`
      : escapeHtml(initialsOf(user.name));

    const statusLabelMap = {
      received: t('orderStatusReceived'),
      preparing: t('orderStatusPreparing'),
      delivering: t('orderStatusDelivering'),
      delivered: t('orderStatusDelivered'),
      canceled: t('orderStatusCanceled')
    };

    const ordersHtml = orders.length === 0
      ? `<div class="cart-empty" style="padding:28px 8px;">
          <span class="material-symbols-outlined">receipt_long</span>
          <p style="margin-bottom:14px;">${t('accountOrdersEmpty')}</p>
          <button type="button" class="btn btn-tonal btn-sm" id="accGoCatalogBtn">${t('accountGoCatalog')}</button>
        </div>`
      : `<div class="order-history-list">${orders.map((ord) => `
          <div class="order-item-card">
            <div class="order-item-top">
              <strong>${escapeHtml(ord.code)}</strong>
              <span class="order-status-chip ${escapeHtml(ord.status)}">${escapeHtml(statusLabelMap[ord.status] || ord.status)}</span>
            </div>
            <div style="font-size:0.86rem;color:var(--md-on-surface-variant);">${escapeHtml(ord.itemsSummary)}</div>
            <div class="order-item-top" style="font-size:0.84rem;">
              <span>${ord.fulfillment === 'pickup' ? t('cartPickup') : t('cartDelivery')} • ${relativeTime(ord.createdAt, getLang())}</span>
              <strong style="color:var(--md-primary);">${formatPrice(ord.total)}</strong>
            </div>
          </div>
        `).join('')}</div>`;

    els.accountContent.innerHTML = `
      <div class="account-grid">
        <div class="panel-card">
          <div class="profile-header-card">
            <div class="account-avatar-lg ${user.role === 'admin' ? 'admin' : 'mint'}">${avatarHtml}</div>
            <div class="profile-meta">
              <h2>${escapeHtml(user.name)}</h2>
              <p>${escapeHtml(user.email)}</p>
              <div class="profile-pills">
                <span class="role-badge ${user.role}" style="margin-top:0;">${user.role === 'admin' ? t('accountRoleAdmin') : t('accountRoleClient')}</span>
                <span class="provider-pill ${user.provider}">${user.provider === 'google' ? t('accountProviderGoogle') : t('accountProviderEmail')}</span>
                <span class="status-pill ${user.status}">${user.status === 'active' ? t('accountStatusActive') : t('accountStatusBlocked')}</span>
              </div>
            </div>
          </div>

          <h3 class="card-title" style="margin-bottom:14px;">${t('accountProfileTitle')}</h3>
          <form id="profileForm">
            <div class="form-group">
              <label class="form-label" for="profName">${t('authNameLabel')}</label>
              <input class="m3-input" id="profName" type="text" value="${escapeHtml(user.name)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="profPhone">${t('authPhoneLabel')}</label>
              <input class="m3-input" id="profPhone" type="tel" value="${escapeHtml(user.phone || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="profAddress">${t('accountAddressLabel')}</label>
              <input class="m3-input" id="profAddress" type="text" value="${escapeHtml(user.address || '')}" placeholder="${escapeHtml(t('accountAddressPh'))}" />
            </div>
            <button type="submit" class="btn btn-primary btn-full">${t('accountSaveBtn')}</button>
          </form>
        </div>

        <div class="panel-card">
          <h3 class="card-title">${t('accountOrdersTitle')}</h3>
          ${ordersHtml}
        </div>
      </div>
    `;

    document.getElementById('profileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('profName').value.trim();
      if (!name) return;
      updateProfile(user.id, {
        name,
        phone: document.getElementById('profPhone').value,
        address: document.getElementById('profAddress').value
      });
      updateHeaderUI();
      renderAccountView();
      openSnackbar(t('accountSavedToast'));
    });

    const goCatBtn = document.getElementById('accGoCatalogBtn');
    if (goCatBtn) goCatBtn.addEventListener('click', () => navigateTo('catalog'));
  }

  /* ============================================================
     Admin Dashboard Rendering
     ============================================================ */
  function renderAdminView() {
    const cur = getCurrentUser();
    if (!cur || cur.role !== 'admin') {
      els.adminDeniedState.style.display = 'block';
      els.adminDashboardShell.style.display = 'none';
      return;
    }

    els.adminDeniedState.style.display = 'none';
    els.adminDashboardShell.style.display = 'block';

    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.adminTab === uiState.adminTab);
    });

    if (uiState.adminTab === 'overview') renderAdminOverview();
    else if (uiState.adminTab === 'users') renderAdminUsers();
    else if (uiState.adminTab === 'stock') stockCtrl.renderStockTab(els.adminTabContent);
    else if (uiState.adminTab === 'orders') renderAdminOrders();
    else renderAdminIntegrations();
  }

  function renderAdminOverview() {
    const users = getUsers();
    const orders = getOrders();
    const audit = getAuditLog();
    const lang = getLang();

    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.status === 'active').length;
    const adminsCount = users.filter((u) => u.role === 'admin').length;
    const googleCount = users.filter((u) => u.provider === 'google').length;
    const emailCount = totalUsers - googleCount;
    const blockedCount = totalUsers - activeUsers;
    const validOrders = orders.filter((o) => o.status !== 'canceled');
    const revenue = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

    const pct = (n, d) => (d > 0 ? Math.round((n / d) * 100) : 0);

    const statusCounts = {
      received: orders.filter((o) => o.status === 'received').length,
      preparing: orders.filter((o) => o.status === 'preparing').length,
      delivering: orders.filter((o) => o.status === 'delivering').length,
      delivered: orders.filter((o) => o.status === 'delivered').length
    };

    els.adminTabContent.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card coral">
          <span class="kpi-label">${t('kpiTotalUsers')}</span>
          <span class="kpi-value">${totalUsers}</span>
          <span class="kpi-sub">${googleCount} Google • ${emailCount} ${t('accountProviderEmail')}</span>
        </div>
        <div class="kpi-card mint">
          <span class="kpi-label">${t('kpiActiveUsers')}</span>
          <span class="kpi-value">${activeUsers}</span>
          <span class="kpi-sub">${pct(activeUsers, totalUsers)}% • ${blockedCount} ${t('accountStatusBlocked').toLowerCase()}</span>
        </div>
        <div class="kpi-card peach">
          <span class="kpi-label">${t('kpiAdmins')}</span>
          <span class="kpi-value">${adminsCount}</span>
          <span class="kpi-sub">${totalUsers - adminsCount} ${t('accountRoleClient').toLowerCase()}</span>
        </div>
        <div class="kpi-card cream">
          <span class="kpi-label">${t('kpiOrdersRevenue')}</span>
          <span class="kpi-value">${formatPrice(revenue)}</span>
          <span class="kpi-sub">${validOrders.length} ${t('adminTabOrders').toLowerCase()}</span>
        </div>
      </div>

      <div class="overview-grid">
        <div class="panel-card">
          <h3 class="card-title">${t('chartUsersTitle')}</h3>
          <div class="bar-chart">
            <div class="bar-row">
              <div class="bar-row-head"><span>${t('accountProviderGoogle')}</span><strong>${googleCount} (${pct(googleCount, totalUsers)}%)</strong></div>
              <div class="bar-track"><div class="bar-fill mint" style="width:${pct(googleCount, totalUsers)}%;"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>${t('accountProviderEmail')}</span><strong>${emailCount} (${pct(emailCount, totalUsers)}%)</strong></div>
              <div class="bar-track"><div class="bar-fill peach" style="width:${pct(emailCount, totalUsers)}%;"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>${t('accountRoleAdmin')}</span><strong>${adminsCount} (${pct(adminsCount, totalUsers)}%)</strong></div>
              <div class="bar-track"><div class="bar-fill coral" style="width:${pct(adminsCount, totalUsers)}%;"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>${t('accountStatusBlocked')}</span><strong>${blockedCount} (${pct(blockedCount, totalUsers)}%)</strong></div>
              <div class="bar-track"><div class="bar-fill soft-coral" style="width:${pct(blockedCount, totalUsers)}%;"></div></div>
            </div>
          </div>

          <h3 class="card-title" style="margin-top:22px;">${t('chartOrdersTitle')}</h3>
          <div class="bar-chart">
            <div class="bar-row">
              <div class="bar-row-head"><span>${t('orderStatusReceived')}</span><strong>${statusCounts.received}</strong></div>
              <div class="bar-track"><div class="bar-fill soft-coral" style="width:${pct(statusCounts.received, orders.length)}%;"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>${t('orderStatusPreparing')}</span><strong>${statusCounts.preparing}</strong></div>
              <div class="bar-track"><div class="bar-fill peach" style="width:${pct(statusCounts.preparing, orders.length)}%;"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>${t('orderStatusDelivering')}</span><strong>${statusCounts.delivering}</strong></div>
              <div class="bar-track"><div class="bar-fill coral" style="width:${pct(statusCounts.delivering, orders.length)}%;"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>${t('orderStatusDelivered')}</span><strong>${statusCounts.delivered}</strong></div>
              <div class="bar-track"><div class="bar-fill mint" style="width:${pct(statusCounts.delivered, orders.length)}%;"></div></div>
            </div>
          </div>
        </div>

        <div class="panel-card">
          <h3 class="card-title">${t('recentActivityTitle')}</h3>
          ${audit.length === 0
            ? `<p style="margin-top:12px;color:var(--md-on-surface-variant);">${t('activityEmpty')}</p>`
            : `<div class="activity-list">${audit.slice(0, 8).map((ev) => `
                <div class="activity-item">
                  <span class="activity-dot ${escapeHtml(ev.type)}"></span>
                  <div>
                    <span>${escapeHtml(ev.text)}</span>
                    <small>${relativeTime(ev.at, lang)}</small>
                  </div>
                </div>
              `).join('')}</div>`
          }
        </div>
      </div>
    `;
  }

  function renderAdminUsers() {
    const cur = getCurrentUser();
    const lang = getLang();
    const q = uiState.userSearch.trim().toLowerCase();

    const filtered = getUsers().filter((u) => {
      if (uiState.roleFilter !== 'all' && u.role !== uiState.roleFilter) return false;
      if (uiState.statusFilter !== 'all' && u.status !== uiState.statusFilter) return false;
      if (q && !`${u.name} ${u.email}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const rowsHtml = filtered.length === 0
      ? `<tr><td colspan="6" style="text-align:center;padding:36px 16px;color:var(--md-on-surface-variant);">${t('noUsersMatch')}</td></tr>`
      : filtered.map((u) => {
          const isSelf = cur && u.id === cur.id;
          const safeRowPhoto = sanitizeImageUrl(u.photoURL, '');
          const avatarInner = safeRowPhoto ? `<img src="${escapeHtml(safeRowPhoto)}" alt="" />` : escapeHtml(initialsOf(u.name));
          return `
            <tr>
              <td>
                <div class="user-cell">
                  <span class="account-avatar-sm ${u.role === 'admin' ? 'admin' : ''}">${avatarInner}</span>
                  <div>
                    <strong>${escapeHtml(u.name)} ${isSelf ? `<span class="detail-tag" style="margin-left:4px;font-size:0.65rem;">${t('selfBadge')}</span>` : ''}</strong>
                    <small>${escapeHtml(u.email)}</small>
                  </div>
                </div>
              </td>
              <td>
                <span class="provider-pill ${u.provider}">${u.provider === 'google' ? 'Google' : t('accountProviderEmail')}</span>
              </td>
              <td>
                <span class="role-badge ${u.role}" style="margin-top:0;">${u.role === 'admin' ? t('accountRoleAdmin') : t('accountRoleClient')}</span>
              </td>
              <td>
                <span class="status-pill ${u.status}">${u.status === 'active' ? t('accountStatusActive') : t('accountStatusBlocked')}</span>
              </td>
              <td style="white-space:nowrap;color:var(--md-on-surface-variant);">${relativeTime(u.lastLoginAt, lang)}</td>
              <td>
                <div class="table-actions">
                  <button type="button" class="row-action-btn" data-u-edit="${escapeHtml(u.id)}" title="${t('actEdit')}">
                    <span class="material-symbols-outlined">edit</span>
                  </button>
                  <button type="button" class="row-action-btn" data-u-role="${escapeHtml(u.id)}" title="${t('actToggleRole')}">
                    <span class="material-symbols-outlined">admin_panel_settings</span>
                  </button>
                  <button type="button" class="row-action-btn" data-u-status="${escapeHtml(u.id)}" title="${u.status === 'active' ? t('actBlock') : t('actUnblock')}">
                    <span class="material-symbols-outlined">${u.status === 'active' ? 'block' : 'check_circle'}</span>
                  </button>
                  <button type="button" class="row-action-btn danger" data-u-del="${escapeHtml(u.id)}" title="${t('actDelete')}">
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

    els.adminTabContent.innerHTML = `
      <div class="users-toolbar">
        <div class="search-bar" style="max-width:340px;">
          <span class="material-symbols-outlined search-icon">search</span>
          <input type="search" id="adminUserSearchInput" class="search-input" value="${escapeHtml(uiState.userSearch)}" placeholder="${escapeHtml(t('usersSearchPh'))}" />
        </div>
        <div class="table-filters">
          <button type="button" class="m3-chip ${uiState.roleFilter === 'all' ? 'active' : ''}" data-rf="all">${t('filterRoleAll')}</button>
          <button type="button" class="m3-chip ${uiState.roleFilter === 'admin' ? 'active' : ''}" data-rf="admin">${t('filterRoleAdmin')}</button>
          <button type="button" class="m3-chip ${uiState.roleFilter === 'client' ? 'active' : ''}" data-rf="client">${t('filterRoleClient')}</button>
          <button type="button" class="m3-chip ${uiState.statusFilter === 'active' ? 'active' : ''}" data-sf="${uiState.statusFilter === 'active' ? 'all' : 'active'}">${t('filterStatusActive')}</button>
          <button type="button" class="m3-chip ${uiState.statusFilter === 'blocked' ? 'active' : ''}" data-sf="${uiState.statusFilter === 'blocked' ? 'all' : 'blocked'}">${t('filterStatusBlocked')}</button>
        </div>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>${t('colUser')}</th>
              <th>${t('colProvider')}</th>
              <th>${t('colRole')}</th>
              <th>${t('colStatus')}</th>
              <th>${t('colLastAccess')}</th>
              <th>${t('colActions')}</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    const sInput = document.getElementById('adminUserSearchInput');
    sInput.addEventListener('input', (e) => {
      uiState.userSearch = e.target.value;
      const pos = sInput.selectionStart;
      renderAdminUsers();
      const refreshed = document.getElementById('adminUserSearchInput');
      refreshed.focus();
      refreshed.setSelectionRange(pos, pos);
    });

    els.adminTabContent.querySelectorAll('[data-rf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.roleFilter = btn.dataset.rf;
        renderAdminUsers();
      });
    });
    els.adminTabContent.querySelectorAll('[data-sf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.statusFilter = btn.dataset.sf;
        renderAdminUsers();
      });
    });

    els.adminTabContent.querySelectorAll('[data-u-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const user = getUsers().find((x) => x.id === btn.dataset.uEdit);
        if (user) openAdminUserModal(user);
      });
    });
    els.adminTabContent.querySelectorAll('[data-u-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = adminToggleRole(btn.dataset.uRole, cur.id);
        if (!res.ok) return openSnackbar(t(res.error));
        openSnackbar(t('adminUserRoleToast'));
        renderAdminUsers();
      });
    });
    els.adminTabContent.querySelectorAll('[data-u-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = adminToggleStatus(btn.dataset.uStatus, cur.id);
        if (!res.ok) return openSnackbar(t(res.error));
        openSnackbar(t('adminUserStatusToast'));
        renderAdminUsers();
      });
    });
    els.adminTabContent.querySelectorAll('[data-u-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.uDel === cur.id) return openSnackbar(t('adminSelfProtectToast'));
        if (!window.confirm(t('adminConfirmDelete'))) return;
        const res = adminDeleteUser(btn.dataset.uDel, cur.id);
        if (!res.ok) return openSnackbar(t(res.error));
        openSnackbar(t('adminUserDeletedToast'));
        renderAdminUsers();
      });
    });
  }

  function renderAdminOrders() {
    const orders = getOrders();
    const rowsHtml = orders.length === 0
      ? `<tr><td colspan="6" style="text-align:center;padding:36px 16px;color:var(--md-on-surface-variant);">${t('ordersEmpty')}</td></tr>`
      : orders.map((ord) => `
          <tr>
            <td><strong>${escapeHtml(ord.code)}</strong></td>
            <td>
              <strong style="display:block;font-size:0.88rem;">${escapeHtml(ord.customerName)}</strong>
              <small style="color:var(--md-on-surface-variant);">${escapeHtml(ord.customerEmail)}</small>
            </td>
            <td style="max-width:260px;">${escapeHtml(ord.itemsSummary)}</td>
            <td>${ord.fulfillment === 'pickup' ? t('cartPickup') : t('cartDelivery')}</td>
            <td><strong style="color:var(--md-primary);">${formatPrice(ord.total)}</strong></td>
            <td>
              <select class="status-select" data-order-status="${escapeHtml(ord.code)}">
                <option value="received" ${ord.status === 'received' ? 'selected' : ''}>${t('orderStatusReceived')}</option>
                <option value="preparing" ${ord.status === 'preparing' ? 'selected' : ''}>${t('orderStatusPreparing')}</option>
                <option value="delivering" ${ord.status === 'delivering' ? 'selected' : ''}>${t('orderStatusDelivering')}</option>
                <option value="delivered" ${ord.status === 'delivered' ? 'selected' : ''}>${t('orderStatusDelivered')}</option>
                <option value="canceled" ${ord.status === 'canceled' ? 'selected' : ''}>${t('orderStatusCanceled')}</option>
              </select>
            </td>
          </tr>
        `).join('');

    els.adminTabContent.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>${t('orderColCode')}</th>
              <th>${t('orderColCustomer')}</th>
              <th>${t('orderColItems')}</th>
              <th>${t('orderColType')}</th>
              <th>${t('orderColTotal')}</th>
              <th>${t('orderColStatus')}</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    els.adminTabContent.querySelectorAll('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        updateOrderStatus(sel.dataset.orderStatus, sel.value);
        openSnackbar(t('orderStatusUpdatedToast'));
      });
    });
  }

  function renderAdminIntegrations() {
    const cfg = getSavedFirebaseConfig() || {};
    const live = isFirebaseConfigured();

    els.adminTabContent.innerHTML = `
      <div class="panel-card" style="max-width:680px;">
        <div class="fb-status-banner ${live ? 'live' : 'demo'}">
          <span class="material-symbols-outlined icon-filled">${live ? 'verified_user' : 'science'}</span>
          <span>${t('fbModeLabel')} ${live ? t('fbModeLive') : t('fbModeDemo')}</span>
        </div>
        <h3 class="card-title" style="margin-bottom:6px;">${t('fbTitle')}</h3>
        <p style="font-size:0.9rem;color:var(--md-on-surface-variant);margin-bottom:18px;">${t('fbDesc')}</p>

        <form id="firebaseConfigForm">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="fbApiKey">${t('fbApiKeyLabel')}</label>
              <input class="m3-input" id="fbApiKey" type="text" value="${escapeHtml(cfg.apiKey || '')}" placeholder="YOUR_FIREBASE_API_KEY" />
            </div>
            <div class="form-group">
              <label class="form-label" for="fbAuthDomain">${t('fbAuthDomainLabel')}</label>
              <input class="m3-input" id="fbAuthDomain" type="text" value="${escapeHtml(cfg.authDomain || '')}" placeholder="seu-projeto.firebaseapp.com" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="fbProjectId">${t('fbProjectIdLabel')}</label>
              <input class="m3-input" id="fbProjectId" type="text" value="${escapeHtml(cfg.projectId || '')}" placeholder="seu-projeto" />
            </div>
            <div class="form-group">
              <label class="form-label" for="fbAppId">${t('fbAppIdLabel')}</label>
              <input class="m3-input" id="fbAppId" type="text" value="${escapeHtml(cfg.appId || '')}" placeholder="1:123456:web:abc..." />
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;">
            <button type="submit" class="btn btn-primary">${t('fbSaveBtn')}</button>
            ${live ? `<button type="button" class="btn btn-outlined" id="fbResetBtn">${t('fbResetBtn')}</button>` : ''}
          </div>
        </form>

        <div class="fb-tip">
          <span class="material-symbols-outlined" style="font-size:17px;vertical-align:middle;margin-right:4px;">info</span>
          ${t('fbDomainTip')}
        </div>
      </div>
    `;

    document.getElementById('firebaseConfigForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const apiKey = document.getElementById('fbApiKey').value.trim();
      const authDomain = document.getElementById('fbAuthDomain').value.trim();
      const projectId = document.getElementById('fbProjectId').value.trim();
      const appId = document.getElementById('fbAppId').value.trim();
      if (!apiKey || !authDomain || !projectId || !appId) {
        openSnackbar(t('fbInvalidToast'));
        return;
      }
      saveFirebaseConfig({ apiKey, authDomain, projectId, appId });
      openSnackbar(t('fbSavedToast'));
      renderAdminIntegrations();
    });

    const resetBtn = document.getElementById('fbResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        clearFirebaseConfig();
        openSnackbar(t('fbResetToast'));
        renderAdminIntegrations();
      });
    }
  }

  /* ============================================================
     Event Wiring
     ============================================================ */
  function finishSignIn(user, msgPrefix) {
    closeAuthModal();
    updateHeaderUI();
    openSnackbar(`${msgPrefix} ${user.name.split(/\s+/)[0]}!`);
    if (user.role === 'admin') {
      navigateTo('admin');
      renderAdminView();
    } else if (document.getElementById('view-account').classList.contains('active')) {
      renderAccountView();
    }
  }

  function bindAuthEvents() {
    els.accountTriggerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const user = getCurrentUser();
      if (!user) {
        openAuthModal('login');
        return;
      }
      const open = els.accountMenu.classList.toggle('open');
      els.accountTriggerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('click', (e) => {
      if (!els.accountWrap.contains(e.target)) closeAccountMenu();
    });

    els.menuGoAccountBtn.addEventListener('click', () => {
      closeAccountMenu();
      navigateTo('account');
      renderAccountView();
    });
    els.menuGoAdminBtn.addEventListener('click', () => {
      closeAccountMenu();
      navigateTo('admin');
      renderAdminView();
    });

    const handleLogout = async () => {
      closeAccountMenu();
      await signOutLiveFirebase();
      logoutUser();
      updateHeaderUI();
      openSnackbar(t('authSuccessLogout'));
      if (
        document.getElementById('view-admin').classList.contains('active') ||
        document.getElementById('view-account').classList.contains('active')
      ) {
        navigateTo('home');
      }
    };
    els.menuLogoutBtn.addEventListener('click', handleLogout);
    els.accountLogoutBtn.addEventListener('click', handleLogout);

    els.accountOpenAdminBtn.addEventListener('click', () => {
      navigateTo('admin');
      renderAdminView();
    });

    els.adminDeniedSignInBtn.addEventListener('click', () => openAuthModal('login'));
    document.getElementById('closeAuthModalBtn').addEventListener('click', closeAuthModal);
    document.getElementById('closeAdminUserModalBtn').addEventListener('click', closeAdminUserModal);

    // Auth modal tabs
    document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setAuthTab(btn.dataset.authTab));
    });

    // Password toggle
    els.togglePwBtn.addEventListener('click', () => {
      const isPw = els.authPasswordInput.type === 'password';
      els.authPasswordInput.type = isPw ? 'text' : 'password';
      els.togglePwBtn.querySelector('.material-symbols-outlined').textContent = isPw ? 'visibility_off' : 'visibility';
    });

    // Email login / register submit
    els.authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      showAuthError('');
      const email = els.authEmailInput.value.trim();
      const password = els.authPasswordInput.value;

      if (!email || !email.includes('@')) return showAuthError(t('authErrEmailInvalid'));
      if (!password) return showAuthError(t('authErrRequired'));

      if (uiState.authTab === 'register') {
        const name = els.authNameInput.value.trim();
        if (!name) return showAuthError(t('authErrRequired'));
        if (password.length < 6) return showAuthError(t('authErrPasswordShort'));
        const res = await registerWithEmail({ name, email, phone: els.authPhoneInput.value, password });
        if (!res.ok) return showAuthError(t(res.error));
        finishSignIn(res.user, t('authSuccessRegister'));
      } else {
        const res = await loginWithEmail(email, password);
        if (!res.ok) return showAuthError(t(res.error));
        finishSignIn(res.user, t('authSuccessLogin'));
      }
    });

    // Quick Demo Access pills (Admin / Client)
    document.getElementById('quickDemoAdminBtn').addEventListener('click', async () => {
      const res = await loginWithEmail('admin@saborcriollo.app', 'admin123');
      if (res.ok) finishSignIn(res.user, t('authSuccessLogin'));
    });
    document.getElementById('quickDemoClientBtn').addEventListener('click', async () => {
      const res = await loginWithEmail('maria@exemplo.com', 'cliente123');
      if (res.ok) finishSignIn(res.user, t('authSuccessLogin'));
    });

    // Google Sign-In button (live Firebase when configured, else transparent MVP Google picker)
    els.googleSignInBtn.addEventListener('click', async () => {
      showAuthError('');
      if (isFirebaseConfigured()) {
        try {
          const gUser = await signInWithLiveGoogle();
          const res = loginOrCreateGoogleUser(gUser);
          if (!res.ok) return showAuthError(t(res.error));
          finishSignIn(res.user, t('authSuccessGoogle'));
        } catch (err) {
          showAuthError(err?.message || 'Google Sign-In error');
        }
        return;
      }
      els.authMainPane.style.display = 'none';
      els.authGooglePickerPane.style.display = 'block';
    });

    els.googlePickerBackBtn.addEventListener('click', () => {
      els.authGooglePickerPane.style.display = 'none';
      els.authMainPane.style.display = 'block';
    });

    document.querySelectorAll('[data-g-email]').forEach((row) => {
      row.addEventListener('click', () => {
        const res = loginOrCreateGoogleUser({
          name: row.dataset.gName,
          email: row.dataset.gEmail
        });
        if (!res.ok) {
          els.authGooglePickerPane.style.display = 'none';
          els.authMainPane.style.display = 'block';
          return showAuthError(t(res.error));
        }
        finishSignIn(res.user, t('authSuccessGoogle'));
      });
    });

    els.customGoogleForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = els.customGoogleName.value.trim();
      const email = els.customGoogleEmail.value.trim();
      if (!name || !email.includes('@')) return;
      const res = loginOrCreateGoogleUser({ name, email });
      if (!res.ok) {
        els.authGooglePickerPane.style.display = 'none';
        els.authMainPane.style.display = 'block';
        return showAuthError(t(res.error));
      }
      els.customGoogleForm.reset();
      finishSignIn(res.user, t('authSuccessGoogle'));
    });

    // Admin Dashboard Tabs & Actions
    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.adminTab = btn.dataset.adminTab;
        renderAdminView();
      });
    });

    els.adminNewUserBtn.addEventListener('click', () => openAdminUserModal(null));
    els.adminExportBtn.addEventListener('click', () => {
      exportUsersCsv();
      openSnackbar(t('adminExportToast'));
    });

    // Admin Save User Modal
    els.adminUserForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      showAdminUserError('');
      const cur = getCurrentUser();
      if (!cur || cur.role !== 'admin') return;

      const name = els.auName.value.trim();
      const email = els.auEmail.value.trim();
      if (!name || !email.includes('@')) return showAdminUserError(t('authErrEmailInvalid'));

      const res = await adminSaveUser({
        id: els.auId.value || null,
        name,
        email,
        phone: els.auPhone.value,
        provider: els.auProvider.value,
        role: els.auRole.value,
        status: els.auStatus.value,
        password: els.auPassword.value,
        notes: els.auNotes.value
      }, cur.id);

      if (!res.ok) return showAdminUserError(t(res.error));
      closeAdminUserModal();
      openSnackbar(res.created ? t('adminUserCreatedToast') : t('adminUserUpdatedToast'));
      renderAdminView();
    });

    // Scrim & ESC closes auth modals too
    scrim.addEventListener('click', () => {
      closeAuthModal();
      closeAdminUserModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAccountMenu();
        closeAuthModal();
        closeAdminUserModal();
      }
    });
  }

  return {
    async init() {
      await ensureAuthSeeded();
      ensureStockSeeded();
      bindAuthEvents();
      stockCtrl.bindStockModalEvents(() => {
        if (document.getElementById('view-admin').classList.contains('active')) renderAdminView();
      });
      updateHeaderUI();
    },
    refreshLanguage() {
      updateHeaderUI();
      if (els.authModal.classList.contains('open')) setAuthTab(uiState.authTab);
      if (document.getElementById('view-account').classList.contains('active')) renderAccountView();
      if (document.getElementById('view-admin').classList.contains('active')) renderAdminView();
    },
    onNavigate(view) {
      if (view === 'account') renderAccountView();
      if (view === 'admin') renderAdminView();
    },
    openAuthModal,
    getCurrentUser
  };
}
