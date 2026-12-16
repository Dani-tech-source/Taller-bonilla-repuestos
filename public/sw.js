// Service worker del catálogo Taller Bonilla.
// Estrategia principal: NETWORK FIRST (primero la red) para las páginas del catálogo:
// siempre se intenta mostrar el stock y los precios actuales; si no hay internet,
// se muestra la última versión guardada del catálogo, y si no hay ninguna, /offline.html.
//
// Para cambiar algo de este archivo, subir la versión del cache (v1 → v2):
// así el navegador borra el cache viejo y se queda con el nuevo.
const CACHE = "taller-bonilla-v1";

// Se guardan al instalar: lo mínimo para que siempre haya algo que mostrar sin internet
const PRECARGA = ["/offline.html", "/iconos/icono-192.png", "/iconos/icono-512.png"];

// Páginas que NUNCA se guardan: el administrador siempre debe trabajar con datos reales
const SIN_CACHE = ["/admin", "/login", "/api/"];

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECARGA)));
  self.skipWaiting();
});

// Al activarse, borrar los caches de versiones anteriores
self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  if (request.method !== "GET") return; // guardar, editar o borrar: siempre a la red

  const url = new URL(request.url);
  const mismoSitio = url.origin === self.location.origin;

  // Administrador, login y API: solo red (si no hay internet, aviso de sin conexión)
  if (mismoSitio && SIN_CACHE.some((ruta) => url.pathname.startsWith(ruta))) {
    if (request.mode === "navigate") {
      evento.respondWith(fetch(request).catch(() => caches.match("/offline.html")));
    }
    return;
  }

  // Páginas del catálogo: NETWORK FIRST
  if (request.mode === "navigate") {
    evento.respondWith(primeroLaRed(request));
    return;
  }

  // Archivos que no cambian (JS/CSS de Next, íconos) y fotos de los repuestos: CACHE FIRST.
  // Las fotos nunca cambian de contenido: una foto nueva tiene otra dirección.
  const estatico = mismoSitio && (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/iconos/"));
  const fotoRepuesto = url.pathname.includes("/storage/v1/object/public/fotos-repuestos/");
  if (estatico || fotoRepuesto) {
    evento.respondWith(primeroElCache(request));
  }
  // Todo lo demás (por ejemplo, consultas a Supabase): el navegador lo maneja normal, sin cache
});

async function primeroLaRed(request) {
  const cache = await caches.open(CACHE);
  try {
    const respuesta = await fetch(request);
    if (respuesta.ok) cache.put(request, respuesta.clone());
    return respuesta;
  } catch {
    return (await cache.match(request)) || (await cache.match("/")) || (await cache.match("/offline.html"));
  }
}

async function primeroElCache(request) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(request);
  if (guardada) return guardada;
  const respuesta = await fetch(request);
  if (respuesta.ok) cache.put(request, respuesta.clone());
  return respuesta;
}
