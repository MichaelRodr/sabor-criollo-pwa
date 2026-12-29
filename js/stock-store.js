/**
 * Sabor Criollo — Inventory / Stock Store & Audit Log (Admin-only mutations)
 * Drives the storefront product cards & detail popups dynamically.
 */

import { PRODUCTS } from './products.js';
import { logAudit } from './auth-store.js';
import { sanitizeImageUrl } from './sanitize.js';

const KEYS = {
  products: 'sc_stock_products_v1',
  logs: 'sc_stock_logs_v1'
};

export const IMAGE_PRESETS = [
  { label: 'Tequeños Clássicos', path: './assets/images/tequenos.jpg' },
  { label: 'Tequeños Festa', path: './assets/images/tequenos-fiesta.jpg' },
  { label: 'Cachitos', path: './assets/images/cachitos.jpg' },
  { label: 'Combo Cachitos', path: './assets/images/cachitos-plato.jpg' },
  { label: 'Tres Leches', path: './assets/images/tres-leches.jpg' },
  { label: 'Quesillo', path: './assets/images/quesillo.jpg' },
  { label: 'Marquesa Chocolate', path: './assets/images/marquesa.jpg' },
  { label: 'Refri Lata', path: './assets/images/sodas-cans.jpg' },
  { label: 'Refri Litro', path: './assets/images/sodas-litro.svg' },
  { label: 'Papelón con Limón', path: './assets/images/papelon-limon.jpg' },
  { label: 'Sucos Tropicais', path: './assets/images/sucos-tropicais.svg' },
  { label: 'Energizantes', path: './assets/images/energizantes.svg' },
  { label: 'Mesa Venezuelana', path: './assets/images/hero-spread.jpg' }
];

const SEED_STOCK_META = {
  'tequenos-clasicos': { stockQty: 28, minStock: 8, classification: 'Clássico' },
  'tequenos-fiesta': { stockQty: 12, minStock: 4, classification: 'Festa' },
  'cachito-jamon': { stockQty: 24, minStock: 6, classification: 'Artesanal' },
  'cachitos-combo': { stockQty: 9, minStock: 4, classification: 'Combo' },
  'tres-leches': { stockQty: 14, minStock: 5, classification: 'Premium' },
  'quesillo': { stockQty: 16, minStock: 5, classification: 'Tradicional' },
  'marquesa-chocolate': { stockQty: 5, minStock: 6, classification: 'Premium' },
  'refri-lata': { stockQty: 48, minStock: 12, classification: 'Gelado' },
  'refri-litro': { stockQty: 18, minStock: 6, classification: 'Família' },
  'papelon-limon': { stockQty: 22, minStock: 6, classification: 'Artesanal' },
  'sucos-tropicais': { stockQty: 19, minStock: 6, classification: 'Natural' },
  'energizantes': { stockQty: 4, minStock: 8, classification: 'Gelado' }
};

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

const BRL_FMT = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function fmtMoney(v) {
  return BRL_FMT.format(Number(v) || 0);
}

function assertAdmin(actor) {
  return Boolean(actor && actor.role === 'admin' && actor.status !== 'blocked');
}

function buildUserStamp(actor) {
  if (!actor) {
    return { id: 'guest', name: 'Visitante MVP', email: 'visitante@mvp.local', role: 'guest' };
  }
  return {
    id: actor.id || 'unknown',
    name: actor.name || 'Usuário',
    email: actor.email || '',
    role: actor.role || 'client'
  };
}

