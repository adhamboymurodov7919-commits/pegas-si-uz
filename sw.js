// Sahifaning o'zi telefonda saqlanadi, shuning uchun ilova tez ochiladi.
// Suhbat va akkaunt so'rovlari (Supabase) bu yerdan o'tmaydi va saqlanmaydi.
const CACHE = "pegasus-3";
const FILES = ["./", "style.css", "app.js", "scene.js", "config.js", "vendor/supabase-2.120.1.js", "manifest.webmanifest", "icons/192.png",
  "img/registon.webp", "img/yigit.webp", "img/yigit-gap.webp", "img/yigit-koz.webp", "img/logo.webp"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Avval internetdan: yangilangan sahifa darrov ko'rinadi. Aloqa bo'lmasa, saqlangani ochiladi.
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok && !url.search) {
        const copy = r.clone();
        e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
      }
      return r;
    }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()),
  );
});
