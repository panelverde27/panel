// Hecho por preparar-movil.sh. Guarda solo el diseño y el código, nunca tus datos.
const VERSION = "panel-ba7ce0d2ba46";
const ARCHIVOS = [
  "./",
  "css/estilos.css",
  "fuentes/inter.woff2",
  "iconos/icono-180.png",
  "iconos/icono-512.png",
  "index.html",
  "js/almacen.js",
  "js/anio.js",
  "js/app.js",
  "js/avisos.js",
  "js/copia.js",
  "js/cuenta.js",
  "js/datos.js",
  "js/dinero.js",
  "js/ejemplos.js",
  "js/entreno.js",
  "js/extracto.js",
  "js/graficos.js",
  "js/reto.js",
  "js/semana.js",
  "js/sin-conexion.js",
  "manifest.webmanifest"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith("panel-") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
