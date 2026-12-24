/* eslint-disable no-restricted-globals */
// Bubble Shooter – Ultimate Pop Adventure
// GitHub Pages (/bubble-shooter/) Offline Service Worker

const BASE_PATH = '/bubble-shooter/';
const CACHE_VERSION = '__CACHE_VERSION__';
const CACHE_NAME = 'bubble-shooter-cache-' + CACHE_VERSION;

// Injected at build time by vite.config.ts offlineAssetManifest()
const PRECACHE_MANIFEST = /* __PRECACHE_MANIFEST__ */ [
  '/bubble-shooter/',
  '/bubble-shooter/index.html',
  '/bubble-shooter/offline.html',
  '/bubble-shooter/manifest.json',
  '/bubble-shooter/icon-192.png',
  '/bubble-shooter/icon-512.png',
  '/bubble-shooter/icon-maskable-512.png',
  '/bubble-shooter/apple-touch-icon.png',
  '/bubble-shooter/favicon.png',
  '/bubble-shooter/favicon.ico',
  '/bubble-shooter/icon.svg',
];

function resolveAssetUrl(assetPath) {
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
    return assetPath;
  }
  if (assetPath.startsWith('/')) {
    return new URL(assetPath, self.location.origin).href;
  }
  return new URL(assetPath, self.registration.scope).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const uniqueUrls = Array.from(new Set(PRECACHE_MANIFEST.map(resolveAssetUrl)));
      await Promise.allSettled(
        uniqueUrls.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' });
            if (response && response.ok) {
              await cache.put(url, response);
            }
          } catch {
            // Skip unreachable entries gracefully so install completes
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

  // Only handle same-origin requests within our scope
  if (reqUrl.origin !== self.location.origin) return;

  const indexUrl = resolveAssetUrl(BASE_PATH + 'index.html');
  const rootUrl = resolveAssetUrl(BASE_PATH);
  const offlineUrl = resolveAssetUrl(BASE_PATH + 'offline.html');

  // Navigation requests: network-first for fresh HTML updates, fallback to cached app or offline page
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            cache.put(indexUrl, networkResponse.clone()).catch(() => {});
            return networkResponse;
          }
        } catch {
          // Offline — serve cached game immediately
        }
        const cachedIndex =
          (await cache.match(request, { ignoreSearch: true })) ||
          (await cache.match(indexUrl)) ||
          (await cache.match(rootUrl));
        if (cachedIndex) return cachedIndex;

        const offlinePage = await cache.match(offlineUrl);
        if (offlinePage) return offlinePage;

        return new Response('Offline – please reconnect once to finish caching the game.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })()
    );
    return;
  }

  // Static assets: cache-first from active versioned cache, update on miss
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;

      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
          cache.put(request, networkResponse.clone()).catch(() => {});
        }
        return networkResponse;
      } catch {
        const accept = request.headers.get('accept') || '';
        if (accept.includes('text/html')) {
          const fallback = await cache.match(offlineUrl);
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
