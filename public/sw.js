// عامل خدمة يدوي (بلا build plugin) لتفعيل PWA بسيطة ومحافظة.
//
// يخزّن فقط أصول البناء الثابتة (JS/CSS/خطوط/صور) وصفحات التصفح العامة.
// لا يلمس أبدًا:
//   - أي طلب من أصل مختلف (Supabase وأي CDN خارجي دائمًا أصل مختلف، فيُترك
//     للشبكة كما هو — لا اعتراض ولا تخزين إطلاقًا).
//   - أي طلب ليس GET (استدعاءات دوال الخادم/RPC تُرسَل عبر POST).
//   - أي تنقّل داخل /auth أو /admin — كلاهما network-only بلا تخزين أو
//     offline fallback، حتى لا تُعرض واجهة أو بيانات جلسة قديمة.

const VERSION = "v2";
const STATIC_CACHE = `ama-static-${VERSION}`;
const PAGES_CACHE = `ama-pages-${VERSION}`;
const OFFLINE_URL = "/offline.html";

const STATIC_ASSET_RE = /\.(?:js|css|woff2?|png|jpe?g|webp|svg|ico)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.all([
      caches
        .open(STATIC_CACHE)
        .then((cache) => cache.addAll([OFFLINE_URL, "/manifest.webmanifest"])),
      self.skipWaiting(),
    ]),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== PAGES_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    if (
      url.pathname === "/auth" ||
      url.pathname === "/admin" ||
      url.pathname.startsWith("/admin/")
    ) {
      event.respondWith(fetch(request, { cache: "no-store" }));
      return;
    }
    event.respondWith(networkFirstPage(request));
    return;
  }

  if (STATIC_ASSET_RE.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    const cache = await caches.open(PAGES_CACHE);
    void cache.put(request, response.clone());
    return response;
  } catch {
    const cache = await caches.open(PAGES_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const offline = await caches.match(OFFLINE_URL);
    return offline ?? Response.error();
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) void cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);
  return cached ?? (await network) ?? Response.error();
}
