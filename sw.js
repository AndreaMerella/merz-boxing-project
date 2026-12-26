// Paths are relative to this file, so it works on a domain root and in a subfolder (GitHub Pages).
const CACHE_NAME = 'merz-v4';
const ASSETS = [
  'game/index.html',
  'game/css/style.css',
  'game/js/input.js',
  'game/js/audio.js',
  'game/js/characters.js',
  'game/js/particles.js',
  'game/js/fighter.js',
  'game/js/ai.js',
  'game/js/stage.js',
  'game/js/stageprops.js',
  'game/js/hud.js',
  'game/js/sprites.js',
  'game/js/renderer.js',
  'game/js/show.js',
  'game/js/engine.js',
  'game/js/touch.js',
  'game/js/install.js',
  'game/js/main.js',
  'game/assets/sprites/boxer.webp',
  'game/assets/sprites/baker.webp',
  'game/assets/sprites/maranza.webp',
  'game/assets/sprites/lawyer.webp',
  'game/assets/sprites/ultras.webp',
  'game/assets/sprites/harbour.webp',
  'game/assets/sprites/boss.webp'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('merz-') && k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// Pages and code: newest version first, saved copy when offline. That way updates reach installed apps.
// Images: saved copy first, refreshed in the background.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const save = (resp) => {
    if (resp.ok && resp.status === 200) { const copy = resp.clone(); e.waitUntil(caches.open(CACHE_NAME).then(c => c.put(e.request, copy))); }
    return resp;
  };
  const isImage = /\.(png|jpe?g|webp|svg)$/i.test(url.pathname);
  if (isImage) {
    e.respondWith(caches.match(e.request).then(hit => {
      const fresh = fetch(e.request).then(save);
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh;
    }));
  } else {
    e.respondWith(fetch(e.request).then(save).catch(() => caches.match(e.request)));
  }
});
