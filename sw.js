// Service worker: guarda o app no iPhone para abrir sem internet.
const VERSION = 'nook-v0.1.7';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/fonts.css',
  'js/app.js', 'js/config.js', 'js/db.js', 'js/logic.js',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/CormorantGaramond-italic-500-latin.woff2', 'fonts/CormorantGaramond-normal-500-latin.woff2', 'fonts/CormorantGaramond-normal-600-latin.woff2',
  'fonts/NunitoSans-normal-400-latin.woff2', 'fonts/NunitoSans-normal-600-latin.woff2', 'fonts/NunitoSans-normal-700-latin.woff2', 'fonts/NunitoSans-normal-800-latin.woff2'
];
const COVERS = 'nook-covers';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== COVERS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Arquivos do próprio app: primeiro o que está guardado; atualiza em segundo plano.
  if (url.origin === location.origin) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('index.html') : null);
      const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || new Response('Sem internet', { status: 503 });
    }));
    return;
  }

  // Capas (Open Library e Google Books): guarda as que já apareceram, para ver sem internet.
  if (url.hostname === 'covers.openlibrary.org' || url.hostname.endsWith('archive.org') || url.hostname === 'books.google.com' || url.hostname.endsWith('books.googleusercontent.com')) {
    e.respondWith(caches.open(COVERS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }
      catch { return new Response('', { status: 504 }); }
    }));
  }
  // Buscas (Open Library e Google Books): sempre pela internet (o app avisa quando não há).
});
