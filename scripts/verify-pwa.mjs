#!/usr/bin/env node
/**
 * Sabor Criollo — PWA verification suite (zero dependencies).
 *
 * Run locally or in CI:  node scripts/verify-pwa.mjs
 * Exits with code 1 if any check fails.
 *
 * Checks:
 *  1. i18n key parity (pt/es/en) for TRANSLATIONS, AUTH_TRANSLATIONS, STOCK_TRANSLATIONS.
 *  2. Every data-i18n* key used in index.html exists in the merged dictionaries.
 *  3. sw.js: CACHE_NAME format and every CORE_ASSETS entry exists on disk.
 *  4. js/sanitize.js unit tests (escapeHtml, sanitizeImageUrl).
 *  5. Cart stock-cap math (mirrors getProductCartQty/addToCart/updateCartItemQty in js/app.js).
 *  6. firebase.json hosting hygiene (ignore list + security headers) and manifest validity.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => join(ROOT, p);
const load = (p) => import(pathToFileURL(rel(p)).href);

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function section(title) {
  console.log(`\n▶ ${title}`);
}

const LANGS = ['pt', 'es', 'en'];

// ---------------------------------------------------------------------------
// 1. i18n parity
// ---------------------------------------------------------------------------
section('i18n key parity (pt/es/en)');

const { AUTH_TRANSLATIONS } = await load('js/auth-i18n.js');
const { STOCK_TRANSLATIONS } = await load('js/stock-i18n.js');
const { TRANSLATIONS } = await load('js/i18n.js'); // merged (base + auth + stock)

function checkParity(label, dict) {
  for (const lang of LANGS) {
    check(`${label}: language "${lang}" present`, dict && typeof dict[lang] === 'object');
  }
  const all = new Set(LANGS.flatMap((l) => Object.keys(dict?.[l] ?? {})));
  for (const lang of LANGS) {
    const keys = new Set(Object.keys(dict?.[lang] ?? {}));
    const missing = [...all].filter((k) => !keys.has(k));
    check(
      `${label}: "${lang}" has all ${all.size} keys`,
      missing.length === 0,
      missing.length ? `missing: ${missing.slice(0, 15).join(', ')}${missing.length > 15 ? ' …' : ''}` : ''
    );
    const empty = [...keys].filter((k) => typeof dict[lang][k] !== 'string' || dict[lang][k].trim() === '');
    check(`${label}: "${lang}" has no empty values`, empty.length === 0, empty.length ? `empty: ${empty.join(', ')}` : '');
  }
}

checkParity('AUTH_TRANSLATIONS', AUTH_TRANSLATIONS);
checkParity('STOCK_TRANSLATIONS', STOCK_TRANSLATIONS);
checkParity('TRANSLATIONS (merged)', TRANSLATIONS);

// ---------------------------------------------------------------------------
// 2. index.html data-i18n keys exist
// ---------------------------------------------------------------------------
section('index.html i18n references');

const indexHtml = readFileSync(rel('index.html'), 'utf8');
const usedKeys = new Set(
  [...indexHtml.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map((m) => m[1])
);
const unknown = [...usedKeys].filter((k) => !(k in TRANSLATIONS.pt));
check(
  `all ${usedKeys.size} data-i18n keys in index.html exist in dictionaries`,
  unknown.length === 0,
  unknown.length ? `unknown: ${unknown.join(', ')}` : ''
);

// ---------------------------------------------------------------------------
// 3. Service worker precache
// ---------------------------------------------------------------------------
section('Service worker (sw.js)');

const sw = readFileSync(rel('sw.js'), 'utf8');
const cacheName = sw.match(/CACHE_NAME\s*=\s*['"]([^'"]+)['"]/)?.[1];
check('CACHE_NAME matches sabor-criollo-v<N>', /^sabor-criollo-v\d+$/.test(cacheName ?? ''), `found: ${cacheName}`);

const coreBlock = sw.match(/CORE_ASSETS\s*=\s*\[([\s\S]*?)\]/)?.[1] ?? '';
const coreAssets = [...coreBlock.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
check('CORE_ASSETS is not empty', coreAssets.length > 0, `found ${coreAssets.length}`);
check('CORE_ASSETS has no duplicates', new Set(coreAssets).size === coreAssets.length);

const missingAssets = coreAssets.filter((asset) => {
  const clean = asset.replace(/^\.\//, '').replace(/^\//, '');
  return !existsSync(rel(clean === '' ? 'index.html' : clean));
});
check(
  `all ${coreAssets.length} CORE_ASSETS exist on disk`,
  missingAssets.length === 0,
  missingAssets.length ? `missing: ${missingAssets.join(', ')}` : ''
);

// Every local JS module referenced by index.html should be precached.
const localScripts = [...indexHtml.matchAll(/<script[^>]+src="(\.?\/?js\/[^"]+)"/g)].map((m) =>
  `./${m[1].replace(/^\.?\//, '')}`
);
const notCached = localScripts.filter((s) => !coreAssets.includes(s));
check('scripts loaded by index.html are precached', notCached.length === 0, notCached.join(', '));

// ---------------------------------------------------------------------------
// 4. sanitize.js
// ---------------------------------------------------------------------------
section('js/sanitize.js');

const { escapeHtml, sanitizeImageUrl } = await load('js/sanitize.js');
const FALLBACK = './assets/images/hero-spread.jpg';

check('escapeHtml escapes & < > " \'', escapeHtml(`&<>"'`) === '&amp;&lt;&gt;&quot;&#39;', escapeHtml(`&<>"'`));
check('escapeHtml neutralises <script>', !escapeHtml('<script>alert(1)</script>').includes('<'));
check('escapeHtml handles null/undefined', typeof escapeHtml(undefined) === 'string' && typeof escapeHtml(null) === 'string');
check('escapeHtml keeps plain text', escapeHtml('Tequeños 10 un.') === 'Tequeños 10 un.');

const urlCases = [
  ['empty → fallback', '', FALLBACK],
  ['undefined → fallback', undefined, FALLBACK],
  ['relative assets/ → ./assets/', 'assets/images/tequenos.jpg', './assets/images/tequenos.jpg'],
  ['./assets kept', './assets/images/tequenos.jpg', './assets/images/tequenos.jpg'],
  ['path traversal → fallback', './assets/../../etc/passwd', FALLBACK],
  ['javascript: → fallback', 'javascript:alert(1)', FALLBACK],
  ['http: → fallback', 'http://example.com/a.jpg', FALLBACK],
  ['svg data URL → fallback', 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', FALLBACK],
  ['https kept', 'https://example.com/a.jpg', 'https://example.com/a.jpg'],
  ['png data URL kept', 'data:image/png;base64,iVBORw0KGgo=', 'data:image/png;base64,iVBORw0KGgo='],
  ['jpeg data URL kept', 'data:image/jpeg;base64,/9j/4AAQ', 'data:image/jpeg;base64,/9j/4AAQ']
];
for (const [name, input, expected] of urlCases) {
  const got = sanitizeImageUrl(input);
  check(`sanitizeImageUrl: ${name}`, got === expected, `got ${JSON.stringify(got)}`);
}
check('sanitizeImageUrl: custom fallback honoured', sanitizeImageUrl('javascript:x', './x.jpg') === './x.jpg');

// ---------------------------------------------------------------------------
// 5. Stock cap math (mirror of js/app.js — app.js touches the DOM on import)
// ---------------------------------------------------------------------------
section('Cart stock cap (mirror of js/app.js)');

function makeCart(products) {
  const cart = [];
  const byId = (id) => products.find((p) => p.id === id);
  const productQty = (id) => cart.filter((i) => i.productId === id).reduce((s, i) => s + (Number(i.qty) || 0), 0);
  const maxOf = (p) => Math.max(0, Number(p.stockQty ?? 10));
  return {
    cart,
    productQty,
    add(productId, optionId, qty = 1) {
      const p = byId(productId);
      if (!p) return 'no-product';
      const max = maxOf(p);
      const remaining = max - productQty(productId);
      if (max === 0) return 'out-of-stock';
      if (remaining <= 0) return 'limit';
      const addQty = Math.min(Math.max(1, Number(qty) || 1), remaining);
      const existing = cart.find((i) => i.productId === productId && i.optionId === optionId);
      if (existing) existing.qty += addQty;
      else cart.push({ productId, optionId, qty: addQty });
      return addQty;
    },
    step(index, delta) {
      const item = cart[index];
      if (!item) return 'no-item';
      if (delta > 0) {
        const p = byId(item.productId);
        const max = p ? maxOf(p) : Infinity;
        if (productQty(item.productId) + delta > max) return 'limit';
      }
      item.qty += delta;
      if (item.qty <= 0) cart.splice(index, 1);
      return 'ok';
    }
  };
}

{
  const c = makeCart([
    { id: 'tequenos', stockQty: 5 },
    { id: 'agotado', stockQty: 0 },
    { id: 'legacy' } // no stockQty → default 10
  ]);
  check('add clamps qty to stock (8 → 5)', c.add('tequenos', 'queso', 8) === 5 && c.productQty('tequenos') === 5);
  check('add blocked when product limit reached across variants', c.add('tequenos', 'mixto', 1) === 'limit');
  check('stepper + blocked at limit', c.step(0, 1) === 'limit' && c.productQty('tequenos') === 5);
  check('stepper − allowed', c.step(0, -2) === 'ok' && c.productQty('tequenos') === 3);
  check('other variant clamps to remaining (5 → 2)', c.add('tequenos', 'mixto', 5) === 2 && c.productQty('tequenos') === 5);
  check('stockQty 0 blocks add', c.add('agotado', 'x', 1) === 'out-of-stock');
  check('missing stockQty defaults to 10', c.add('legacy', 'x', 50) === 10);
  check('stepper − to 0 removes item', (() => {
    const idx = c.cart.findIndex((i) => i.productId === 'legacy');
    c.step(idx, -10);
    return !c.cart.some((i) => i.productId === 'legacy');
  })());
}

// Guard: make sure app.js still implements the logic this mirror assumes.
const appJs = readFileSync(rel('js/app.js'), 'utf8');
check('app.js defines getProductCartQty', /function getProductCartQty\s*\(/.test(appJs));
check('app.js caps add with remaining stock', /Math\.min\(\s*Math\.max\(\s*1\s*,.*?,\s*remaining\s*\)/.test(appJs));
check('app.js stepper checks currentInCart + delta > maxAvail', /currentInCart\s*\+\s*delta\s*>\s*maxAvail/.test(appJs));

// ---------------------------------------------------------------------------
// 6. Hosting config + manifest
// ---------------------------------------------------------------------------
section('firebase.json / manifest.json');

const firebase = JSON.parse(readFileSync(rel('firebase.json'), 'utf8'));
const ignore = firebase.hosting?.ignore ?? [];
for (const pattern of ['.git/**', '.firebaserc', '*.log', 'docs/**', 'scripts/**', '**/node_modules/**']) {
  check(`hosting.ignore contains "${pattern}"`, ignore.includes(pattern));
}
const headerKeys = new Set(
  (firebase.hosting?.headers ?? []).flatMap((h) => (h.headers ?? []).map((x) => x.key.toLowerCase()))
);
for (const key of ['content-security-policy', 'strict-transport-security', 'x-content-type-options', 'referrer-policy']) {
  check(`security header "${key}" configured`, headerKeys.has(key));
}

const manifestPath = (indexHtml.match(/rel="manifest"\s+href="([^"]+)"/)?.[1] ?? '').replace(/^\.?\//, '');
check('index.html links a manifest', Boolean(manifestPath), manifestPath);
let manifest = null;
try {
  manifest = JSON.parse(readFileSync(rel(manifestPath), 'utf8'));
  check(`${manifestPath} is valid JSON`, true);
} catch (err) {
  check(`${manifestPath || 'manifest'} is valid JSON`, false, err.message);
}
if (manifest) {
  check('manifest has name/start_url/display', Boolean(manifest.name && manifest.start_url && manifest.display));
  const icons = manifest.icons ?? [];
  const missingIcons = icons.filter((i) => !existsSync(rel(i.src.replace(/^\.?\//, ''))));
  check(`manifest icons exist (${icons.length})`, icons.length > 0 && missingIcons.length === 0, missingIcons.map((i) => i.src).join(', '));
}

// ---------------------------------------------------------------------------
console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log('\nFailures:');
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
