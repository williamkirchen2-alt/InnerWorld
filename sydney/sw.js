/* The Back Way: keeps a copy of the whole app on the phone so it opens without reception.
   Online, it always asks the website first, so changes to the places show up straight away. */
const CACHE = "the-back-way-1";
const FILES = ["./", "index.html", "styles.css", "fonts.css", "app.js", "store.js", "hours.js", "basemap.js", "vendor/leaflet.js", "vendor/leaflet.css",
  "data/1-city.js", "data/2-east.js", "data/3-innerwest.js", "data/4-north.js", "data/5-west.js", "data/6-south.js", "data/7-outerwest.js", "data/8-mountains.js", "data/9-harbour.js",
  "data/days.js", "data/nearest.js", "data/map.js", "data/map-streets.js", "manifest.json", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png"];
const PATIENCE = 4000;      /* give a weak signal this long, then use the copy */
let useCopyUntil = 0;       /* once one file had to come from the copy, take the rest from it too, so old and new never mix */

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(all => Promise.all(all.filter(k => k.startsWith("the-back-way-") && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method === "GET" && url.origin === self.location.origin) e.respondWith(answer(e.request));
});

async function answer(request) {
  const cache = await caches.open(CACHE), key = request.mode === "navigate" ? "./" : request;
  const copy = await cache.match(key, { ignoreSearch: true });
  if (copy && Date.now() < useCopyUntil) return copy;
  try {
    const waits = [fetch(request)];
    if (copy) waits.push(new Promise((_, giveUp) => setTimeout(() => giveUp(new Error("slow")), PATIENCE)));
    const fresh = await Promise.race(waits);
    if (fresh.ok) await cache.put(key, fresh.clone());
    return fresh;
  } catch (err) {
    if (!copy) throw err;
    useCopyUntil = Date.now() + 15000;
    return copy;
  }
}
