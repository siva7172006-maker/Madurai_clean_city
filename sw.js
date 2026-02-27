const CACHE_NAME = 'madurai-clean-v1';
const ASSETS_TO_CACHE = [
  '/index.html',
  '/report.html',
  '/dashboard.html',
  '/styles.css',
  '/app.js',
  '/citizen.js',
  '/admin.js',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // In a real app we'd fetch all assets, 
      // here we use a simple approach to avoid failing the whole cache
      // if one file is missing during dev.
      console.log('Opened cache');
      return cache.addAll(ASSETS_TO_CACHE).catch(err => console.log('Some assets missing, continuing...', err));
    })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // Return cached response if found, else fetch from network
      return response || fetch(event.request);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
