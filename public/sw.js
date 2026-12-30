// Service worker de la app instalable.
// - Páginas (navegación): primero la red; sin conexión, la última versión guardada.
// - /assets/* (JS y CSS con hash en el nombre): de la caché, nunca cambian.
// - Datos públicos del sitio (GET /site, /meta): primero la red (así un cambio del panel se ve de inmediato);
//   sin conexión, la última versión guardada.
// - Fotos y tipografías: de la caché, con límite de cantidad.
// - Reservas, disponibilidad, «Mis citas» y TODO lo del panel (con sesión): siempre a la red, nunca se guardan.
const VERSION = "v1";
const PAGES = `paginas-${VERSION}`;
const ASSETS = `archivos-${VERSION}`;
const DATA = `datos-${VERSION}`;
const IMAGES = `fotos-${VERSION}`;
const FONTS = `letras-${VERSION}`;
const KEEP = [PAGES, ASSETS, DATA, IMAGES, FONTS];
const MAX_IMAGES = 120;
const SHELL = ["/", "/index.html", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => {}),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => !KEEP.includes(name)).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key);
}

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) ?? (fallbackUrl ? cache.match(fallbackUrl) : Response.error());
  }
}

async function cacheFirst(request, cacheName, max) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // `opaque`: fotos de otro dominio sin CORS (se pueden mostrar aunque no se lean).
  if (response.ok || response.type === "opaque") {
    cache.put(request, response.clone());
    if (max) trim(cacheName, max);
  }
  return response;
}

const isImage = (url, request) =>
  request.destination === "image" || /\/images\/[a-f0-9]{24}$/.test(url.pathname) || url.hostname === "images.unsplash.com" || url.hostname === "res.cloudinary.com";

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Con sesión (panel) o con datos personales: nunca a la caché.
  if (request.headers.has("authorization") || url.pathname.includes("/admin/") || url.pathname.endsWith("/availability")) return;

  if (request.mode === "navigate") {
    const fallback = url.pathname.startsWith("/admin") ? "/admin.html" : "/index.html";
    event.respondWith(networkFirst(request, PAGES, fallback));
    return;
  }
  if (url.origin === self.location.origin && url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request, ASSETS));
    return;
  }
  if (/\/api\/v\d+\/(site|meta)$/.test(url.pathname)) {
    event.respondWith(networkFirst(request, DATA));
    return;
  }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(cacheFirst(request, FONTS, 40));
    return;
  }
  if (isImage(url, request)) {
    event.respondWith(cacheFirst(request, IMAGES, MAX_IMAGES).catch(() => Response.error()));
  }
});
