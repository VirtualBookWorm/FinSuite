/**
 * FinSuite — Service Worker for Offline PWA Support
 */
const CACHE_NAME = 'finsuite-v3';

const APP_ASSETS = [
  './',
  './manifest.json',
  './apple-touch-icon.png',
  './icon-512.png',
  './css/styles.css',
  './js/utils.js',
  './js/sip.js',
  './js/loan.js',
  './js/split.js',
  './js/app.js'
];

// Helper: Safari rejects cached responses with response.redirected === true
async function cleanResponse(response) {
  if (!response || !response.redirected) return response;
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
}

// Install: pre-cache local app shell (stripping any Cloudflare redirects)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of APP_ASSETS) {
        try {
          const res = await fetch(url, { redirect: 'follow' });
          if (res && res.ok) {
            await cache.put(url, await cleanResponse(res));
          }
        } catch (_) {}
      }
    })
  );
  self.skipWaiting();
});

// Activate: remove old caches (including finsuite-v1)
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: cache-first with network fallback, never serving redirected responses
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Handle page navigations safely to avoid Safari's redirection error
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(async (response) => {
          if (response && response.ok) {
            const clean = await cleanResponse(response);
            const cache = await caches.open(CACHE_NAME);
            cache.put('./', clean.clone());
            return clean;
          }
          return response;
        })
        .catch(() => caches.match('./'))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then(async (response) => {
          if (!response || response.status !== 200) return response;
          const clean = await cleanResponse(response);
          const responseClone = clean.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          return clean;
        })
        .catch(() => caches.match('./'));
    })
  );
});