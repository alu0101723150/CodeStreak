/* app.js — Arranque, rutas y aviso diario.
 *
 * Rutas (en el hash de la URL, así funciona el botón "atrás" del móvil):
 *   #/inicio                      Inicio: aviso del día, racha, meta diaria y cursos
 *   #/camino/<curso>              Camino de nodos de un curso
 *   #/leccion/<curso>/<leccion>   Presentación de la lección y lección
 *                                 ("repaso" = 10 al azar del curso, "tema-<unidad>" = repaso de un tema,
 *                                  "falladas" = repasar falladas; /estadisticas al final = volver allí)
 *   #/fin                         Fin de sesión (solo justo después de una sesión)
 *   #/estadisticas                Progreso general y dominio por tema
 *   #/logros                      Insignias
 *   #/perfil                      Perfil, calendario de actividad, racha y protector
 *   #/ajustes                     Preferencias
 *   #/examen                      Modo examen LPP (configuración, examen y nota)
 */
const App = (() => {
  const { $, Vistas } = UI;
  const PANTALLAS = ['inicio', 'camino', 'leccion', 'fin', 'estadisticas', 'logros', 'perfil', 'ajustes', 'examen'];
  const CON_BARRA = ['inicio', 'camino', 'estadisticas', 'logros', 'perfil', 'ajustes', 'examen'];
  const PESTANA = { camino: 'inicio', examen: 'inicio', ajustes: 'perfil' };
  const CLAVE_AVISO = 'codestreak:aviso-mostrado';

  function mostrar(nombre, { barra = CON_BARRA.includes(nombre) } = {}) {
    for (const p of PANTALLAS) $(`#pantalla-${p}`).hidden = p !== nombre;
    $('#nav').hidden = !barra;
    document.body.classList.toggle('sin-barra', !barra);
    const pestana = PESTANA[nombre] || nombre;
    document.querySelectorAll('#nav a').forEach(a => {
      const activo = a.dataset.pantalla === pestana;
      a.classList.toggle('nav__item--activo', activo);
      if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }
  const ir = ruta => { location.hash = ruta; };

  /* ---------- Aviso diario ----------
   * Si a la hora configurada aún no hay sesión hoy, aparece un aviso en la app
   * (una vez al día) y la tarjeta de Inicio se pone en modo urgente. */
  function avisoPendiente() {
    if (Progreso.sesionHechaHoy()) return null;
    const ahora = new Date();
    const min = ahora.getHours() * 60 + ahora.getMinutes();
    return { hora: Ajustes.get('horaAviso'), pasada: min >= Ajustes.minutosAviso() };
  }
  function revisarAviso() {
    const salvados = [...Progreso.tomarSalvados(), ...Progreso.revisarRacha()];
    if (salvados.length) {
      UI.toast({ titulo: 'Tu protector salvó la racha', icono: Iconos.escudo, tipo: 'info',
                 texto: salvados.length === 1 ? 'Ayer no hubo sesión, pero la racha sigue viva.' : `Se han usado ${salvados.length} protectores.` });
      nuevosLogros();
    }
    const a = avisoPendiente();
    const hoy = Progreso.claveDia();
    let mostrado = null;
    try { mostrado = localStorage.getItem(CLAVE_AVISO); } catch { /* sin almacenamiento */ }
    if (a?.pasada && mostrado !== hoy && !document.body.classList.contains('sin-barra')) {
      try { localStorage.setItem(CLAVE_AVISO, hoy); } catch { /* sin almacenamiento */ }
      UI.toast({ titulo: `Son más de las ${a.hora}`, texto: 'Aún no has hecho la sesión de hoy. ¡Diez preguntas y listo!',
                 icono: Iconos.campana, tipo: 'aviso', ms: 7000 });
      Efectos.logro();
      if (!$('#pantalla-inicio').hidden) Vistas.inicio();
    }
  }

  function nuevosLogros() {
    const nuevos = Logros.revisar();
    nuevos.forEach((l, i) => setTimeout(() => {
      UI.toast({ titulo: `¡Logro conseguido! ${l.nombre}`, texto: l.desc, icono: Iconos[l.icono] || Iconos.trofeo, tipo: 'logro' });
      Efectos.logro();
    }, 900 + i * 1200));
    return nuevos;
  }

  /* ---------- Router ---------- */
  function enrutar() {
    Progreso.revisarRacha();
    const [, pantalla, a, b, c] = (location.hash || '#/inicio').split('/');
    switch (pantalla) {
      case 'camino': return Vistas.camino(a);
      case 'leccion': return Vistas.introLeccion(a, b, c);
      case 'fin': return Vistas.fin();
      case 'progreso':
      case 'estadisticas': return Vistas.estadisticas();
      case 'logros': return Vistas.logros();
      case 'perfil': return Vistas.perfil(a);
      case 'ajustes': return Vistas.ajustes();
      case 'examen': return Vistas.examen(a);
      default: return Vistas.inicio();
    }
  }

  async function arrancar() {
    Ajustes.cargar();
    Progreso.cargar();
    document.querySelectorAll('[data-icono]').forEach(el => { el.innerHTML = Iconos[el.dataset.icono]; });
    const inicioSplash = Date.now();
    try {
      await Datos.cargar();
    } catch (e) {
      console.error(e);
      $('#splash')?.remove();
      $('#pantalla-inicio').innerHTML = `
        <div class="tarjeta aviso aviso--mal">
          <p><strong>No se pudo cargar el contenido.</strong></p>
          <p>Abre la app con un servidor local (por ejemplo <code>python3 -m http.server</code>)
          en vez de hacer doble clic en index.html: los navegadores no dejan leer los JSON desde file://.</p>
        </div>`;
      mostrar('inicio');
      return;
    }
    Logros.revisar();   // marca los que ya se tenían con el progreso de fases anteriores
    Ajustes.alCambiar(clave => { if (clave === 'horaAviso') { try { localStorage.removeItem(CLAVE_AVISO); } catch { /* */ } } });
    window.addEventListener('hashchange', enrutar);
    enrutar();

    // Pantalla de bienvenida: se va sola en cuanto hay contenido (mínimo 0,7 s).
    const splash = $('#splash');
    if (splash) setTimeout(() => { splash.classList.add('splash--fuera'); setTimeout(() => splash.remove(), 500); },
                           Math.max(0, 700 - (Date.now() - inicioSplash)));

    revisarAviso();
    setInterval(revisarAviso, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) revisarAviso(); });

    // PWA: el service worker solo funciona en https o en localhost
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker no registrado:', e));
    }
  }

  return { arrancar, mostrar, ir, avisoPendiente, nuevosLogros };
})();

App.arrancar();
