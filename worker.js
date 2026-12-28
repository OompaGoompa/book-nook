const cacheName = "book-nook-" + BUILD_ID;
const files = PRECACHE;
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(files))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("book-nook-") && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    caches
      .open(cacheName)
      .then(
        async (cache) =>
          (await cache.match(
            e.request.mode === "navigate" ? "./index.html" : e.request,
            { ignoreVary: true },
          )) || fetch(e.request),
      ),
  );
});
