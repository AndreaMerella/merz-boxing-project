const CACHE_NAME = 'merz-v1';
const ASSETS = [
  '/site/index.html',
  '/game/index.html',
  '/game/css/style.css',
  '/game/js/input.js',
  '/game/js/audio.js',
  '/game/js/characters.js',
  '/game/js/particles.js',
  '/game/js/fighter.js',
  '/game/js/ai.js',
  '/game/js/stage.js',
  '/game/js/stageprops.js',
  '/game/js/hud.js',
  '/game/js/sprites.js',
  '/game/js/renderer.js',
  '/game/js/engine.js',
  '/game/js/main.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  // Network-first for HTML, cache-first for assets
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() => caches.match(e.request))
    );
  } else {
    e.respondWith(
      caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        return resp;
      }))
    );
  }
});