export function ensureStockSeeded() {
  const existing = safeRead(KEYS.products, null);
  if (!existing || !Array.isArray(existing) || existing.length === 0) {
    const now = new Date().toISOString();
    const seeded = PRODUCTS.map((p) => {
      const meta = SEED_STOCK_META[p.id] || { stockQty: 15, minStock: 5, classification: 'Padrão' };
      return {
        ...JSON.parse(JSON.stringify(p)),
        stockQty: meta.stockQty,
        minStock: meta.minStock,
        classification: meta.classification,
        updatedAt: now,
        updatedBy: {
          id: 'system',
          name: 'Sistema (Carga inicial MVP)',
          email: 'sistema@saborcriollo.app',
          role: 'admin'
        }
      };
    });
    safeWrite(KEYS.products, seeded);
  }

  if (!localStorage.getItem(KEYS.logs)) {
    const initialLogs = [
      {
        id: 'slog-seed-1',
        action: 'create',
        productId: 'tequenos-clasicos',
        productName: 'Tequeños Clássicos de Queijo',
        summary: 'Carga inicial: 28 un. × R$ 24,90 (Valor estoque: R$ 697,20)',
        reason: 'Inventário inicial do MVP',
        changes: {
          before: null,
          after: { price: 24.90, stockQty: 28, stockValue: 697.20, classification: 'Clássico' }
        },
        user: { id: 'usr-admin-1', name: 'Carlos Mendoza', email: 'admin@saborcriollo.app', role: 'admin' },
        at: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
      },
      {
        id: 'slog-seed-2',
        action: 'adjust',
        productId: 'energizantes',
        productName: 'Energizantes Gelados',
        summary: 'Qtd: 10 → 4 (-6) | Valor estoque: R$ 55,60 (abaixo do mínimo: 8)',
        reason: 'Saída manual para evento',
        changes: {
          before: { price: 13.90, stockQty: 10, stockValue: 139.00, classification: 'Gelado' },
          after: { price: 13.90, stockQty: 4, stockValue: 55.60, classification: 'Gelado' }
        },
        user: { id: 'usr-admin-1', name: 'Carlos Mendoza', email: 'admin@saborcriollo.app', role: 'admin' },
        at: new Date(Date.now() - 3 * 3600 * 1000).toISOString()
      }
    ];
    safeWrite(KEYS.logs, initialLogs);
  }
}

export function getStockProducts() {
  ensureStockSeeded();
  return safeRead(KEYS.products, []);
}

export function getStockProductById(id) {
  return getStockProducts().find((p) => p.id === id) || null;
}

export function getStockLogs() {
  ensureStockSeeded();
  return safeRead(KEYS.logs, []);
}

