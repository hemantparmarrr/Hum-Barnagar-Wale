const CACHE_NAME = 'hum-barnagar-wale-pwa-v15';
const NOTIFICATION_SOUND_URL = '/assets/aistudio/mixkit-correct-answer-reward-952_5e040553.wav';

// Core PWA shell & icons precached individually so one transient failure never breaks SW install
const CORE_SHELL_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/emblem-256.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_SHELL_ASSETS.map((assetUrl) =>
          cache.add(assetUrl).catch(() => {
            // Ignore single-asset failure so SW installation still succeeds cleanly
          })
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
            return Promise.resolve();
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin requests (except Google Fonts), API calls, SSE streams, SW script, or Vite dev modules
  const isGoogleFont =
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

  if (
    (url.origin !== self.location.origin && !isGoogleFont) ||
    url.pathname.startsWith('/api/') ||
    url.pathname === '/sw.js' ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  // 1. Navigation requests (HTML pages & start_url): safe Network-First with plain fetch(event.request)
  if (event.request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(event.request, copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME).catch(() => null);
          if (cache) {
            const exact = await cache.match(event.request);
            if (exact) return exact;
            const rootFallback = await cache.match('/');
            if (rootFallback) return rootFallback;
          }
          return new Response(
            '<!doctype html><html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>हम बड़नगर वाले — ऑफ़लाइन</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:40px;background:#f8fafc;color:#0f172a"><h2>इंटरनेट कनेक्शन उपलब्ध नहीं है</h2><p>कृपया नेटवर्क चालू करें और पेज रीफ्रेश करें।</p></body></html>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        })
    );
    return;
  }

  // 2. Web App Manifest: always fetch fresh from network, fallback to cache if offline
  if (url.pathname === '/manifest.webmanifest' || url.pathname === '/manifest.json') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(event.request, copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // 3. Cache-First for immutable hashed assets, PWA icons, and Google Fonts
  const isCacheFirstAsset =
    isGoogleFont ||
    url.pathname.startsWith('/assets/') ||
    url.pathname === '/pwa-192x192.png' ||
    url.pathname === '/pwa-512x512.png' ||
    url.pathname === '/pwa-maskable-512x512.png' ||
    url.pathname === '/apple-touch-icon.png' ||
    url.pathname === '/emblem-256.png' ||
    url.pathname === '/icon.svg';

  if (isCacheFirstAsset) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: !url.pathname.startsWith('/assets/') }).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && (response.ok || response.type === 'opaque')) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(event.request, copy))
              .catch(() => {});
          }
          return response;
        });
      })
    );
    return;
  }

  // 4. Network-First fallback to cache for other same-origin static files
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, copy))
            .catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'CLEAR_ALL_CACHES') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
    return;
  }

  if (data.type !== 'SHOW_MOBILE_NOTIFICATION') return;

  const title = data.title || 'हम बड़नगर वाले — नई सूचना';
  const options = {
    body: data.body || '',
    icon: data.icon || '/pwa-192x192.png',
    badge: data.badge || '/pwa-192x192.png',
    sound: NOTIFICATION_SOUND_URL,
    tag: data.tag || `bn-notif-${Date.now()}`,
    renotify: true,
    requireInteraction: false,
    silent: false,
    vibrate: [200, 100, 200, 100, 300],
    data: {
      url: data.url || '/',
      referenceTab: data.referenceTab || '',
      referenceId: data.referenceId || '',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  const referenceTab = (event.notification.data && event.notification.data.referenceTab) || '';
  const referenceId = (event.notification.data && event.notification.data.referenceId) || '';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({
            type: 'NOTIFICATION_CLICKED',
            url: targetUrl,
            referenceTab,
            referenceId,
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
