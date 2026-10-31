// Service Worker for MilkKaatha PWA
const CACHE_NAME = "milkkaatha-v3";
const STATIC_ASSETS = [
  "/daily-tracker",
  "/manifest.webmanifest",
  "/icons/browser-tab-favicon-32x32.png",
  "/icons/pwa-launcher-icon-192x192.png",
  "/icons/pwa-splash-icon-512x512.png",
  "/icons/apple-touch-icon-180x180.png",
  "/icons/icon.svg",
];

const isLocalhost =
  self.location.hostname === "localhost" ||
  self.location.hostname === "127.0.0.1" ||
  self.location.hostname.endsWith(".local");

// If loaded on localhost, immediately unregister self and clear caches to prevent HMR/chunk conflicts
if (isLocalhost) {
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        .then(() => self.registration.unregister())
        .then(() => self.clients.claim()),
    );
  });
} else {
  self.addEventListener("install", (event) => {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) => {
        return cache.addAll(STATIC_ASSETS).catch((err) => {
          console.warn("[SW] Precaching some assets failed:", err);
        });
      }),
    );
    self.skipWaiting();
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil(
      caches.keys().then((keys) => {
        return Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
          }),
        );
      }),
    );
    self.clients.claim();
  });

  self.addEventListener("fetch", (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Ignore non-GET requests and browser extensions
    if (request.method !== "GET" || !url.protocol.startsWith("http")) {
      return;
    }

    // Never intercept auth, api, or service worker endpoints
    if (
      url.pathname.startsWith("/api/") ||
      url.pathname === "/sw.js" ||
      url.pathname === "/login" ||
      url.pathname === "/signup"
    ) {
      return;
    }

    // 1. Static Assets (Next.js immutable production chunks, fonts, images) -> Cache-First
    if (
      url.pathname.startsWith("/_next/static/") ||
      url.pathname.startsWith("/icons/") ||
      url.pathname.match(/\.(png|jpg|jpeg|svg|webp|woff2|woff|ttf|css)$/)
    ) {
      event.respondWith(
        caches.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                const responseToCache = networkResponse.clone();
                caches.open(CACHE_NAME).then((cache) => {
                  cache.put(request, responseToCache);
                });
              }
              return networkResponse;
            })
            .catch(() => cachedResponse);
        }),
      );
      return;
    }

    // 2. Navigation / HTML pages -> Network-First (ensures fresh data)
    if (request.mode === "navigate") {
      event.respondWith(
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            return caches.match(request).then((cachedResponse) => {
              if (cachedResponse) return cachedResponse;
              return caches.match("/daily-tracker");
            });
          }),
      );
      return;
    }

    // 3. Default -> Network with cache fallback
    event.respondWith(
      fetch(request).catch(() => caches.match(request)),
    );
  });
}
