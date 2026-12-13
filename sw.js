// SubDeck service worker: lets SubDeck install as an app, open without a connection, and show notifications.
const CACHE = "subdeck-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// SubDeck's own files: network first, so updates show up right away; the saved copy is used only when offline.
// Everything else (YouTube, Google sign-in, Drive) is left alone and goes straight to the network.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});

// Tapping a "new videos" notification opens SubDeck and jumps to that column.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const col = e.notification.data?.col;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const win = list[0];
      if (win) { win.postMessage({ openCol: col }); return win.focus(); }
      return self.clients.openWindow("./");
    })
  );
});
