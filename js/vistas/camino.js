/* vistas/camino.js — Camino de nodos, presentación de la lección y fin de sesión. */
(() => {
  const { esc, $, Vistas } = UI;
  let ultimoResultado = null;

  /* ---------- Camino de nodos ---------- */
  const DESPLAZAMIENTOS = [0, 64, 96, 64, 0, -64, -96, -64];   // camino serpenteante (px)

  Vistas.camino = function (cursoId) {
    const c = Datos.curso(cursoId);
    if (!c) return App.ir('#/inicio');
    let n = 0, numLeccion = 0;

    const nodo = ({ estado, icono, nombre, detalle, href, burbuja, numero }) => {
      const x = DESPLAZAMIENTOS[n++ % DESPLAZAMIENTOS.length];
      const circulo = `<span class="nodo__circulo">${icono}${numero ? `<span class="nodo__num num">${numero}</span>` : ''}</span>`;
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
              estado: est, icono, numero: numLeccion, nombre: l.titulo,
              detalle: `Lección ${numLeccion} · ${l.preguntas.length} preguntas · ${texto}`,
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
            ${u.lecciones.length ? `<span class="unidad__cuenta num">${hechas}/${u.lecciones.length}</span>` : ''}
          </header>
          <ol class="camino">${nodos}</ol>
        </section>`;
    }).join('');

    const todoHecho = c.lecciones.length && !Progreso.leccionActual(c);
    const pantalla = $('#pantalla-camino');
    pantalla.style.setProperty('--c', c.color || '#3D8BFF');
    pantalla.innerHTML = `
      ${UI.cabecera({ titulo: c.nombre, volver: '#/inicio' })}
      ${todoHecho ? `
        <div class="tarjeta aviso aviso--ok">
          <p>¡Has completado todas las lecciones disponibles!</p>
          <a class="boton boton--primario" href="#/leccion/${c.id}/repaso">${Iconos.play} Repasar todo</a>
        </div>` : ''}
      ${!c.lecciones.length ? '<p class="tarjeta aviso">Este curso todavía no tiene preguntas.</p>' : ''}
      <p class="ayuda-camino">Toca una lección completada para repasarla (suma la mitad de XP).</p>
      ${unidadesHtml}`;
    App.mostrar('camino');
  };

  /* ---------- Presentación de la lección ---------- */
  function datosLeccion(c, leccionId) {
    if (leccionId === 'repaso') {
      const preguntas = c.lecciones.flatMap(l => l.preguntas);
      return preguntas.length ? {
        tipo: 'repaso', titulo: 'Repaso del curso', descripcion: `Diez preguntas al azar de todo ${c.nombre}.`,
        objetivos: ['Repasar lo aprendido', 'Mantener la racha'], preguntas: UI.barajar(preguntas).slice(0, 10)
      } : null;
    }
    if (leccionId === 'falladas') {
      const preguntas = Progreso.preguntasFalladas(c);
      return preguntas.length ? {
        tipo: 'falladas', titulo: 'Repasar falladas', etiqueta: 'Tus fallos',
        descripcion: 'Las preguntas que has fallado, primero las que más veces fallaste y las más recientes. Al acertarlas salen de la lista.',
        objetivos: ['Corregir tus errores', 'Que no se te vuelvan a escapar'], preguntas
      } : null;
    }
    if (leccionId?.startsWith('tema-')) {
      const u = c.unidades.find(x => x.id === leccionId.slice(5));
      const preguntas = u ? UI.barajar(Progreso.preguntasRepasoTema(c, u.id)) : [];
      return preguntas.length ? {
        tipo: 'tema', titulo: `Repaso: ${u.subtitulo || u.titulo}`, etiqueta: u.titulo,
        descripcion: 'Primero las preguntas que fallaste la última vez y luego las que menos dominas.',
        objetivos: ['Corregir tus fallos', 'Subir el dominio del tema'], preguntas
      } : null;
    }
    const l = Datos.leccion(c.id, leccionId);
    if (!l || Progreso.estadoLeccion(c, l.id) === 'bloqueada') return null;
    return { ...l, tipo: 'leccion', numero: c.lecciones.indexOf(l) + 1 };
  }

  Vistas.introLeccion = function (cursoId, leccionId, desde) {
    const c = Datos.curso(cursoId);
    if (!c) return App.ir('#/inicio');
    const l = datosLeccion(c, leccionId);
    if (!l) return App.ir(`#/camino/${cursoId}`);

    const tipos = new Set(l.preguntas.map(p => p.tipo));
    const volver = l.tipo === 'tema' || desde === 'estadisticas' ? '#/estadisticas'
      : l.tipo === 'falladas' ? '#/inicio' : `#/camino/${c.id}`;
    const pantalla = $('#pantalla-leccion');
    pantalla.style.setProperty('--c', c.color || '#3D8BFF');
    pantalla.innerHTML = `
      <div class="intro">
        <header class="cabecera">
          <a class="boton-icono" href="${volver}" aria-label="Volver">${Iconos.volver}</a>
        </header>
        <div class="intro__emblema" aria-hidden="true">${Iconos.codigo}</div>
        <p class="intro__num">${l.numero ? `Lección ${l.numero}` : l.etiqueta ? esc(l.etiqueta) : 'Repaso'} · ${esc(c.nombre)}</p>
        <h1 class="intro__titulo">${esc(l.titulo)}</h1>
        ${l.descripcion ? `<p class="intro__desc">${esc(l.descripcion)}</p>` : ''}
        ${l.objetivos?.length ? `
          <section class="tarjeta objetivos">
            <h2 class="objetivos__titulo">${Iconos.diana} Objetivos</h2>
            <ul>${l.objetivos.map(o => `<li><span class="objetivos__check">${Iconos.check}</span><span>${esc(o)}</span></li>`).join('')}</ul>
          </section>` : ''}
        <p class="intro__meta">${l.preguntas.length} preguntas · ${tipos.size} ${tipos.size === 1 ? 'tipo' : 'tipos'} de ejercicio</p>
        <button type="button" class="boton boton--primario boton--ancho" id="empezar">${Iconos.play} Empezar ${l.tipo === 'leccion' ? 'lección' : 'repaso'}</button>
      </div>`;
    App.mostrar('leccion');
    const empezar = $('#empezar');
    empezar.focus({ preventScroll: true });
    empezar.onclick = () => Leccion.iniciar({
      contenedor: pantalla,
      preguntas: l.preguntas,
      titulo: l.titulo,
      alSalir: () => App.ir(volver),
      alTerminar: ({ aciertos, total, resultados }) => {
        const r = Progreso.registrarSesion({ curso: c, leccionId, tipo: l.tipo, titulo: l.titulo, aciertos, total, resultados });
        ultimoResultado = { ...r, curso: c, titulo: l.titulo, volver };
        location.replace('#/fin');
      }
    });
  };

  /* ---------- Fin de sesión ---------- */
  Vistas.fin = function () {
    const r = ultimoResultado;
    if (!r) return App.ir('#/inicio');
    ultimoResultado = { ...r, visto: true };
    const pct = Math.round((100 * r.aciertos) / r.total);
    const titulo = r.perfecta ? '¡Sesión perfecta!' : pct >= 70 ? '¡Bien hecho!' : '¡Sesión terminada!';
    const subida = r.valoracionDespues - r.valoracionAntes;
    const meta = Ajustes.get('metaDiaria'), hoy = Progreso.hoyDetalle().preguntas;

    $('#pantalla-fin').innerHTML = `
      <div class="fin">
        ${r.perfecta ? `<div class="confeti" aria-hidden="true">${'<i></i>'.repeat(24)}</div>` : ''}
        <div class="fin__emblema" aria-hidden="true">${r.perfecta ? Iconos.trofeo : Iconos.check}</div>
        <h1 class="fin__titulo">${titulo}</h1>
        <p class="fin__sub">${esc(r.titulo)} · ${esc(r.curso.nombre)}</p>

        <div class="stats">
          <div class="stat stat--xp"><p class="stat__etq">XP ganada</p><p class="stat__valor num">${Iconos.rayo} +${r.xp}</p></div>
          <div class="stat stat--aciertos"><p class="stat__etq">Aciertos</p><p class="stat__valor num">${Iconos.diana} ${r.aciertos}/${r.total}</p></div>
          <div class="stat stat--racha">
            <p class="stat__etq">${r.rachaNueva ? (r.rachaDespues === 1 ? 'Racha activada' : 'Racha ampliada') : 'Racha mantenida'}</p>
            <p class="stat__valor num">${Iconos.fuego} ${r.rachaDespues}</p>
          </div>
        </div>

        <div class="tarjeta fin__valoracion">
          <p class="etiqueta">Valoración de ${esc(r.curso.nombre)}</p>
          ${UI.barraValoracion(r.valoracionDespues)}
          <p class="fin__subida">${subida > 0 ? `▲ +${subida} (antes ${r.valoracionAntes})` : r.esRepaso ? 'Repaso: tu valoración cuenta tu mejor marca de cada lección' : 'Se mantiene: repite para mejorar tu mejor marca'}</p>
          <p class="etiqueta">Meta diaria</p>
          <div class="valoracion">${UI.barra(hoy / meta, hoy >= meta ? 'barra--ok' : '')}<span class="valoracion__num num">${Math.min(hoy, meta)}<small>/${meta}</small></span></div>
        </div>
        ${r.protectorGanado ? `<p class="fin__bonus">${Iconos.escudo} ¡${r.rachaDespues} días seguidos! Has ganado un protector de racha.</p>` : ''}
        ${r.falladasSuperadas ? `<p class="fin__bonus">${Iconos.check} ${r.falladasSuperadas === 1 ? 'Has superado 1 pregunta fallada' : `Has superado ${r.falladasSuperadas} preguntas falladas`}: salen de tu lista de repaso.</p>` : ''}
        ${r.tipo === 'falladas' && Progreso.numFalladas(r.curso) ? `<p class="fin__sub">${Progreso.numFalladas(r.curso) === 1 ? 'Te queda 1 fallada' : `Te quedan ${Progreso.numFalladas(r.curso)} falladas`} por repasar en ${esc(r.curso.nombre)}.</p>` : ''}
        ${r.perfecta && !r.esRepaso ? `<p class="fin__bonus">Bonus de sesión perfecta: +${Progreso.XP.bonusPerfecta} XP</p>` : ''}

        <div class="fin__acciones">
          <a class="boton boton--primario boton--ancho" href="${r.volver || `#/camino/${r.curso.id}`}">Continuar</a>
          <a class="boton boton--texto" href="#/estadisticas">Ver mis estadísticas</a>
        </div>
      </div>`;
    App.mostrar('fin');
    $('#pantalla-fin .boton--primario').focus();
    if (!r.visto) {
      Efectos.fin();
      UI.toast({ titulo: titulo, texto: r.tipo === 'leccion' ? 'Has completado la lección.' : 'Has completado el repaso.' });
      App.nuevosLogros();
    }
  };
})();
