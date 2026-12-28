/**
 * Sabor Criollo — Auth, Users, Orders & Audit Store (MVP localStorage + Web Crypto hashing)
 * Ready to pair with live Firebase Google OAuth via js/firebase-config.js.
 */

const KEYS = {
  users: 'sc_users_v1',
  session: 'sc_session_uid_v1',
  orders: 'sc_orders_v1',
  audit: 'sc_audit_v1'
};

// Simple SHA-256 helper with deterministic salt for MVP demo mode
async function hashPassword(password, salt = 'sc_mvp_salt') {
  const text = `${salt}:${password}`;
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Basic fallback only if subtle crypto is unavailable in legacy context
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash) + text.charCodeAt(i);
    hash |= 0;
  }
  return `fb_${Math.abs(hash).toString(16)}`;
}

// Precomputed SHA-256 of "sc_mvp_salt:admin123" and "sc_mvp_salt:cliente123" will be initialized cleanly on first seed
function nowIso() {
  return new Date().toISOString();
}

function agoHours(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function makeInitialSeedUsers(adminHash, clientHash) {
  return [
    {
      id: 'usr-admin-1',
      name: 'Carlos Mendoza',
      email: 'admin@saborcriollo.app',
      phone: '+55 (11) 98888-1000',
      address: 'Av. Exemplo Latino, 420 — Centro',
      provider: 'email',
      role: 'admin',
      status: 'active',
      passwordHash: adminHash,
      notes: 'Administrador principal do MVP',
      createdAt: agoHours(720),
      lastLoginAt: agoHours(2),
      photoURL: ''
    },
    {
      id: 'usr-google-1',
      name: 'Maria Valentina',
      email: 'maria@exemplo.com',
      phone: '+55 (11) 97777-2020',
      address: 'Rua das Palmeiras, 118 — Bela Vista',
      provider: 'google',
      role: 'client',
      status: 'active',
      passwordHash: clientHash,
      notes: 'Cliente frequente de tequeños e papelón',
      createdAt: agoHours(540),
      lastLoginAt: agoHours(5),
      photoURL: ''
    },
    {
      id: 'usr-google-2',
      name: 'Diego Hernández',
      email: 'diego.hernandez@exemplo.com',
      phone: '+55 (21) 96666-3030',
      address: 'Rua do Sol, 74 — Botafogo',
      provider: 'google',
      role: 'client',
      status: 'active',
      passwordHash: '',
      notes: 'Encomenda caixas festa aos finais de semana',
      createdAt: agoHours(310),
      lastLoginAt: agoHours(19),
      photoURL: ''
    },
    {
      id: 'usr-email-2',
      name: 'Ana Sofía Torres',
      email: 'anasofia@email.com',
      phone: '+55 (11) 95555-4040',
      address: 'Alameda Caribe, 90 — Jardins',
      provider: 'email',
      role: 'client',
      status: 'active',
      passwordHash: clientHash,
      notes: '',
      createdAt: agoHours(180),
      lastLoginAt: agoHours(32),
      photoURL: ''
    },
    {
      id: 'usr-email-3',
      name: 'Rafael Duarte',
      email: 'rafael.duarte@exemplo.com',
      phone: '+55 (41) 94444-5050',
      address: '',
      provider: 'email',
      role: 'client',
      status: 'blocked',
      passwordHash: clientHash,
      notes: 'Suspenso temporariamente (demo)',
      createdAt: agoHours(96),
      lastLoginAt: agoHours(72),
      photoURL: ''
    }
  ];
}

const INITIAL_ORDERS = [
  {
    code: '#SC-1084',
    userId: 'usr-google-1',
    customerName: 'Maria Valentina',
    customerEmail: 'maria@exemplo.com',
    itemsSummary: '1× Tequeños Clássicos (12 un.), 2× Papelón con Limón',
    itemCount: 3,
    fulfillment: 'delivery',
    subtotal: 67.90,
    fee: 8.00,
    total: 75.90,
    status: 'delivered',
    createdAt: agoHours(36)
  },
  {
    code: '#SC-1089',
    userId: 'usr-google-2',
    customerName: 'Diego Hernández',
    customerEmail: 'diego.hernandez@exemplo.com',
    itemsSummary: '1× Prato Festa Tequeños, 1× Refri Litro (Kolita 1,5L)',
    itemCount: 2,
    fulfillment: 'delivery',
    subtotal: 64.80,
    fee: 8.00,
    total: 72.80,
    status: 'delivering',
    createdAt: agoHours(6)
  },
  {
    code: '#SC-1091',
    userId: 'usr-email-2',
    customerName: 'Ana Sofía Torres',
    customerEmail: 'anasofia@email.com',
    itemsSummary: '2× Cachito de Presunto e Queijo, 1× Torta Tres Leches',
    itemCount: 3,
    fulfillment: 'pickup',
    subtotal: 55.00,
    fee: 0,
    total: 55.00,
    status: 'preparing',
    createdAt: agoHours(2)
  },
  {
    code: '#SC-1093',
    userId: 'usr-google-1',
    customerName: 'Maria Valentina',
    customerEmail: 'maria@exemplo.com',
    itemsSummary: '1× Quesillo Venezuelano, 1× Refri Lata (Pack 3)',
    itemCount: 2,
    fulfillment: 'delivery',
    subtotal: 38.50,
    fee: 8.00,
    total: 46.50,
    status: 'received',
    createdAt: agoHours(0.5)
  }
];

const INITIAL_AUDIT = [
  { id: 'ev-1', text: 'Novo pedido #SC-1093 recebido de Maria Valentina', type: 'order', at: agoHours(0.5) },
  { id: 'ev-2', text: 'Login via Google realizado por Diego Hernández', type: 'auth', at: agoHours(19) },
  { id: 'ev-3', text: 'Conta de Rafael Duarte marcada como bloqueada', type: 'admin', at: agoHours(70) },
  { id: 'ev-4', text: 'Cadastro realizado por Ana Sofía Torres', type: 'register', at: agoHours(180) }
];

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export async function ensureAuthSeeded() {
  const existingUsers = safeRead(KEYS.users, null);
  if (!existingUsers || !Array.isArray(existingUsers) || existingUsers.length === 0) {
    const [adminHash, clientHash] = await Promise.all([
      hashPassword('admin123'),
      hashPassword('cliente123')
    ]);
    safeWrite(KEYS.users, makeInitialSeedUsers(adminHash, clientHash));
  }
  if (!localStorage.getItem(KEYS.orders)) {
    safeWrite(KEYS.orders, INITIAL_ORDERS);
  }
  if (!localStorage.getItem(KEYS.audit)) {
    safeWrite(KEYS.audit, INITIAL_AUDIT);
  }
}

export function getUsers() {
  return safeRead(KEYS.users, []);
}

function saveUsers(users) {
  safeWrite(KEYS.users, users);
}

export function getOrders() {
  return safeRead(KEYS.orders, []);
}

function saveOrders(orders) {
  safeWrite(KEYS.orders, orders);
}

export function getAuditLog() {
  return safeRead(KEYS.audit, []);
}

export function logAudit(text, type = 'info') {
  const log = getAuditLog();
  log.unshift({ id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text, type, at: nowIso() });
  safeWrite(KEYS.audit, log.slice(0, 30));
}

export function getCurrentUser() {
  const uid = localStorage.getItem(KEYS.session);
  if (!uid) return null;
  const user = getUsers().find((u) => u.id === uid);
  if (!user || user.status === 'blocked') {
    localStorage.removeItem(KEYS.session);
    return null;
  }
  return user;
}

export function setSessionUser(userId) {
  if (userId) {
    localStorage.setItem(KEYS.session, userId);
  } else {
    localStorage.removeItem(KEYS.session);
  }
}

export function logoutUser() {
  const cur = getCurrentUser();
  if (cur) logAudit(`Logout de ${cur.name}`, 'auth');
  setSessionUser(null);
}

export async function loginWithEmail(email, password) {
  const normalized = email.trim().toLowerCase();
  const users = getUsers();
  const user = users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) return { ok: false, error: 'authErrBadCreds' };
  if (user.status === 'blocked') return { ok: false, error: 'authErrBlocked' };
  if (!user.passwordHash) return { ok: false, error: 'authErrBadCreds' };

  const attemptHash = await hashPassword(password);
  if (attemptHash !== user.passwordHash) return { ok: false, error: 'authErrBadCreds' };

  user.lastLoginAt = nowIso();
  saveUsers(users);
  setSessionUser(user.id);
  logAudit(`Login via e-mail: ${user.name}`, 'auth');
  return { ok: true, user };
}