function appendStockLog({ action, productId, productName, summary, reason = '', changes = null, actor }) {
  const logs = getStockLogs();
  const entry = {
    id: `slog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    productId,
    productName,
    summary,
    reason: String(reason || '').trim(),
    changes,
    user: buildUserStamp(actor),
    at: new Date().toISOString()
  };
  logs.unshift(entry);
  safeWrite(KEYS.logs, logs.slice(0, 150));

  const actionLabel = {
    create: 'Cadastrou produto',
    update: 'Editou produto',
    adjust: 'Ajustou estoque',
    delete: 'Removeu produto',
    sale: 'Baixa por pedido'
  }[action] || 'Estoque';
  logAudit(`${actionLabel}: ${productName} — ${entry.user.name}`, action === 'sale' ? 'order' : 'admin');
  return entry;
}

export function getStockSummary() {
  const items = getStockProducts();
  let totalUnits = 0;
  let totalValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  items.forEach((p) => {
    const qty = Math.max(0, Number(p.stockQty) || 0);
    const price = Math.max(0, Number(p.price) || 0);
    const min = Math.max(0, Number(p.minStock) || 0);
    totalUnits += qty;
    totalValue += qty * price;
    if (qty === 0) outOfStockCount += 1;
    else if (qty <= min) lowStockCount += 1;
  });

  return {
    totalSkus: items.length,
    totalUnits,
    totalValue,
    lowStockCount,
    outOfStockCount
  };
}

function buildLocalizedField(val, fallback = '') {
  if (val && typeof val === 'object') {
    const base = String(val.pt || val.es || val.en || fallback).trim();
    return {
      pt: String(val.pt || base).trim(),
      es: String(val.es || base).trim(),
      en: String(val.en || base).trim()
    };
  }
  const s = String(val || fallback).trim();
  return { pt: s, es: s, en: s };
}

function buildTagsField(rawTags) {
  const parse = (s) => String(s || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const arr = Array.isArray(rawTags) ? rawTags : parse(rawTags);
  return { pt: arr, es: arr, en: arr };
}

export function createStockProduct(payload, actor) {
  if (!assertAdmin(actor)) return { ok: false, error: 'stockErrAdminOnly' };

  const namePt = String(payload.namePt || '').trim();
  const price = Number(payload.price);
  const stockQty = Math.max(0, Math.floor(Number(payload.stockQty) || 0));
  const minStock = Math.max(0, Math.floor(Number(payload.minStock) || 0));

  if (!namePt) return { ok: false, error: 'stockErrNameRequired' };
  if (Number.isNaN(price) || price < 0) return { ok: false, error: 'stockErrPriceInvalid' };

  const products = getStockProducts();
  const id = `prod-${Date.now()}`;
  const unitText = String(payload.unit || '1 unidade').trim();
  const shortText = String(payload.shortDesc || `${namePt} disponível no cardápio.`).trim();
  const fullText = String(payload.fullDesc || shortText).trim();
  const classification = String(payload.classification || 'Clássico').trim();
  const image = sanitizeImageUrl(payload.image, './assets/images/hero-spread.jpg');

  const newProduct = {
    id,
    category: payload.category || 'savory',
    classification,
    featured: Boolean(payload.featured),
    badge: payload.badgeText
      ? { key: payload.badgeStyle || 'fresh', pt: payload.badgeText, es: payload.badgeText, en: payload.badgeText }
      : null,
    image,
    price,
    stockQty,
    minStock,
    unit: buildLocalizedField(unitText),
    name: buildLocalizedField({ pt: namePt, es: payload.nameEs, en: payload.nameEn }),
    shortDesc: buildLocalizedField(shortText),
    fullDesc: buildLocalizedField(fullText),
    tags: buildTagsField(payload.tags),
    options: [
      { id: 'padrao', label: buildLocalizedField(unitText || 'Padrão'), delta: 0 }
    ],
    updatedAt: new Date().toISOString(),
    updatedBy: buildUserStamp(actor)
  };

  products.unshift(newProduct);
  try {
    safeWrite(KEYS.products, products);
  } catch {
    return { ok: false, error: 'stockErrStorageFull' };
  }

  const stockValue = price * stockQty;
  appendStockLog({
    action: 'create',
    productId: newProduct.id,
    productName: newProduct.name.pt,
    summary: `Qtd: ${stockQty} un. | Preço: ${fmtMoney(price)} | Classif.: ${classification} | Valor estoque: ${fmtMoney(stockValue)}`,
    reason: payload.reason || 'Cadastro de novo produto',
    changes: {
      before: null,
      after: { price, stockQty, stockValue, category: newProduct.category, classification }
    },
    actor
  });

  return { ok: true, product: newProduct };
}

export function updateStockProduct(id, payload, actor) {
  if (!assertAdmin(actor)) return { ok: false, error: 'stockErrAdminOnly' };

  const products = getStockProducts();
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) return { ok: false, error: 'NOT_FOUND' };

  const prev = products[idx];
  const price = Number(payload.price);
  const stockQty = Math.max(0, Math.floor(Number(payload.stockQty) || 0));
  const minStock = Math.max(0, Math.floor(Number(payload.minStock) || 0));
  const namePt = String(payload.namePt || prev.name.pt).trim();
  const classification = String(payload.classification || prev.classification || 'Padrão').trim();

  if (!namePt) return { ok: false, error: 'stockErrNameRequired' };
  if (Number.isNaN(price) || price < 0) return { ok: false, error: 'stockErrPriceInvalid' };

  const beforeSnap = {
    price: prev.price,
    stockQty: prev.stockQty,
    stockValue: prev.price * prev.stockQty,
    category: prev.category,
    classification: prev.classification || 'Padrão'
  };

  const next = {
    ...prev,
    category: payload.category || prev.category,
    classification,
    featured: payload.featured !== undefined ? Boolean(payload.featured) : prev.featured,
    image: sanitizeImageUrl(payload.image || prev.image, prev.image),
    price,
    stockQty,
    minStock,
    name: {
      pt: namePt,
      es: String(payload.nameEs || (namePt !== prev.name.pt ? namePt : prev.name.es)).trim(),
      en: String(payload.nameEn || (namePt !== prev.name.pt ? namePt : prev.name.en)).trim()
    },
    unit: payload.unit !== undefined
      ? buildLocalizedField(payload.unit)
      : prev.unit,
    shortDesc: payload.shortDesc !== undefined && String(payload.shortDesc).trim()
      ? { ...prev.shortDesc, pt: String(payload.shortDesc).trim() }
      : prev.shortDesc,
    fullDesc: payload.fullDesc !== undefined && String(payload.fullDesc).trim()
      ? { ...prev.fullDesc, pt: String(payload.fullDesc).trim() }
      : prev.fullDesc,
    tags: payload.tags !== undefined ? buildTagsField(payload.tags) : prev.tags,
    badge: payload.badgeText !== undefined
      ? (String(payload.badgeText).trim()
        ? { key: payload.badgeStyle || 'fresh', pt: String(payload.badgeText).trim(), es: String(payload.badgeText).trim(), en: String(payload.badgeText).trim() }
        : null)
      : prev.badge,
    updatedAt: new Date().toISOString(),
    updatedBy: buildUserStamp(actor)
  };

  products[idx] = next;
  try {
    safeWrite(KEYS.products, products);
  } catch {
    return { ok: false, error: 'stockErrStorageFull' };
  }

  const afterSnap = {
    price: next.price,
    stockQty: next.stockQty,
    stockValue: next.price * next.stockQty,
    category: next.category,
    classification: next.classification
  };

  const diffs = [];
  if (prev.name.pt !== next.name.pt) diffs.push(`Nome: ${prev.name.pt} → ${next.name.pt}`);
  if (beforeSnap.price !== afterSnap.price) diffs.push(`Preço: ${fmtMoney(beforeSnap.price)} → ${fmtMoney(afterSnap.price)}`);
  if (beforeSnap.stockQty !== afterSnap.stockQty) diffs.push(`Qtd: ${beforeSnap.stockQty} → ${afterSnap.stockQty}`);
  if (beforeSnap.classification !== afterSnap.classification) diffs.push(`Classif.: ${beforeSnap.classification} → ${afterSnap.classification}`);
  if (beforeSnap.category !== afterSnap.category) diffs.push(`Cat.: ${beforeSnap.category} → ${afterSnap.category}`);
  if (prev.image !== next.image) diffs.push('Foto atualizada');
  diffs.push(`Valor estoque: ${fmtMoney(afterSnap.stockValue)}`);

  appendStockLog({
    action: 'update',
    productId: next.id,
    productName: next.name.pt,
    summary: diffs.join(' | '),
    reason: payload.reason || 'Atualização cadastral / popup',
    changes: { before: beforeSnap, after: afterSnap },
    actor
  });

  return { ok: true, product: next };
}

export function adjustStockQuantity(id, delta, reason, actor) {
  if (!assertAdmin(actor)) return { ok: false, error: 'stockErrAdminOnly' };

  const products = getStockProducts();
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) return { ok: false, error: 'NOT_FOUND' };

  const prev = products[idx];
  const oldQty = Math.max(0, Number(prev.stockQty) || 0);
  const newQty = Math.max(0, oldQty + Math.trunc(Number(delta) || 0));
  const actualDelta = newQty - oldQty;
  if (actualDelta === 0) return { ok: true, product: prev };

  const updated = {
    ...prev,
    stockQty: newQty,
    updatedAt: new Date().toISOString(),
    updatedBy: buildUserStamp(actor)
  };
  products[idx] = updated;
  safeWrite(KEYS.products, products);

  const sign = actualDelta > 0 ? `+${actualDelta}` : `${actualDelta}`;
  appendStockLog({
    action: 'adjust',
    productId: updated.id,
    productName: updated.name.pt,
    summary: `Qtd: ${oldQty} → ${newQty} (${sign}) | Valor estoque: ${fmtMoney(newQty * updated.price)}`,
    reason: reason || (actualDelta > 0 ? 'Entrada de estoque' : 'Saída manual'),
    changes: {
      before: { stockQty: oldQty, stockValue: oldQty * updated.price, price: updated.price },
      after: { stockQty: newQty, stockValue: newQty * updated.price, price: updated.price }
    },
    actor
  });

  return { ok: true, product: updated };
}

export function deleteStockProduct(id, actor) {
  if (!assertAdmin(actor)) return { ok: false, error: 'stockErrAdminOnly' };

  const products = getStockProducts();
  const target = products.find((p) => p.id === id);
  if (!target) return { ok: false, error: 'NOT_FOUND' };

  safeWrite(KEYS.products, products.filter((p) => p.id !== id));

  appendStockLog({
    action: 'delete',
    productId: target.id,
    productName: target.name.pt,
    summary: `Removido (tinha ${target.stockQty} un. × ${fmtMoney(target.price)} = ${fmtMoney(target.stockQty * target.price)})`,
    reason: 'Exclusão pelo administrador',
    changes: {
      before: { price: target.price, stockQty: target.stockQty, stockValue: target.price * target.stockQty },
      after: null
    },
    actor
  });

  return { ok: true };
}

export function decrementStockForOrder(cartItems, orderCode, customerActor) {
  const products = getStockProducts();
  let changed = false;

  cartItems.forEach((item) => {
    const idx = products.findIndex((p) => p.id === item.productId);
    if (idx === -1) return;
    const prev = products[idx];
    const oldQty = Math.max(0, Number(prev.stockQty) || 0);
    const qtyToSub = Math.max(0, Number(item.qty) || 0);
    const newQty = Math.max(0, oldQty - qtyToSub);
    if (newQty === oldQty) return;
    products[idx] = {
      ...prev,
      stockQty: newQty,
      updatedAt: new Date().toISOString()
    };
    changed = true;
    appendStockLog({
      action: 'sale',
      productId: prev.id,
      productName: prev.name.pt,
      summary: `Pedido ${orderCode}: ${oldQty} → ${newQty} (-${oldQty - newQty}) | Valor estoque: ${fmtMoney(newQty * prev.price)}`,
      reason: `Venda ${orderCode}`,
      changes: {
        before: { stockQty: oldQty, stockValue: oldQty * prev.price },
        after: { stockQty: newQty, stockValue: newQty * prev.price }
      },
      actor: customerActor
    });
  });

  if (changed) safeWrite(KEYS.products, products);
}

export function exportStockCsv() {
  const products = getStockProducts();
  const header = ['id', 'name_pt', 'category', 'classification', 'unit_price', 'stock_qty', 'min_stock', 'stock_value', 'updated_at', 'updated_by'];
  const rows = products.map((p) => [
    p.id,
    p.name.pt,
    p.category,
    p.classification || '',
    Number(p.price).toFixed(2),
    p.stockQty,
    p.minStock,
    (Number(p.price) * Number(p.stockQty)).toFixed(2),
    p.updatedAt || '',
    p.updatedBy ? `${p.updatedBy.name} <${p.updatedBy.email}>` : ''
  ].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
  downloadCsv(`sabor-criollo-estoque-${new Date().toISOString().slice(0, 10)}.csv`, [header.join(','), ...rows].join('\n'));
}

export function exportStockLogsCsv() {
  const logs = getStockLogs();
  const header = ['date_time', 'action', 'product_id', 'product_name', 'summary', 'reason', 'user_name', 'user_email', 'user_role'];
  const rows = logs.map((l) => [
    l.at,
    l.action,
    l.productId,
    l.productName,
    l.summary,
    l.reason || '',
    l.user?.name || '',
    l.user?.email || '',
    l.user?.role || ''
  ].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
  downloadCsv(`sabor-criollo-log-estoque-${new Date().toISOString().slice(0, 10)}.csv`, [header.join(','), ...rows].join('\n'));
}

function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
