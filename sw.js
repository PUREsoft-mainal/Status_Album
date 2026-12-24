const CACHE_NAME = 'the-honor-album-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/theme.css',
  './js/db.js',
  './js/stickers.js',
  './js/editor.js',
  './js/audio-video.js',
  './js/app.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request))
  );
});