export async function registerWithEmail({ name, email, phone = '', password }) {
  const normalized = email.trim().toLowerCase();
  const users = getUsers();
  if (users.some((u) => u.email.toLowerCase() === normalized)) {
    return { ok: false, error: 'authErrEmailExists' };
  }
  const passwordHash = await hashPassword(password);
  const newUser = {
    id: `usr-${Date.now()}`,
    name: name.trim(),
    email: normalized,
    phone: phone.trim(),
    address: '',
    provider: 'email',
    role: 'client',
    status: 'active',
    passwordHash,
    notes: '',
    createdAt: nowIso(),
    lastLoginAt: nowIso(),
    photoURL: ''
  };
  users.unshift(newUser);
  saveUsers(users);
  setSessionUser(newUser.id);
  logAudit(`Novo cadastro (e-mail): ${newUser.name}`, 'register');
  return { ok: true, user: newUser };
}

export function loginOrCreateGoogleUser({ name, email, photoURL = '', uid = null }) {
  const normalized = email.trim().toLowerCase();
  const users = getUsers();
  let user = users.find((u) => u.email.toLowerCase() === normalized);

  if (user) {
    if (user.status === 'blocked') {
      return { ok: false, error: 'authErrBlocked' };
    }
    user.lastLoginAt = nowIso();
    if (photoURL) user.photoURL = photoURL;
    if (user.provider !== 'google') user.provider = 'google';
    saveUsers(users);
    setSessionUser(user.id);
    logAudit(`Login via Google: ${user.name}`, 'auth');
    return { ok: true, user, isNew: false };
  }

  user = {
    id: uid || `usr-g-${Date.now()}`,
    name: name.trim() || normalized.split('@')[0],
    email: normalized,
    phone: '',
    address: '',
    provider: 'google',
    role: 'client',
    status: 'active',
    passwordHash: '',
    notes: '',
    createdAt: nowIso(),
    lastLoginAt: nowIso(),
    photoURL
  };
  users.unshift(user);
  saveUsers(users);
  setSessionUser(user.id);
  logAudit(`Novo cadastro via Google: ${user.name}`, 'register');
  return { ok: true, user, isNew: true };
}

