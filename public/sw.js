// Service Worker for MilkKaatha PWA
const CACHE_NAME = "milkkaatha-v6";
const STATIC_ASSETS = [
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

    // Ignore non-GET requests and non-http(s)
    if (request.method !== "GET" || !url.protocol.startsWith("http")) {
      return;
    }

    // Never intercept auth, api, dynamic navigation, or Next.js React Server Component (_rsc) fetches.
    // Letting them pass through allows the browser's native HTTP/2 engine to handle
    // pipelining and multiplexing with zero service-worker IPC overhead.
    if (
      url.pathname.startsWith("/api/") ||
      url.pathname === "/sw.js" ||
      url.pathname === "/login" ||
      url.pathname === "/signup" ||
      url.searchParams.has("_rsc") ||
      request.headers.get("RSC") === "1" ||
      request.mode === "navigate"
    ) {
      return;
    }

    // Static Assets (Next.js immutable production chunks, fonts, images, icons) -> Cache-First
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

    // For everything else, do NOT call event.respondWith.
    // The browser handles it natively without any Service Worker bottleneck.
  });
}
