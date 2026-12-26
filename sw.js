const CACHE_NAME = "pupak401-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./js/01-app.js",
  "./js/02-dashboard.js",
  "./js/03-screens.js",
  "./js/04-expenses.js",
  "./js/05-accounts.js",
  "./js/06-daily-progress.js",
  "./js/07-wage-fields.js",
  "./js/08-operation-pages.js",
  "./js/09-home.js",
  "./js/10-finance-fixes.js",
  "./js/11-estimate.js",
  "./js/pwa.js",
  "./assets/image-1.png",
  "./assets/image-2.jpg",
  "./assets/image-3.jpg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith("pupak401-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
