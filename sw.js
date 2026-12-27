/* sw.js — Service worker: la PWA se puede instalar y abrir sin conexión.
 *
 * Estrategia "red primero": con conexión siempre se usa la versión más reciente;
 * sin ella, la copia guardada. Todas las rutas son relativas a la carpeta del
 * propio sw.js, así funciona igual en localhost que en GitHub Pages
 * (https://usuario.github.io/CodeStreak/).
 *
 * VERSION: súbela en cada publicación para que los móviles descarten la caché vieja.
 */
const VERSION = 'v6';
const CACHE = `codestreak-${VERSION}`;
const ARCHIVOS = [
  './', 'index.html', 'manifest.json', 'css/estilos.css',
  'assets/fuentes/nunito.woff2', 'assets/fuentes/inter.woff2', 'assets/fuentes/jetbrains-mono.woff2',
  'assets/logo/monograma.svg', 'assets/logo/icono-app.svg',
  'assets/iconos/icono-192.png', 'assets/iconos/icono-512.png', 'assets/iconos/icono-maskable-512.png',
  'assets/iconos/apple-touch-icon.png', 'assets/iconos/favicon-32.png',
  'js/resaltado.js', 'js/iconos.js', 'js/datos.js', 'js/ajustes.js', 'js/progreso.js', 'js/logros.js',
  'js/efectos.js', 'js/ejercicios.js', 'js/leccion.js', 'js/ui.js',
  'js/vistas/inicio.js', 'js/vistas/camino.js', 'js/vistas/estadisticas.js', 'js/vistas/logros.js',
  'js/vistas/perfil.js', 'js/vistas/ajustes.js', 'js/vistas/examen.js', 'js/app.js',
  'data/cursos.json', 'data/ruby.json', 'data/cpp.json', 'data/sql.json'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(claves => Promise.all(claves.filter(k => k.startsWith('codestreak-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(resp => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copia));
        }
        return resp;
      })
      .catch(async () => (await caches.match(e.request, { ignoreSearch: true }))
        || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});
