// Only the public product catalog is in the offline copy. Never cache staff data or receipts.
const version = "fieldwork-catalog-3",
  files = [
    "/offline.html",
    "/daybreak.jpg",
    "/mark.png",
    "/coffees/daybreak.jpg",
    "/coffees/common-ground.jpg",
    "/coffees/night-shift.jpg",
    "/coffees/sunbeam.jpg",
    "/coffees/ember.jpg",
    "/coffees/orchard.jpg",
    "/coffees/blue-hour.jpg",
    "/coffees/afterglow.jpg",
  ];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    Promise.all(
      ["fieldwork-catalog-1", "fieldwork-catalog-2"].map((v) =>
        caches.delete(v),
      ),
    ).then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  let u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate" && u.pathname === "/")
    e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
  else if (files.includes(u.pathname))
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
