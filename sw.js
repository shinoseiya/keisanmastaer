const root = self.registration.scope;
const prefix = `keisan-master:${root}:`;
const cacheName = prefix + "v2";
const assets = [
  "./", "index.html", "style.css", "app.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch.png",
].map((path) => new URL(path, root).href);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate" && (url.href.split("?")[0] === root ||
      url.href.split("?")[0] === new URL("index.html", root).href)) {
    event.respondWith(caches.open(cacheName).then(async (cache) =>
      (await cache.match(root)) || fetch(request)));
  } else if (assets.includes(url.href)) {
    event.respondWith(caches.open(cacheName).then(async (cache) =>
      (await cache.match(request)) || fetch(request)));
  }
});
