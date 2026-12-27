/* vistas/estadisticas.js — Progreso general, últimos 7 días, dominio por tema y exámenes. */
(() => {
  const { esc, $, Vistas } = UI;
  const ESTADO_TEMA = {
    dominado: ['Dominado', 'ok'], progreso: ['En progreso', 'medio'], repasar: ['Repasar', 'mal'], nuevo: ['Sin empezar', 'nuevo']
  };
  const coma = n => String(n).replace('.', ',');

  /* Barras de los últimos 7 días (preguntas respondidas) con la meta diaria como referencia. */
  function semana() {
    const meta = Ajustes.get('metaDiaria');
    const hoy = Progreso.claveDia();
    const dias = Array.from({ length: 7 }, (_, i) => Progreso.sumarDias(hoy, i - 6));
    const valores = dias.map(d => Progreso.dias[d]?.preguntas ?? (Progreso.diasActivos.includes(d) ? null : 0));
    const tope = Math.max(meta * 1.25, ...valores.map(v => v || 0), 1);
    const total = valores.reduce((s, v) => s + (v || 0), 0);
    return `
      <section class="tarjeta semana">
        <div class="semana__cabeza">
          <h2 class="tarjeta__titulo">Últimos 7 días</h2>
          <p class="semana__total"><b class="num">${total}</b> preguntas</p>
        </div>
        <div class="semana__grafico" role="img" aria-label="Preguntas por día en los últimos 7 días; meta ${meta}">
          <span class="semana__meta" style="bottom:${(meta / tope) * 100}%"><span>meta ${meta}</span></span>
          ${dias.map((d, i) => {
            const v = valores[i];
            const f = Progreso.deClave(d);
            const etiqueta = UI.DIAS_SEMANA[f.getDay()].slice(0, 2);
            const titulo = v === null ? `${UI.fechaLarga(d)}: sesión hecha (sin detalle)` : `${UI.fechaLarga(d)}: ${v} preguntas`;
            const alto = v === null ? 8 : v ? Math.max(4, (v / tope) * 100) : 0;
            return `
              <div class="semana__col ${d === hoy ? 'semana__col--hoy' : ''}" title="${esc(titulo)}">
                <span class="semana__valor num">${d === hoy || v >= meta ? (v ?? '✓') : ''}</span>
                <span class="semana__barra ${v >= meta ? 'semana__barra--meta' : ''} ${v === null ? 'semana__barra--antigua' : ''}" style="height:${alto}%"></span>
                <span class="semana__dia">${d === hoy ? 'hoy' : etiqueta}</span>
              </div>`;
          }).join('')}
        </div>
      </section>`;
  }

  function falladas(c) {
    const n = Progreso.numFalladas(c);
    if (!n) return '';
    return `
      <div class="falladas-fila">
        <span class="falladas-cta__icono" style="width:40px;height:40px;font-size:1.15rem;border-radius:12px">${Iconos.repetir}</span>
        <p><b>${n} ${n === 1 ? 'pregunta fallada' : 'preguntas falladas'}</b><small>Primero las que más fallas y las más recientes</small></p>
        <a class="boton boton--primario" href="#/leccion/${c.id}/falladas/estadisticas">Repasar</a>
      </div>`;
  }

  function cursoStats(c) {
    if (!c.lecciones.length) return '';
    const v = Progreso.valoracion(c);
    const temas = Progreso.dominioTemas(c);
    const empezados = temas.filter(t => t.vistas);
    const flojo = empezados.filter(t => t.estado !== 'dominado').sort((a, b) => a.dominio - b.dominio)[0];
    return `
      <article class="tarjeta stats-curso" style="--c:${esc(c.color)}">
        <header class="stats-curso__cabeza">
          ${UI.anillo(v, c.color, { tam: 96 })}
          <div>
            <p class="curso__nombre">${esc(c.nombre)}</p>
            <p class="curso__meta">${Progreso.leccionesCompletadas(c)} de ${c.lecciones.length} lecciones · ${Progreso.puntosValoracion(c)} de ${Progreso.metaValoracion(c)} puntos</p>
            ${c.id === 'ruby' ? '<p class="curso__meta curso__meta--meta">Meta: 100 antes del examen de LPP (15 de enero)</p>' : ''}
          </div>
        </header>
        ${flojo ? `
          <a class="recomendacion" href="#/leccion/${c.id}/tema-${flojo.unidad.id}">
            <span class="recomendacion__icono">${Iconos.diana}</span>
            <span><b>Te conviene repasar ${esc(flojo.unidad.titulo)}</b><small>${esc(flojo.unidad.subtitulo || '')} · ${Math.round(flojo.dominio * 100)} % de dominio</small></span>
            ${Iconos.flecha}
          </a>` : ''}
        ${falladas(c)}
        <h3 class="etiqueta">Dominio por tema</h3>
        <ul class="temas">
          ${temas.map(t => {
            const [texto, clase] = ESTADO_TEMA[t.estado];
            const puede = Progreso.preguntasRepasoTema(c, t.unidad.id, 1).length > 0;
            return `
              <li class="tema tema--${clase}">
                <div class="tema__info">
                  <p class="tema__nombre"><b>${esc(t.unidad.titulo)}</b> ${esc(t.unidad.subtitulo || '')}</p>
                  <div class="tema__fila">
                    ${UI.barra(t.dominio, 'barra--' + clase)}
                    <span class="tema__pct num">${Math.round(t.dominio * 100)} %</span>
                  </div>
                  <p class="tema__meta"><span class="pildora pildora--${clase}">${texto}</span>
                    ${t.vistas}/${t.total} vistas${t.falladas ? ` · ${t.falladas} por corregir` : ''}</p>
                </div>
                ${puede ? `<a class="boton-icono boton-icono--peq" href="#/leccion/${c.id}/tema-${t.unidad.id}" aria-label="Repasar ${esc(t.unidad.titulo)}" title="Repasar este tema">${Iconos.repetir}</a>` : ''}
              </li>`;
          }).join('')}
        </ul>
      </article>`;
  }

  function examenes() {
    const lista = Progreso.examenes;
    if (!lista.length) return '';
    const mejor = Math.max(...lista.map(e => e.nota));
    const media = lista.reduce((s, e) => s + e.nota, 0) / lista.length;
    return `
      <section class="tarjeta">
        <h2 class="tarjeta__titulo">${Iconos.cronometro} Modo examen LPP</h2>
        <div class="mini-stats">
          <div><b class="num">${lista.length}</b><span>exámenes</span></div>
          <div><b class="num">${coma(mejor)}</b><span>mejor nota</span></div>
          <div><b class="num">${coma(Math.round(media * 10) / 10)}</b><span>nota media</span></div>
        </div>
        <ul class="historial">
          ${lista.slice(-5).reverse().map(e => `
            <li><span>${esc(UI.fechaLarga(e.dia))} · ${esc(e.hora)}</span><span class="num">${e.aciertos}/${e.total}</span>
              <b class="nota nota--${e.nota >= 5 ? 'ok' : 'mal'} num">${coma(e.nota)}</b></li>`).join('')}
        </ul>
        <a class="boton boton--secundario boton--ancho" href="#/examen">${Iconos.play} Hacer otro examen</a>
      </section>`;
  }

  Vistas.estadisticas = function () {
    const t = Progreso.totales;
    const pct = t.respondidas ? Math.round((100 * t.aciertos) / t.respondidas) : 0;
    $('#pantalla-estadisticas').innerHTML = `
      ${UI.cabecera({ titulo: 'Estadísticas' })}
      <div class="baldosas">
        <div class="baldosa baldosa--racha"><span class="baldosa__icono">${Iconos.fuego}</span><b class="num">${Progreso.rachaActual()}</b><span>racha</span></div>
        <div class="baldosa baldosa--xp"><span class="baldosa__icono">${Iconos.rayo}</span><b class="num">${Progreso.xpTotal}</b><span>XP total</span></div>
        <div class="baldosa baldosa--ok"><span class="baldosa__icono">${Iconos.diana}</span><b class="num">${pct} %</b><span>aciertos</span></div>
        <div class="baldosa baldosa--violeta"><span class="baldosa__icono">${Iconos.check}</span><b class="num">${t.respondidas}</b><span>respuestas</span></div>
      </div>
      ${semana()}
      <h2 class="seccion-titulo">Por curso</h2>
      ${Datos.cursos().map(cursoStats).join('')}
      ${examenes()}
      <details class="tarjeta como-se-calcula">
        <summary>¿Cómo se calculan la valoración y el dominio?</summary>
        <p><b>Valoración (1-100)</b> = puntos ÷ meta del curso × 100. Los puntos son la suma de tu <b>mejor</b> número de aciertos
        en cada lección; la meta es fija (Ruby ${Datos.curso('ruby')?.metaValoracion ?? '-'}, C++ ${Datos.curso('cpp')?.metaValoracion ?? '-'}, SQL ${Datos.curso('sql')?.metaValoracion ?? '-'} aciertos).
        Por eso no baja por un mal día ni cuando se añaden lecciones nuevas.</p>
        <p><b>Dominio de un tema</b>: cada pregunta vale 1 si la última vez la acertaste, 0,4 si la has acertado alguna vez
        pero la última la fallaste y 0 si aún no la has acertado. Por debajo del 50 % el tema aparece como «Repasar».</p>
      </details>`;
    App.mostrar('estadisticas');
  };
})();
