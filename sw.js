// Dùng được khi không có mạng. Có mạng thì luôn lấy bản mới nhất.
const C = "scan-16", F = ["./", "app.css?v=16", "app.js?v=16", "worker.js?v=16", "loc.js?v=16", "mep.js?v=16", "manifest.webmanifest", "icon-192.png"];
addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(F)).then(() => skipWaiting())));
addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C && x.startsWith("scan-")).map((x) => caches.delete(x)))).then(() => clients.claim())));
addEventListener("fetch", (e) => { if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return; e.respondWith(fetch(e.request, { cache: "no-cache" }).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === "navigate" }).then((r) => r || caches.match("./")))); });
