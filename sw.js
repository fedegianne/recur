const CACHE = "recur-v1.0.3";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./model.js",
  "./backup.js",
  "./common-backup.js",
  "./icon-192.png?v=1.0.3",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("recur-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    new URL(e.request.url).origin !== self.location.origin
  )
    return;
  e.respondWith(
    caches
      .match(e.request)
      .then(
        (r) =>
          r ||
          fetch(e.request).catch(() =>
            e.request.mode === "navigate"
              ? caches.match("./index.html")
              : Response.error(),
          ),
      ),
  );
});
