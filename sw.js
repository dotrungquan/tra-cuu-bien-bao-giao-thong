// Service worker — cache app shell + ảnh/âm thanh để dùng offline sau lần mở đầu tiên.
// Đổi SW_VERSION trong build.py khi sửa shell (index.html, app.js, data.json, style.css)
// để mọi máy đã từng vào web cài bản cache mới.
const SW_VERSION = "v5";
const SHELL_CACHE = "bienbao-shell-" + SW_VERSION;
const MEDIA_CACHE = "bienbao-media-" + SW_VERSION;
const SHELL_FILES = [
  "/", "/index.html", "/style.css?v=32", "/app.js", "/data.json",
  "/manifest.json", "/apple-touch-icon.png", "/icon-512.png", "/icon-192.png", "/favicon.ico", "/favicon-32.png", "/favicon.svg", "/og-image.jpg",
];
// Ảnh 284 biển (4,4 MB) cache trước để mở offline vẫn thấy đủ ảnh; âm thanh (42 MB)
// chỉ cache khi người dùng bấm nghe từng biển, tránh tải nặng ngay lần đầu.
const SIGN_IMGS = ["/assets/signs/P101.svg", "/assets/signs/P102.svg", "/assets/signs/P103A.svg", "/assets/signs/P103B.svg", "/assets/signs/P103C.svg", "/assets/signs/P104.svg", "/assets/signs/P105.svg", "/assets/signs/P106A.svg", "/assets/signs/P106B.svg", "/assets/signs/P106C.svg", "/assets/signs/P107.svg", "/assets/signs/P107A.svg", "/assets/signs/P107B.svg", "/assets/signs/P108.svg", "/assets/signs/P108A.svg", "/assets/signs/P109.svg", "/assets/signs/P110A.svg", "/assets/signs/P110B.svg", "/assets/signs/P111A.svg", "/assets/signs/P111b.svg", "/assets/signs/P111D.svg", "/assets/signs/P112.svg", "/assets/signs/P113.svg", "/assets/signs/P114.svg", "/assets/signs/P115.svg", "/assets/signs/P116.svg", "/assets/signs/P117.svg", "/assets/signs/P118.svg", "/assets/signs/P119.svg", "/assets/signs/P120.svg", "/assets/signs/P121.svg", "/assets/signs/P123A.svg", "/assets/signs/P123B.svg", "/assets/signs/P124a.svg", "/assets/signs/P124b.svg", "/assets/signs/P124C.svg", "/assets/signs/P124D.svg", "/assets/signs/P124E.svg", "/assets/signs/P124F.svg", "/assets/signs/P125.svg", "/assets/signs/P126.svg", "/assets/signs/P127.svg", "/assets/signs/P127A.svg", "/assets/signs/P127B.svg", "/assets/signs/P127C.svg", "/assets/signs/DP127.svg", "/assets/signs/P128.svg", "/assets/signs/P129.svg", "/assets/signs/P130.svg", "/assets/signs/P131A.svg", "/assets/signs/P131B.svg", "/assets/signs/P131C.svg", "/assets/signs/P132.svg", "/assets/signs/DP133.svg", "/assets/signs/DP134.svg", "/assets/signs/DP135.svg", "/assets/signs/P136.svg", "/assets/signs/P137.svg", "/assets/signs/P138.svg", "/assets/signs/P139.svg", "/assets/signs/P140.svg", "/assets/signs/W201a.svg", "/assets/signs/W201c.svg", "/assets/signs/W202a.svg", "/assets/signs/W203a.svg", "/assets/signs/W204.svg", "/assets/signs/W205a.svg", "/assets/signs/W206.svg", "/assets/signs/W207a.svg", "/assets/signs/W208.svg", "/assets/signs/W209.svg", "/assets/signs/W210.svg", "/assets/signs/W211.svg", "/assets/signs/W212.svg", "/assets/signs/W213.svg", "/assets/signs/W214.svg", "/assets/signs/W215A.svg", "/assets/signs/W215b.svg", "/assets/signs/W216A.svg", "/assets/signs/W216B.svg", "/assets/signs/W217.svg", "/assets/signs/W218.svg", "/assets/signs/W219.svg", "/assets/signs/W220.svg", "/assets/signs/W221A.svg", "/assets/signs/W221B.svg", "/assets/signs/W222A.svg", "/assets/signs/W222B.svg", "/assets/signs/W223a.svg", "/assets/signs/W224.svg", "/assets/signs/W225.svg", "/assets/signs/W226.svg", "/assets/signs/W227.svg", "/assets/signs/W228a.svg", "/assets/signs/W228C.svg", "/assets/signs/W228D.svg", "/assets/signs/W229.svg", "/assets/signs/W230.svg", "/assets/signs/W231.svg", "/assets/signs/W232.svg", "/assets/signs/W233.svg", "/assets/signs/W234.svg", "/assets/signs/W235.svg", "/assets/signs/W236.svg", "/assets/signs/W237.svg", "/assets/signs/W238.svg", "/assets/signs/W239A.svg", "/assets/signs/W239B.svg", "/assets/signs/W240.svg", "/assets/signs/W241.svg", "/assets/signs/W242a.svg", "/assets/signs/W243a.svg", "/assets/signs/W244.svg", "/assets/signs/W245a.svg", "/assets/signs/W246a.svg", "/assets/signs/W247.svg", "/assets/signs/R122.svg", "/assets/signs/R301a.svg", "/assets/signs/R302a.svg", "/assets/signs/R303.svg", "/assets/signs/R304.svg", "/assets/signs/R305.svg", "/assets/signs/R306.svg", "/assets/signs/R307.svg", "/assets/signs/R308a.svg", "/assets/signs/R309.svg", "/assets/signs/R310a.svg", "/assets/signs/R403A.svg", "/assets/signs/R403B.svg", "/assets/signs/R403C.svg", "/assets/signs/R403D.svg", "/assets/signs/R403E.svg", "/assets/signs/R403F.svg", "/assets/signs/R403G.svg", "/assets/signs/R403H.svg", "/assets/signs/R403K.svg", "/assets/signs/R404A.svg", "/assets/signs/R404B.svg", "/assets/signs/R404C.svg", "/assets/signs/R404D.svg", "/assets/signs/R404E.svg", "/assets/signs/R404F.svg", "/assets/signs/R404G.svg", "/assets/signs/R404H.svg", "/assets/signs/R404K.svg", "/assets/signs/R411.svg", "/assets/signs/R412A.svg", "/assets/signs/R412B.svg", "/assets/signs/R412C.svg", "/assets/signs/R412D.svg", "/assets/signs/R412E.svg", "/assets/signs/R412F.svg", "/assets/signs/R412G.svg", "/assets/signs/R412H.svg", "/assets/signs/R412I.svg", "/assets/signs/R412J.svg", "/assets/signs/R412K.svg", "/assets/signs/R412L.svg", "/assets/signs/R412M.svg", "/assets/signs/R412N.svg", "/assets/signs/R412O.svg", "/assets/signs/R412P.svg", "/assets/signs/R415.svg", "/assets/signs/R420.svg", "/assets/signs/R421.svg", "/assets/signs/RE9A.svg", "/assets/signs/RE9B.svg", "/assets/signs/RE9C.svg", "/assets/signs/RE9D.svg", "/assets/signs/RE10A.svg", "/assets/signs/RE10B.svg", "/assets/signs/RE10C.svg", "/assets/signs/RE10D.svg", "/assets/signs/RE11A.svg", "/assets/signs/RE11B.svg", "/assets/signs/I401.svg", "/assets/signs/I402.svg", "/assets/signs/I405a.svg", "/assets/signs/I406.svg", "/assets/signs/I407a.svg", "/assets/signs/I408.svg", "/assets/signs/I408A.svg", "/assets/signs/I409.svg", "/assets/signs/I410.svg", "/assets/signs/I413A.svg", "/assets/signs/I413b.svg", "/assets/signs/I414a.svg", "/assets/signs/I415.svg", "/assets/signs/I416.svg", "/assets/signs/I417a.svg", "/assets/signs/I418.svg", "/assets/signs/I419A.svg", "/assets/signs/I419B.svg", "/assets/signs/I422A.svg", "/assets/signs/I422B.svg", "/assets/signs/I423a.svg", "/assets/signs/I423C.svg", "/assets/signs/I424a.svg", "/assets/signs/I424c.svg", "/assets/signs/I425.svg", "/assets/signs/I426.svg", "/assets/signs/I427A.svg", "/assets/signs/I427B.svg", "/assets/signs/I428.svg", "/assets/signs/I429.svg", "/assets/signs/I430.svg", "/assets/signs/I431.svg", "/assets/signs/I432.svg", "/assets/signs/I433A.svg", "/assets/signs/I433b.svg", "/assets/signs/I433E.svg", "/assets/signs/I434A.svg", "/assets/signs/I434B.svg", "/assets/signs/I435.svg", "/assets/signs/I436.svg", "/assets/signs/I439.svg", "/assets/signs/I440.svg", "/assets/signs/I441a.svg", "/assets/signs/I442.svg", "/assets/signs/I443.svg", "/assets/signs/I444a.svg", "/assets/signs/I445a.svg", "/assets/signs/I446.svg", "/assets/signs/I447a.svg", "/assets/signs/I448.svg", "/assets/signs/I449.svg", "/assets/signs/IE450A.svg", "/assets/signs/IE450B.svg", "/assets/signs/IE451A.svg", "/assets/signs/IE451B.svg", "/assets/signs/IE452.svg", "/assets/signs/IE453A.svg", "/assets/signs/IE453B.svg", "/assets/signs/IE453C.svg", "/assets/signs/IE454.svg", "/assets/signs/IE455.svg", "/assets/signs/IE456.svg", "/assets/signs/IE456A.svg", "/assets/signs/IE456B.svg", "/assets/signs/IE456C.svg", "/assets/signs/IE457A.svg", "/assets/signs/IE457B.svg", "/assets/signs/IE458.svg", "/assets/signs/IE459.svg", "/assets/signs/IE459A.svg", "/assets/signs/IE459B.svg", "/assets/signs/IE460.svg", "/assets/signs/IE461.svg", "/assets/signs/IE462.svg", "/assets/signs/IE463.svg", "/assets/signs/IE463A.svg", "/assets/signs/IE463B.svg", "/assets/signs/IE463C.svg", "/assets/signs/IE464.svg", "/assets/signs/IE464B.svg", "/assets/signs/IE465.svg", "/assets/signs/IE466.svg", "/assets/signs/IE467A.svg", "/assets/signs/IE467B.svg", "/assets/signs/IE468.svg", "/assets/signs/IE468A.svg", "/assets/signs/IE468B.svg", "/assets/signs/IE468C.svg", "/assets/signs/IE469.svg", "/assets/signs/IE470.svg", "/assets/signs/IE471.svg", "/assets/signs/IE472.svg", "/assets/signs/IE472A.svg", "/assets/signs/IE472B.svg", "/assets/signs/IE473.svg", "/assets/signs/IE474.svg", "/assets/signs/S501.svg", "/assets/signs/S502.svg", "/assets/signs/S503a.svg", "/assets/signs/S504.svg", "/assets/signs/S505A.svg", "/assets/signs/S505B.svg", "/assets/signs/S505C.svg", "/assets/signs/S506a.svg", "/assets/signs/S507.svg", "/assets/signs/S508a.svg", "/assets/signs/S509a.svg", "/assets/signs/S510a.svg", "/assets/signs/S510B.svg"];
self.addEventListener("install", (e) => {
  e.waitUntil(Promise.all([
    caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL_FILES)),
    caches.open(MEDIA_CACHE).then((c) => Promise.all(SIGN_IMGS.map((u) => c.add(u).catch(() => {})))),
  ]).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== MEDIA_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(SHELL_CACHE).then((c) => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match("/index.html"))));
    return;
  }
  if (url.pathname === "/data.json" || url.pathname === "/app.js" || url.pathname === "/style.css") {
    e.respondWith(caches.match(e.request).then((cached) => {
      const net = fetch(e.request).then((r) => {
        if (r.ok) { const copy = r.clone(); caches.open(SHELL_CACHE).then((c) => c.put(e.request, copy)); }
        return r;
      }).catch(() => cached);
      return cached || net;
    }));
    return;
  }
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/bien/")) {
    e.respondWith(caches.open(MEDIA_CACHE).then((c) => c.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((r) => {
        if (r.ok) c.put(e.request, r.clone());
        return r;
      });
    })));
    return;
  }
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
