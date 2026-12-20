/* app.js — Navegación entre pantallas.
 *
 * Rutas (en el hash de la URL, así funciona el botón "atrás" del móvil):
 *   #/inicio                      Pantalla de inicio
 *   #/camino/<curso>              Camino de nodos de un curso
 *   #/leccion/<curso>/<leccion>   Lección (o "repaso" = todas las preguntas del curso)
 *   #/fin                         Fin de sesión (solo justo después de una lección)
 *   #/progreso                    Progreso y valoración 1-100
 */
const App = (() => {
  const NOMBRE_APP = 'CodeStreak';   // provisional: el nombre sigue abierto (apartado 11)
  const esc = s => Leccion.escapar(s);

  const $ = sel => document.querySelector(sel);
  const pantallas = ['inicio', 'camino', 'leccion', 'fin', 'progreso'];
  let ultimoResultado = null;

  /* ---------- Utilidades de interfaz ---------- */
  function mostrar(nombre) {
    for (const p of pantallas) $(`#pantalla-${p}`).hidden = p !== nombre;
    const conNav = nombre === 'inicio' || nombre === 'progreso' || nombre === 'camino';
    $('#nav').hidden = !conNav;
    document.querySelectorAll('#nav a').forEach(a =>
      a.classList.toggle('nav__item--activo', a.dataset.pantalla === nombre ||
        (nombre === 'camino' && a.dataset.pantalla === 'inicio')));
    window.scrollTo(0, 0);
  }

  function ir(ruta) { location.hash = ruta; }

  function chipsCabecera() {
    const racha = Progreso.rachaActual();
    const hoy = Progreso.sesionHechaHoy();
    return `
      <div class="chips">
        <span class="chip chip--racha ${hoy ? 'chip--racha-on' : ''}" title="Racha de días seguidos">
          <span aria-hidden="true">🔥</span> ${racha}<span class="sr"> días de racha</span>
        </span>
        <span class="chip chip--xp" title="Puntos de experiencia">
          <span aria-hidden="true">⚡</span> ${Progreso.xpTotal}<span class="sr"> XP</span>
        </span>
      </div>`;
  }

  function barraValoracion(v) {
    return `
      <div class="valoracion">
        <div class="valoracion__barra" role="meter" aria-valuemin="1" aria-valuemax="100"
             aria-valuenow="${v}" aria-label="Valoración">
          <div class="valoracion__relleno" style="width:${v}%"></div>
        </div>
        <span class="valoracion__num">${v}<small>/100</small></span>
      </div>`;
  }

  /* ---------- Inicio ---------- */
  function pintarInicio() {
    const racha = Progreso.rachaActual();
    const hoy = Progreso.sesionHechaHoy();
    const cursos = Datos.cursos();

    $('#pantalla-inicio').innerHTML = `
      <header class="cabecera">
        <h1 class="logo"><span class="logo__marca" aria-hidden="true">&lt;/&gt;</span> ${NOMBRE_APP}</h1>
        ${chipsCabecera()}
      </header>

      <section class="tarjeta racha-tarjeta ${hoy ? 'racha-tarjeta--hecha' : ''}">
        <div class="racha-tarjeta__fuego" aria-hidden="true">🔥</div>
        <div>
          <p class="racha-tarjeta__num">${racha} ${racha === 1 ? 'día' : 'días'} de racha</p>
          <p class="racha-tarjeta__txt">${hoy
            ? '¡Sesión de hoy hecha! Vuelve mañana para mantenerla.'
            : racha > 0 ? 'Haz una sesión hoy para no perder la racha.' : 'Completa una sesión para encender la racha.'}</p>
        </div>
      </section>

      <h2 class="seccion-titulo">Tus cursos</h2>
      ${cursos.map(c => {
        const total = c.lecciones.length;
        const hechas = Progreso.leccionesCompletadas(c);
        const siguiente = Progreso.leccionActual(c);
        const v = Progreso.valoracion(c);
        let accion;
        if (!total) accion = `<a class="boton boton--secundario" href="#/camino/${c.id}">Ver camino</a>`;
        else if (siguiente) accion = `<a class="boton boton--primario" href="#/leccion/${c.id}/${siguiente.id}">${hechas ? 'Continuar' : 'Empezar sesión'}</a>`;
        else accion = `<a class="boton boton--primario" href="#/leccion/${c.id}/repaso">Sesión de repaso</a>`;
        return `
          <article class="tarjeta curso" style="--color-curso:${esc(c.color || 'var(--primario)')}">
            <a class="curso__cabeza" href="#/camino/${c.id}">
              <span class="curso__icono" aria-hidden="true">${esc(c.icono || '📘')}</span>
              <span>
                <span class="curso__nombre">${esc(c.nombre)}</span>
                <span class="curso__desc">${esc(c.descripcion || '')}</span>
              </span>
            </a>
            <p class="etiqueta">Valoración</p>
            ${barraValoracion(v)}
            <p class="curso__meta">${total
              ? `${hechas} de ${total} lecciones completadas`
              : 'Contenido en preparación (Fase 2)'}</p>
            <div class="curso__acciones">${accion}</div>
          </article>`;
      }).join('')}`;
    mostrar('inicio');
  }

  /* ---------- Camino de nodos ---------- */
  const DESPLAZAMIENTOS = [0, 56, 84, 56, 0, -56, -84, -56];   // camino serpenteante (px)

  function pintarCamino(cursoId) {
    const c = Datos.curso(cursoId);
    if (!c) return ir('#/inicio');
    let n = 0;

    const nodo = (contenido, clase, etiqueta, href, burbuja) => {
      const x = DESPLAZAMIENTOS[n++ % DESPLAZAMIENTOS.length];
      const inner = `<span class="nodo__circulo">${contenido}</span>`;
      return `
        <li class="nodo ${clase}" style="--x:${x}px">
          ${burbuja ? `<span class="nodo__burbuja">${burbuja}</span>` : ''}
          ${href ? `<a href="${href}" aria-label="${esc(etiqueta)}">${inner}</a>`
                 : `<span role="img" aria-label="${esc(etiqueta)}">${inner}</span>`}
          <span class="nodo__nombre">${esc(etiqueta.split(' — ')[0])}</span>
        </li>`;
    };

    const unidadesHtml = c.unidades.map(u => {
      let nodos;
      if (!u.lecciones.length) {
        nodos = nodo('🔒', 'nodo--bloqueado nodo--proximo', `Próximamente — sin contenido todavía`, null, null);
      } else {
        nodos = u.lecciones.map(l => {
          const est = Progreso.estadoLeccion(c, l.id);
          const href = est === 'bloqueada' ? null : `#/leccion/${c.id}/${l.id}`;
          const icono = { dominada: '👑', completada: '✓', actual: '★', bloqueada: '🔒' }[est];
          const textoEstado = { dominada: 'dominada', completada: 'completada', actual: 'siguiente lección', bloqueada: 'bloqueada' }[est];
          return nodo(icono, `nodo--${est}`, `${l.titulo} — ${textoEstado}, ${l.preguntas.length} preguntas`,
                      href, est === 'actual' ? 'EMPEZAR' : null);
        }).join('');
      }
      return `
        <section class="unidad">
          <header class="unidad__cabecera">
            <p class="unidad__titulo">${esc(u.titulo)}</p>
            <p class="unidad__sub">${esc(u.subtitulo || '')}</p>
          </header>
          <ol class="camino">${nodos}</ol>
        </section>`;
    }).join('');

    const todoHecho = c.lecciones.length && !Progreso.leccionActual(c);
    $('#pantalla-camino').innerHTML = `
      <header class="cabecera cabecera--camino" style="--color-curso:${esc(c.color || 'var(--primario)')}">
        <a class="boton-icono" href="#/inicio" aria-label="Volver al inicio">←</a>
        <h1 class="cabecera__titulo"><span aria-hidden="true">${esc(c.icono || '')}</span> ${esc(c.nombre)}</h1>
        ${chipsCabecera()}
      </header>
      ${!c.lecciones.length ? `<p class="aviso">Este curso todavía no tiene preguntas. Su contenido llegará en la Fase 2.</p>` : ''}
      ${todoHecho ? `
        <div class="aviso aviso--ok">
          ¡Has completado todas las lecciones disponibles!
          <a class="boton boton--primario" href="#/leccion/${c.id}/repaso">Repasar todo</a>
        </div>` : ''}
      <p class="ayuda-camino">Toca un nodo completado para repasarlo (suma la mitad de XP).</p>
      ${unidadesHtml}`;
    $('#pantalla-camino').style.setProperty('--color-curso', c.color || 'var(--primario)');
    mostrar('camino');
  }

  /* ---------- Lección ---------- */
  function abrirLeccion(cursoId, leccionId) {
    const c = Datos.curso(cursoId);
    if (!c) return ir('#/inicio');

    let preguntas, titulo;
    if (leccionId === 'repaso') {
      preguntas = c.lecciones.flatMap(l => l.preguntas);
      titulo = 'Repaso';
      if (!preguntas.length) return ir(`#/camino/${cursoId}`);
    } else {
      const l = Datos.leccion(cursoId, leccionId);
      if (!l || Progreso.estadoLeccion(c, l.id) === 'bloqueada') return ir(`#/camino/${cursoId}`);
      preguntas = l.preguntas;
      titulo = l.titulo;
    }

    mostrar('leccion');
    Leccion.iniciar({
      contenedor: $('#pantalla-leccion'),
      preguntas,
      titulo,
      alSalir: () => ir(`#/camino/${cursoId}`),
      alTerminar: ({ aciertos, total, falladas }) => {
        const r = Progreso.registrarSesion({ curso: c, leccionId, aciertos, total, falladas });
        ultimoResultado = { ...r, curso: c };
        location.replace('#/fin');
      }
    });
  }

  /* ---------- Fin de sesión ---------- */
  function pintarFin() {
    const r = ultimoResultado;
    if (!r) return ir('#/inicio');
    const pct = Math.round((100 * r.aciertos) / r.total);
    const titulo = r.perfecta ? '¡Sesión perfecta!' : pct >= 70 ? '¡Sesión completada!' : '¡Sesión terminada!';
    const subida = r.valoracionDespues - r.valoracionAntes;

    $('#pantalla-fin').innerHTML = `
      <div class="fin">
        <div class="confeti" aria-hidden="true">${'<i></i>'.repeat(24)}</div>
        <div class="fin__trofeo" aria-hidden="true">${r.perfecta ? '🏆' : '🎉'}</div>
        <h1 class="fin__titulo">${titulo}</h1>
        <p class="fin__sub">${esc(r.curso.nombre)}${r.esRepaso ? ' · repaso' : ''}</p>

        <div class="stats">
          <div class="stat stat--xp">
            <p class="stat__etq">XP ganada</p>
            <p class="stat__valor"><span aria-hidden="true">⚡</span> +${r.xp}</p>
          </div>
          <div class="stat stat--aciertos">
            <p class="stat__etq">Aciertos</p>
            <p class="stat__valor"><span aria-hidden="true">🎯</span> ${r.aciertos}/${r.total}</p>
          </div>
          <div class="stat stat--racha">
            <p class="stat__etq">${r.rachaNueva ? (r.rachaDespues === 1 ? 'Racha activada' : 'Racha ampliada') : 'Racha mantenida'}</p>
            <p class="stat__valor"><span aria-hidden="true">🔥</span> ${r.rachaDespues} ${r.rachaDespues === 1 ? 'día' : 'días'}</p>
          </div>
        </div>

        <div class="tarjeta fin__valoracion">
          <p class="etiqueta">Valoración de ${esc(r.curso.nombre)}</p>
          ${barraValoracion(r.valoracionDespues)}
          <p class="fin__subida">${subida > 0 ? `▲ +${subida} (antes ${r.valoracionAntes})` : 'Se mantiene: repite para mejorar tu mejor marca'}</p>
        </div>

        ${r.perfecta && !r.esRepaso ? `<p class="fin__bonus">Bonus de sesión perfecta: +${Progreso.XP.bonusPerfecta} XP</p>` : ''}

        <div class="fin__acciones">
          <a class="boton boton--primario boton--ancho" href="#/camino/${r.curso.id}">Continuar</a>
          <a class="boton boton--texto" href="#/progreso">Ver mi progreso</a>
        </div>
      </div>`;
    mostrar('fin');
    $('#pantalla-fin .boton--primario').focus();
  }

  /* ---------- Progreso ---------- */
  function anillo(v, color) {
    const r = 52, c = 2 * Math.PI * r;
    return `
      <svg class="anillo" viewBox="0 0 120 120" role="img" aria-label="Valoración ${v} de 100">
        <circle cx="60" cy="60" r="${r}" class="anillo__fondo"/>
        <circle cx="60" cy="60" r="${r}" class="anillo__valor" style="stroke:${esc(color)}"
                stroke-dasharray="${(c * v) / 100} ${c}" transform="rotate(-90 60 60)"/>
        <text x="60" y="58" class="anillo__num">${v}</text>
        <text x="60" y="78" class="anillo__de">de 100</text>
      </svg>`;
  }

  function pintarProgreso() {
    const cursos = Datos.cursos();
    $('#pantalla-progreso').innerHTML = `
      <header class="cabecera">
        <h1 class="cabecera__titulo">Tu progreso</h1>
        ${chipsCabecera()}
      </header>

      <div class="stats stats--progreso">
        <div class="stat stat--racha"><p class="stat__etq">Racha actual</p><p class="stat__valor">🔥 ${Progreso.rachaActual()}</p></div>
        <div class="stat stat--racha"><p class="stat__etq">Mejor racha</p><p class="stat__valor">🏅 ${Progreso.mejorRacha}</p></div>
        <div class="stat stat--xp"><p class="stat__etq">XP total</p><p class="stat__valor">⚡ ${Progreso.xpTotal}</p></div>
      </div>

      <h2 class="seccion-titulo">Valoración por curso</h2>
      ${cursos.map(c => {
        const v = Progreso.valoracion(c);
        const { aciertos, respondidas } = Progreso.aciertosTotales(c);
        const total = c.lecciones.length;
        return `
          <article class="tarjeta valoracion-curso">
            ${anillo(v, c.color || '#6C5CE7')}
            <div>
              <p class="curso__nombre">${esc(c.icono || '')} ${esc(c.nombre)}</p>
              ${total ? `
                <p class="curso__meta">${Progreso.leccionesCompletadas(c)} de ${total} lecciones completadas</p>
                <p class="curso__meta">${respondidas ? `${aciertos} de ${respondidas} respuestas correctas (${Math.round(100 * aciertos / respondidas)} %)` : 'Aún sin respuestas'}</p>
                ${c.id === 'ruby' ? '<p class="curso__meta curso__meta--meta">Meta: 100 antes del examen de LPP (15 de enero)</p>' : ''}`
              : '<p class="curso__meta">Contenido en preparación (Fase 2)</p>'}
            </div>
          </article>`;
      }).join('')}

      <details class="tarjeta como-se-calcula">
        <summary>¿Cómo se calcula la valoración?</summary>
        <p>Cada lección aporta su <strong>mejor</strong> porcentaje de aciertos. La valoración es la media
        de todas las lecciones del curso, de 1 a 100. Como cuenta tu mejor marca, nunca baja por un mal día.</p>
      </details>

      ${Progreso.almacenamientoDisponible ? '' : '<p class="aviso aviso--mal">Este navegador no permite guardar datos: el progreso se perderá al cerrar.</p>'}

      <button class="boton boton--peligro" id="reiniciar">Borrar todo el progreso</button>`;

    $('#reiniciar').onclick = () => {
      if (confirm('¿Seguro que quieres borrar todo tu progreso? No se puede deshacer.')) {
        Progreso.reiniciar();
        pintarProgreso();
      }
    };
    mostrar('progreso');
  }

  /* ---------- Router ---------- */
  function enrutar() {
    const [, pantalla, a, b] = (location.hash || '#/inicio').split('/');
    switch (pantalla) {
      case 'camino': return pintarCamino(a);
      case 'leccion': return abrirLeccion(a, b);
      case 'fin': return pintarFin();
      case 'progreso': return pintarProgreso();
      default: return pintarInicio();
    }
  }

  async function arrancar() {
    Progreso.cargar();
    try {
      await Datos.cargar();
    } catch (e) {
      console.error(e);
      $('#pantalla-inicio').innerHTML = `
        <div class="aviso aviso--mal">
          <p><strong>No se pudo cargar el contenido.</strong></p>
          <p>Abre la app con un servidor local (por ejemplo <code>python3 -m http.server</code>)
          en vez de hacer doble clic en index.html: los navegadores no dejan leer los JSON desde file://.</p>
        </div>`;
      mostrar('inicio');
      return;
    }
    window.addEventListener('hashchange', enrutar);
    enrutar();

    // PWA: el service worker solo funciona en https o en localhost
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker no registrado:', e));
    }
  }

  return { arrancar };
})();

App.arrancar();
