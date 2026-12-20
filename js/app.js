/* app.js — Navegación entre pantallas.
 *
 * Rutas (en el hash de la URL, así funciona el botón "atrás" del móvil):
 *   #/inicio                      Pantalla de inicio
 *   #/camino/<curso>              Camino de nodos de un curso
 *   #/leccion/<curso>/<leccion>   Presentación de la lección y, al pulsar Empezar, la lección
 *                                 ("repaso" = todas las preguntas del curso)
 *   #/fin                         Fin de sesión (solo justo después de una lección)
 *   #/progreso                    Progreso y valoración 1-100
 */
const App = (() => {
  const NOMBRE_APP = 'CodeStreak';   // provisional: el nombre sigue abierto (apartado 11)
  const esc = s => Resaltado.escapar(s);
  const $ = sel => document.querySelector(sel);
  const pantallas = ['inicio', 'camino', 'leccion', 'fin', 'progreso'];
  let ultimoResultado = null;

  /* ---------- Utilidades de interfaz ---------- */
  function mostrar(nombre) {
    for (const p of pantallas) $(`#pantalla-${p}`).hidden = p !== nombre;
    $('#nav').hidden = !['inicio', 'progreso', 'camino'].includes(nombre);
    document.querySelectorAll('#nav a').forEach(a => {
      const activo = a.dataset.pantalla === nombre || (nombre === 'camino' && a.dataset.pantalla === 'inicio');
      a.classList.toggle('nav__item--activo', activo);
      if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }
  const ir = ruta => { location.hash = ruta; };

  function chipsCabecera() {
    const hoy = Progreso.sesionHechaHoy();
    return `
      <div class="chips">
        <span class="chip chip--racha ${hoy ? 'chip--on' : ''}" title="Días seguidos con sesión">
          ${Iconos.fuego}<b>${Progreso.rachaActual()}</b><span class="sr"> días de racha</span>
        </span>
        <span class="chip chip--xp" title="Puntos de experiencia">
          ${Iconos.rayo}<b>${Progreso.xpTotal}</b><span class="sr"> XP</span>
        </span>
      </div>`;
  }

  const barraValoracion = v => `
    <div class="valoracion">
      <div class="valoracion__barra" role="meter" aria-valuemin="1" aria-valuemax="100" aria-valuenow="${v}" aria-label="Valoración">
        <div class="valoracion__relleno" style="width:${v}%"></div>
      </div>
      <span class="valoracion__num">${v}<small>/100</small></span>
    </div>`;

  const colorCurso = c => esc(c.color || '#3D8BFF');

  /* ---------- Inicio ---------- */
  function pintarInicio() {
    const racha = Progreso.rachaActual();
    const hoy = Progreso.sesionHechaHoy();

    $('#pantalla-inicio').innerHTML = `
      <header class="cabecera">
        <a class="logo" href="#/inicio" aria-label="${NOMBRE_APP}, inicio">
          <span class="logo__marca" aria-hidden="true">${Iconos.codigo}</span>
          <span class="logo__txt">Code<span>Streak</span></span>
        </a>
        ${chipsCabecera()}
      </header>

      <section class="tarjeta racha ${hoy ? 'racha--hecha' : ''}">
        <span class="racha__fuego">${Iconos.fuego}</span>
        <div class="racha__info">
          <p class="racha__num">${racha} ${racha === 1 ? 'día' : 'días'} de racha</p>
          <p class="racha__txt">${hoy ? '¡Sesión de hoy hecha! Sigue así.'
            : racha > 0 ? 'Haz una lección hoy para no perderla.' : 'Completa una lección para encenderla.'}</p>
        </div>
        <a class="racha__ir" href="#/progreso" aria-label="Ver progreso">${Iconos.flecha}</a>
      </section>

      <h2 class="seccion-titulo">Tus cursos</h2>
      ${Datos.cursos().map(c => {
        const total = c.lecciones.length;
        const hechas = Progreso.leccionesCompletadas(c);
        const siguiente = Progreso.leccionActual(c);
        const v = Progreso.valoracion(c);
        let accion;
        if (!total) accion = `<a class="boton boton--secundario" href="#/camino/${c.id}">Ver camino</a>`;
        else if (siguiente) accion = `<a class="boton boton--primario" href="#/leccion/${c.id}/${siguiente.id}">${Iconos.play} ${hechas ? 'Continuar' : 'Empezar'}</a>`;
        else accion = `<a class="boton boton--primario" href="#/leccion/${c.id}/repaso">${Iconos.play} Sesión de repaso</a>`;
        return `
          <article class="tarjeta curso" style="--c:${colorCurso(c)}">
            <a class="curso__cabeza" href="#/camino/${c.id}">
              ${Iconos.hexagono(c.sigla || c.nombre.slice(0, 2), c.color || '#3D8BFF')}
              <span class="curso__titulos">
                <span class="curso__nombre">${esc(c.nombre)}</span>
                <span class="curso__desc">${esc(c.descripcion || '')}</span>
              </span>
              <span class="curso__ir">${Iconos.flecha}</span>
            </a>
            <p class="etiqueta">Valoración</p>
            ${barraValoracion(v)}
            <p class="curso__meta">${total ? `${hechas} de ${total} lecciones completadas` : 'Contenido en preparación'}</p>
            <div class="curso__acciones">${accion}</div>
          </article>`;
      }).join('')}`;
    mostrar('inicio');
  }

  /* ---------- Camino de nodos ---------- */
  const DESPLAZAMIENTOS = [0, 64, 96, 64, 0, -64, -96, -64];   // camino serpenteante (px)

  function pintarCamino(cursoId) {
    const c = Datos.curso(cursoId);
    if (!c) return ir('#/inicio');
    let n = 0, numLeccion = 0;

    const nodo = ({ estado, icono, nombre, detalle, href, burbuja }) => {
      const x = DESPLAZAMIENTOS[n++ % DESPLAZAMIENTOS.length];
      const circulo = `<span class="nodo__circulo">${icono}</span>`;
      return `
        <li class="nodo nodo--${estado}" style="--x:${x}px">
          ${burbuja ? `<span class="nodo__burbuja">${burbuja}</span>` : ''}
          ${href ? `<a class="nodo__boton" href="${href}" aria-label="${esc(nombre)}: ${esc(detalle)}">${circulo}</a>`
                 : `<span class="nodo__boton" role="img" aria-label="${esc(nombre)}: ${esc(detalle)}">${circulo}</span>`}
          <span class="nodo__nombre">${esc(nombre)}<small>${esc(detalle)}</small></span>
        </li>`;
    };

    const unidadesHtml = c.unidades.map(u => {
      const hechas = u.lecciones.filter(l => ['completada', 'dominada'].includes(Progreso.estadoLeccion(c, l.id))).length;
      const nodos = !u.lecciones.length
        ? nodo({ estado: 'proximo', icono: Iconos.candado, nombre: 'Próximamente', detalle: 'sin preguntas todavía' })
        : u.lecciones.map(l => {
            numLeccion++;
            const est = Progreso.estadoLeccion(c, l.id);
            const icono = { dominada: Iconos.corona, completada: Iconos.check, actual: Iconos.estrella, bloqueada: Iconos.candado }[est];
            const texto = { dominada: 'dominada', completada: 'completada', actual: 'siguiente', bloqueada: 'bloqueada' }[est];
            return nodo({
              estado: est, icono, nombre: `${numLeccion}. ${l.titulo}`,
              detalle: `${l.preguntas.length} preguntas · ${texto}`,
              href: est === 'bloqueada' ? null : `#/leccion/${c.id}/${l.id}`,
              burbuja: est === 'actual' ? 'EMPEZAR' : null
            });
          }).join('');
      return `
        <section class="unidad ${u.lecciones.length ? '' : 'unidad--proxima'}">
          <header class="unidad__cabecera">
            <div>
              <p class="unidad__titulo">${esc(u.titulo)}</p>
              <p class="unidad__sub">${esc(u.subtitulo || '')}</p>
            </div>
            ${u.lecciones.length ? `<span class="unidad__cuenta">${hechas}/${u.lecciones.length}</span>` : ''}
          </header>
          <ol class="camino">${nodos}</ol>
        </section>`;
    }).join('');

    const todoHecho = c.lecciones.length && !Progreso.leccionActual(c);
    const pantalla = $('#pantalla-camino');
    pantalla.style.setProperty('--c', c.color || '#3D8BFF');
    pantalla.innerHTML = `
      <header class="cabecera cabecera--fija">
        <a class="boton-icono" href="#/inicio" aria-label="Volver al inicio">${Iconos.volver}</a>
        <h1 class="cabecera__titulo">${esc(c.nombre)}</h1>
        ${chipsCabecera()}
      </header>
      ${todoHecho ? `
        <div class="tarjeta aviso aviso--ok">
          <p>¡Has completado todas las lecciones disponibles!</p>
          <a class="boton boton--primario" href="#/leccion/${c.id}/repaso">${Iconos.play} Repasar todo</a>
        </div>` : ''}
      ${!c.lecciones.length ? '<p class="tarjeta aviso">Este curso todavía no tiene preguntas.</p>' : ''}
      <p class="ayuda-camino">Toca una lección completada para repasarla (suma la mitad de XP).</p>
      ${unidadesHtml}`;
    mostrar('camino');
  }

  /* ---------- Presentación de la lección y lección ---------- */
  function barajar(lista) {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function datosLeccion(c, leccionId) {
    if (leccionId === 'repaso') {
      const preguntas = c.lecciones.flatMap(l => l.preguntas);
      return preguntas.length ? {
        titulo: 'Repaso del curso', descripcion: `Diez preguntas al azar de todo ${c.nombre}.`,
        objetivos: ['Repasar lo aprendido', 'Mejorar tu mejor marca'],
        preguntas: barajar(preguntas).slice(0, 10), numero: null
      } : null;
    }
    const l = Datos.leccion(c.id, leccionId);
    if (!l || Progreso.estadoLeccion(c, l.id) === 'bloqueada') return null;
    return { ...l, numero: c.lecciones.indexOf(l) + 1 };
  }

  function abrirLeccion(cursoId, leccionId) {
    const c = Datos.curso(cursoId);
    if (!c) return ir('#/inicio');
    const l = datosLeccion(c, leccionId);
    if (!l) return ir(`#/camino/${cursoId}`);

    const tipos = new Set(l.preguntas.map(p => p.tipo));
    const pantalla = $('#pantalla-leccion');
    pantalla.style.setProperty('--c', c.color || '#3D8BFF');
    pantalla.innerHTML = `
      <div class="intro">
        <header class="cabecera">
          <a class="boton-icono" href="#/camino/${c.id}" aria-label="Volver al camino">${Iconos.volver}</a>
        </header>
        <div class="intro__emblema" aria-hidden="true">${Iconos.codigo}</div>
        <p class="intro__num">${l.numero ? `Lección ${l.numero}` : 'Repaso'} · ${esc(c.nombre)}</p>
        <h1 class="intro__titulo">${esc(l.titulo)}</h1>
        ${l.descripcion ? `<p class="intro__desc">${esc(l.descripcion)}</p>` : ''}
        ${l.objetivos?.length ? `
          <section class="tarjeta objetivos">
            <h2 class="objetivos__titulo">${Iconos.diana} Objetivos</h2>
            <ul>${l.objetivos.map(o => `<li>${Iconos.check}<span>${esc(o)}</span></li>`).join('')}</ul>
          </section>` : ''}
        <p class="intro__meta">${l.preguntas.length} preguntas · ${tipos.size} tipos de ejercicio</p>
        <button type="button" class="boton boton--primario boton--ancho" id="empezar">${Iconos.play} Empezar lección</button>
      </div>`;
    mostrar('leccion');
    const empezar = $('#empezar');
    empezar.focus({ preventScroll: true });
    empezar.onclick = () => Leccion.iniciar({
      contenedor: pantalla,
      preguntas: l.preguntas,
      titulo: l.titulo,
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
    const titulo = r.perfecta ? '¡Sesión perfecta!' : pct >= 70 ? '¡Lección completada!' : '¡Lección terminada!';
    const subida = r.valoracionDespues - r.valoracionAntes;

    $('#pantalla-fin').innerHTML = `
      <div class="fin">
        <div class="confeti" aria-hidden="true">${'<i></i>'.repeat(24)}</div>
        <div class="fin__emblema" aria-hidden="true">${r.perfecta ? Iconos.trofeo : Iconos.check}</div>
        <h1 class="fin__titulo">${titulo}</h1>
        <p class="fin__sub">${esc(r.curso.nombre)}${r.esRepaso ? ' · repaso' : ''}</p>

        <div class="stats">
          <div class="stat stat--xp"><p class="stat__etq">XP ganada</p><p class="stat__valor">${Iconos.rayo} +${r.xp}</p></div>
          <div class="stat stat--aciertos"><p class="stat__etq">Aciertos</p><p class="stat__valor">${Iconos.diana} ${r.aciertos}/${r.total}</p></div>
          <div class="stat stat--racha">
            <p class="stat__etq">${r.rachaNueva ? (r.rachaDespues === 1 ? 'Racha activada' : 'Racha ampliada') : 'Racha mantenida'}</p>
            <p class="stat__valor">${Iconos.fuego} ${r.rachaDespues}</p>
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
    const r = 52, c = 2 * Math.PI * r, id = 'an' + Math.random().toString(36).slice(2, 7);
    return `
      <svg class="anillo" viewBox="0 0 120 120" role="img" aria-label="Valoración ${v} de 100">
        <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${esc(color)}"/><stop offset="1" stop-color="#7B5CFF"/></linearGradient></defs>
        <circle cx="60" cy="60" r="${r}" class="anillo__fondo"/>
        <circle cx="60" cy="60" r="${r}" class="anillo__valor" stroke="url(#${id})"
                stroke-dasharray="${(c * v) / 100} ${c}" transform="rotate(-90 60 60)"/>
        <text x="60" y="62" class="anillo__num">${v}</text>
        <text x="60" y="82" class="anillo__de">de 100</text>
      </svg>`;
  }

  function pintarProgreso() {
    $('#pantalla-progreso').innerHTML = `
      <header class="cabecera">
        <h1 class="cabecera__titulo">Tu progreso</h1>
        ${chipsCabecera()}
      </header>

      <div class="stats">
        <div class="stat stat--racha"><p class="stat__etq">Racha</p><p class="stat__valor">${Iconos.fuego} ${Progreso.rachaActual()}</p></div>
        <div class="stat stat--aciertos"><p class="stat__etq">Mejor racha</p><p class="stat__valor">${Iconos.trofeo} ${Progreso.mejorRacha}</p></div>
        <div class="stat stat--xp"><p class="stat__etq">XP total</p><p class="stat__valor">${Iconos.rayo} ${Progreso.xpTotal}</p></div>
      </div>

      <h2 class="seccion-titulo">Valoración por curso</h2>
      ${Datos.cursos().map(c => {
        const v = Progreso.valoracion(c);
        const { aciertos, respondidas } = Progreso.aciertosTotales(c);
        const total = c.lecciones.length;
        return `
          <article class="tarjeta valoracion-curso">
            ${anillo(v, c.color || '#3D8BFF')}
            <div>
              <p class="curso__nombre">${esc(c.nombre)}</p>
              ${total ? `
                <p class="curso__meta">${Progreso.leccionesCompletadas(c)} de ${total} lecciones completadas</p>
                <p class="curso__meta">${respondidas ? `${aciertos} de ${respondidas} respuestas correctas (${Math.round(100 * aciertos / respondidas)} %)` : 'Aún sin respuestas'}</p>
                ${c.id === 'ruby' ? '<p class="curso__meta curso__meta--meta">Meta: 100 antes del examen de LPP (15 de enero)</p>' : ''}`
              : '<p class="curso__meta">Contenido en preparación</p>'}
            </div>
          </article>`;
      }).join('')}

      <details class="tarjeta como-se-calcula">
        <summary>¿Cómo se calcula la valoración?</summary>
        <p>Cada lección aporta su <strong>mejor</strong> porcentaje de aciertos. La valoración es la media de todas
        las lecciones del curso, de 1 a 100. Como cuenta tu mejor marca, nunca baja por un mal día; sí se reajusta
        cuando el curso gana lecciones nuevas.</p>
      </details>

      ${Progreso.almacenamientoDisponible ? '' : '<p class="tarjeta aviso aviso--mal">Este navegador no permite guardar datos: el progreso se perderá al cerrar.</p>'}
      <button type="button" class="boton boton--peligro" id="reiniciar">Borrar todo el progreso</button>`;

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
        <div class="tarjeta aviso aviso--mal">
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
