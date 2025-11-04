const CACHE_NAME = "version-1"
// const urlsToCache = ['index.html',"offline.html"]
const urlsToCache = [
  "/",
  "/index.html",
  "/offline.html",
  // add other assets you want cached up-front, e.g. "/styles.css", "/main.js", "/images/logo.png"
];

const self = this

// install sw
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log("Opened cache and adding URLs");
        return cache.addAll(urlsToCache);
      })
  );
  // activate immediately so testing is easier (optional)
  self.skipWaiting();
});
// listen for requests
self.addEventListener("fetch", event => {
  // For navigation requests (page loads) try network first, fall back to offline.html
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Optionally cache the fetched page
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
          return response;
        })
        .catch(() => caches.match("/offline.html"))
    );
    return;
  }

  // For other requests: try cache first, then network, then fallback to cache (if available)
  event.respondWith(
    caches.match(event.request).then(cachedResp => {
      if (cachedResp) return cachedResp;
      return fetch(event.request)
        .then(networkResp => {
          // Cache the fetched resource for future
          const cloned = networkResp.clone();
          caches.open(CACHE_NAME).then(cache => {
            // don't cache opaque responses (third-party) if you don't want them
            try { cache.put(event.request, cloned); } catch (e) {}
          });
          return networkResp;
        })
        .catch(() => {
          // As a last resort, if the request is for an image or similar you could return a placeholder
          // Here we just return nothing so the request fails gracefully.
          return caches.match("/offline.html");
        });
    })
  );
});
// Activate the sw
self.addEventListener("activate", event => {
  const cacheWhitelist = [CACHE_NAME];

  event.waitUntil(
    caches.keys().then(names =>
      Promise.all(
        names.map(name => {
          if (!cacheWhitelist.includes(name)) {
            return caches.delete(name);
          }
        })
      )
    )
  );
  // take control of uncontrolled clients (optional)
  self.clients.claim();
});


