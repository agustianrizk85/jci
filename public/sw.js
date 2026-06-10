/* JCI Tracker — Service Worker
   - VERSION di-bump tiap deploy → cache lama auto-purge saat activate
   - Static assets cache-first (filename hashed)
   - API requests (/api/* atau host api.*) BYPASS — server kirim no-store header
   - Navigation network-first
*/
const VERSION = "jci-v3-20260521-pwa-install";
const STATIC_CACHE = `${VERSION}-static`;

const PRECACHE_URLS = [
  "/",
  "/site.webmanifest",
  "/icon/icon-192.png",
  "/icon/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !k.startsWith(VERSION))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // API: bypass cache total
  if (url.pathname.startsWith("/api/") || url.hostname.startsWith("api.")) {
    return;
  }

  // Cross-origin (selain api.* yang sudah dilewatkan): skip
  if (url.origin !== self.location.origin) return;

  // Navigation: network-first, fallback shell
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() =>
        caches.match("/").then((r) => r || Response.error()),
      ),
    );
    return;
  }

  // Static: cache-first (hashed filenames aman)
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res.ok && res.status === 200) {
            const clone = res.clone();
            caches
              .open(STATIC_CACHE)
              .then((c) => c.put(req, clone))
              .catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match("/"));
    }),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

// Push notifications - only show if app is not in focus
self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        const isAppInFocus = clientList.some((client) => client.focused);
        if (!isAppInFocus) {
          return self.registration.showNotification(data.title, data.options);
        }
      }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow("/");
    }),
  );
});
