// Peer Note web demo service worker: lets the Home Screen app open offline.
// Network first, so a new deploy shows up on the next launch; the cache is the fallback when offline.
// Avatar videos are left to the network: Safari streams them with range requests, which a plain cache can't answer.
'use strict';

const CACHE = 'peernote-v1';
const FILES = ["./", "index.html", "manifest.webmanifest", "assets/logo-spin.png", "assets/icon-64.png", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png"];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('.mp4')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') cache.put(request, response.clone());
      return response;
    } catch {
      return (await cache.match(request, { ignoreSearch: true }))
        || (request.mode === 'navigate' ? cache.match('index.html') : Response.error());
    }
  })());
});
