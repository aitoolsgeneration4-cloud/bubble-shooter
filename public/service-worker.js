/* eslint-disable no-restricted-globals */
// Bubble Shooter – Ultimate Pop Adventure
// GitHub Pages & Subfolder-Safe Offline Service Worker

const CACHE_VERSION = '__CACHE_VERSION__';
const CACHE_NAME = 'bubble-shooter-cache-' + CACHE_VERSION;

// Replaced automatically at build time by vite.config.ts with every built asset path
const PRECACHE_ASSETS = /* __PRECACHE_ASSETS__ */ [
  './',
  './index.html',
  './offline.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon.png',
  './favicon.ico',
  './icon.svg',
];

function toAbsoluteUrl(relativePath) {
  return new URL(relativePath, self.registration.scope).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const uniqueUrls = Array.from(new Set(PRECACHE_ASSETS.map(toAbsoluteUrl)));
      await Promise.allSettled(
        uniqueUrls.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' });
            if (response && response.ok) {
              await cache.put(url, response);
            }
          } catch {
            // Skip unreachable entries gracefully so install still completes
          }
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('bubble-shooter-cache-') && key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let reqUrl;
  try {
    reqUrl = new URL(request.url);
  } catch {
    return;
  }

  // Only handle same-origin requests within our app origin
  if (reqUrl.origin !== self.location.origin) return;

  // Navigation requests (HTML page load / refresh / standalone app launch)
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            cache.put(toAbsoluteUrl('./index.html'), networkResponse.clone()).catch(() => {});
            return networkResponse;
          }
        } catch {
          // Offline — serve cached game immediately
        }
        const cachedIndex =
          (await cache.match(request, { ignoreSearch: true })) ||
          (await cache.match(toAbsoluteUrl('./index.html'))) ||
          (await cache.match(toAbsoluteUrl('./')));
        if (cachedIndex) return cachedIndex;

        const offlinePage = await cache.match(toAbsoluteUrl('./offline.html'));
        if (offlinePage) return offlinePage;

        return new Response('Offline – please reconnect once to finish caching the game.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })()
    );
    return;
  }

  // Static assets (JS, CSS, images, icons, JSON manifest, audio, fonts)
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) {
        return cached;
      }
      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
          cache.put(request, networkResponse.clone()).catch(() => {});
        }
        return networkResponse;
      } catch {
        // Return offline page for HTML fetches or 503 for missing uncached asset
        const accept = request.headers.get('accept') || '';
        if (accept.includes('text/html')) {
          const fallback = await cache.match(toAbsoluteUrl('./offline.html'));
          if (fallback) return fallback;
        }
        return new Response('Asset unavailable offline', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })()
  );
});
