// Nerika service worker: fast cached navigation for public/customer pages.
const CACHE="nerika-shell-v2";
const SHELL=[
  "./", "index.html", "auth.css", "auth.js",
  "shop.html", "shop-gate.js", "style.css", "script.js", "config.js",
  "account.html", "account.js", "admin.html", "admin.js",
  "admin.css", "orders.css", "premium.css",
  "images/nerika-monogram.png", "images/icon-192.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Page shells appear immediately when cached; fresh HTML
  // replaces the cached copy in the background for the next visit.
  // Order/customer/admin records are still requested from Supabase by page scripts;
  // only the static page and application files are cached.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      const refresh = fetch(request).then(response => {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      });
      if (cached) {
        event.waitUntil(refresh.catch(() => {}));
        return cached;
      }
      try { return await refresh; }
      catch (error) {
        const fallback = await cache.match("index.html");
        if (fallback) return fallback;
        throw error;
      }
    })());
    return;
  }

  // Other same-origin resources retain network-first behaviour with an
  // offline cache fallback. Supabase and other external requests are untouched.
  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request))
  );
});
