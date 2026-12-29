// إتقان: بيحفظ ملفات الموقع على الجهاز عشان يفتح من غير نت بعد أول مرة.
// ملفات نموذج الصوت الكبيرة بيحفظها المحرك نفسه، فمش بنكررها هنا.
const V = "itqan-v2";
const SHELL = ["./", "index.html", "app.js", "quran.json", "pages.json", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("itqan-") && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/tl/models/")) return;
  // من النت الأول عشان أي تحديث يوصل علطول، ولو مفيش نت نفتح النسخة المحفوظة
  e.respondWith(fetch(r).then((res) => {
    if (res.ok && res.type === "basic") { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
