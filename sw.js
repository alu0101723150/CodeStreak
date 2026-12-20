/* sw.js — Service worker para que la PWA se pueda instalar y abrir sin conexión.
 * Estrategia "red primero": si hay conexión siempre se usa la versión más
 * reciente (útil mientras se desarrolla); si no la hay, se usa la copia guardada. */
const CACHE = 'codestreak-v3';
const ARCHIVOS = [
  './', 'index.html', 'manifest.json', 'css/estilos.css',
  'assets/fuentes/nunito.woff2', 'assets/fuentes/inter.woff2', 'assets/fuentes/jetbrains-mono.woff2',
  'js/resaltado.js', 'js/iconos.js', 'js/datos.js', 'js/ajustes.js', 'js/progreso.js', 'js/logros.js',
  'js/efectos.js', 'js/ejercicios.js', 'js/leccion.js', 'js/ui.js',
  'js/vistas/inicio.js', 'js/vistas/camino.js', 'js/vistas/estadisticas.js', 'js/vistas/logros.js',
  'js/vistas/perfil.js', 'js/vistas/ajustes.js', 'js/vistas/examen.js', 'js/app.js',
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
