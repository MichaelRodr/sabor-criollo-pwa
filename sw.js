const CACHE_NAME = 'sabor-criollo-v9';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './css/auth-admin.css',
  './js/i18n.js',
  './js/auth-i18n.js',
  './js/stock-i18n.js',
  './js/firebase-config.js',
  './js/auth-store.js',
  './js/stock-store.js',
  './js/stock-ui.js',
  './js/auth-ui.js',
  './js/products.js',
  './js/app.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/images/hero-spread.jpg',
  './assets/images/tequenos.jpg',
  './assets/images/tequenos-fiesta.jpg',
  './assets/images/cachitos.jpg',
  './assets/images/cachitos-plato.jpg',
  './assets/images/tres-leches.jpg',
  './assets/images/quesillo.jpg',
  './assets/images/marquesa.jpg',
  './assets/images/sodas-cans.jpg',
  './assets/images/sodas-litro.svg',
  './assets/images/papelon-limon.jpg',
  './assets/images/sucos-tropicais.svg',
  './assets/images/energizantes.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isCodeOrDoc =
    request.mode === 'navigate' ||
    /\.(html|js|css|webmanifest)$/i.test(url.pathname);

  if (isSameOrigin && isCodeOrDoc) {
    // Network-first so upgrades never render stale HTML with mismatched JS/i18n keys
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  // Cache-first for static media/images/icons
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