export function updateProfile(userId, patch) {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;
  users[idx] = {
    ...users[idx],
    name: patch.name !== undefined ? patch.name.trim() : users[idx].name,
    phone: patch.phone !== undefined ? patch.phone.trim() : users[idx].phone,
    address: patch.address !== undefined ? patch.address.trim() : users[idx].address
  };
  saveUsers(users);
  logAudit(`Perfil atualizado: ${users[idx].name}`, 'info');
  return users[idx];
}

export async function adminSaveUser({ id = null, name, email, phone = '', role = 'client', status = 'active', notes = '', provider = 'email', password = '' }, actorId) {
  const users = getUsers();
  const normalized = email.trim().toLowerCase();

  if (id) {
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return { ok: false, error: 'NOT_FOUND' };
    if (users.some((u) => u.id !== id && u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'authErrEmailExists' };
    }
    if (id === actorId && (role !== 'admin' || status === 'blocked')) {
      return { ok: false, error: 'adminSelfProtectToast' };
    }
    users[idx] = {
      ...users[idx],
      name: name.trim(),
      email: normalized,
      phone: phone.trim(),
      role,
      status,
      notes: notes.trim()
    };
    if (password && password.length >= 6) {
      users[idx].passwordHash = await hashPassword(password);
    }
    saveUsers(users);
    logAudit(`Admin editou usuário: ${users[idx].name}`, 'admin');
    return { ok: true, user: users[idx], created: false };
  }

  if (users.some((u) => u.email.toLowerCase() === normalized)) {
    return { ok: false, error: 'authErrEmailExists' };
  }
  const passwordHash = password && password.length >= 6 ? await hashPassword(password) : await hashPassword('sabor123');
  const created = {
    id: `usr-${Date.now()}`,
    name: name.trim(),
    email: normalized,
    phone: phone.trim(),
    address: '',
    provider,
    role,
    status,
    passwordHash: provider === 'google' ? '' : passwordHash,
    notes: notes.trim(),
    createdAt: nowIso(),
    lastLoginAt: nowIso(),
    photoURL: ''
  };
  users.unshift(created);
  saveUsers(users);
  logAudit(`Admin criou usuário: ${created.name} (${role})`, 'admin');
  return { ok: true, user: created, created: true };
}

export function adminToggleRole(userId, actorId) {
  if (userId === actorId) return { ok: false, error: 'adminSelfProtectToast' };
  const users = getUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'NOT_FOUND' };
  user.role = user.role === 'admin' ? 'client' : 'admin';
  saveUsers(users);
  logAudit(`Perfil de ${user.name} alterado para ${user.role}`, 'admin');
  return { ok: true, user };
}

export function adminToggleStatus(userId, actorId) {
  if (userId === actorId) return { ok: false, error: 'adminSelfProtectToast' };
  const users = getUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'NOT_FOUND' };
  user.status = user.status === 'active' ? 'blocked' : 'active';
  saveUsers(users);
  logAudit(`Status de ${user.name} alterado para ${user.status}`, 'admin');
  return { ok: true, user };
}

export function adminDeleteUser(userId, actorId) {
  if (userId === actorId) return { ok: false, error: 'adminSelfProtectToast' };
  const users = getUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'NOT_FOUND' };
  saveUsers(users.filter((u) => u.id !== userId));
  logAudit(`Usuário removido: ${target.name}`, 'admin');
  return { ok: true };
}

export function recordOrder(order) {
  const orders = getOrders();
  const saved = { ...order, status: order.status || 'received', createdAt: nowIso() };
  orders.unshift(saved);
  saveOrders(orders);
  logAudit(`Novo pedido ${saved.code} (${saved.customerName})`, 'order');
  return saved;
}

export function updateOrderStatus(code, status) {
  const orders = getOrders();
  const ord = orders.find((o) => o.code === code);
  if (!ord) return null;
  ord.status = status;
  saveOrders(orders);
  logAudit(`Pedido ${code} atualizado para ${status}`, 'order');
  return ord;
}

export function exportUsersCsv() {
  const users = getUsers();
  const header = ['id', 'name', 'email', 'phone', 'provider', 'role', 'status', 'createdAt', 'lastLoginAt'];
  const rows = users.map((u) =>
    header.map((k) => `"${String(u[k] || '').replace(/"/g, '""')}"`).join(',')
  );
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sabor-criollo-usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
