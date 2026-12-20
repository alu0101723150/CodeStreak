/* sw.js — Service worker para que la PWA se pueda instalar y abrir sin conexión.
 * Estrategia "red primero": si hay conexión siempre se usa la versión más
 * reciente (útil mientras se desarrolla); si no la hay, se usa la copia guardada. */
const CACHE = 'codestreak-v2';
const ARCHIVOS = [
  './', 'index.html', 'manifest.json', 'css/estilos.css',
  'js/resaltado.js', 'js/iconos.js', 'js/datos.js', 'js/progreso.js',
  'js/ejercicios.js', 'js/leccion.js', 'js/app.js',
  'data/cursos.json', 'data/ruby.json', 'data/cpp.json',
  'assets/iconos/icono-192.png', 'assets/iconos/icono-512.png', 'assets/iconos/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(claves => Promise.all(claves.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(resp => {
        const copia = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
