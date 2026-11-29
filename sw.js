// El Rincón del Café: la app funciona aunque no haya internet en la escuela.
// La página se pide primero a internet (para tener siempre la versión nueva) y, si no hay, se usa la guardada.
const VERSION = "rincon-v2";
const BASE = ["./", "./index.html", "./manifest.webmanifest",
  "./iconos/icono-192.png", "./iconos/icono-512.png", "./iconos/icono-maskable-512.png",
  "./iconos/apple-touch-icon.png", "./iconos/favicon-64.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // La página: internet primero, guardada si no hay señal
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => {
      const copia = r.clone(); caches.open(VERSION).then(c => c.put("./index.html", copia)); return r;
    }).catch(() => caches.match("./index.html")));
    return;
  }

  // Fotos y letras (Unsplash, Google Fonts) y archivos propios: usa lo guardado y actualiza en segundo plano
  const propio = url.origin === location.origin;
  const externo = /images\.unsplash\.com|fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (!propio && !externo) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const guardado = await c.match(req);
    const red = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => guardado);
    return guardado || red;
  }));
});
