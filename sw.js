// MedCom Global preview: network-first, falls back to cache when offline.
const CACHE = "medcom-v1";
const CORE = ["./", "index.html", "app.css", "app.js", "manifest.webmanifest", "icons/icon.svg",
  "data/books.json", "data/categories.json", "data/banners.json", "data/orders.json", "data/notifications.json"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && (new URL(e.request.url).origin === location.origin || e.request.url.includes("fonts.g"))) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request).then(m => m || caches.match("index.html"))));
});
