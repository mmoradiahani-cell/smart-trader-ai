'use strict';

const CACHE_NAME = 'smart-trader-ai-v4-readable';
const CACHE_PREFIX = 'smart-trader-ai-';
const APP_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // نصب Service Worker حتی اگر یکی از آیکون‌ها در دسترس نباشد، متوقف نمی‌شود.
    await Promise.allSettled(APP_ASSETS.map((asset) => cache.add(asset)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  // درخواست API عمومی TSETMC از Service Worker عبور داده یا کش نمی‌شود.
  if (requestUrl.origin !== self.location.origin) return;

  // صفحه اصلی همیشه ابتدا از شبکه خوانده می‌شود تا انتشار جدید پنهان نماند.
  if (request.mode === 'navigate' || requestUrl.pathname.endsWith('/index.html')) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        const cached = await caches.match(request);
        return cached || caches.match('./index.html');
      }
    })());
    return;
  }

  // فایل‌های ثابت از کش خوانده می‌شوند؛ در صورت نبودن نسخه کش‌شده، شبکه استفاده می‌شود.
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
