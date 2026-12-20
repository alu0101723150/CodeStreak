/* vistas/examen.js — Modo examen LPP: contrarreloj mezclando temas de Ruby,
 * sin correcciones hasta el final, nota sobre 10 y revisión de cada pregunta. */
(() => {
  const { esc, $, Vistas } = UI;
  const FORMATOS = [
    { id: 'corto', preguntas: 10, minutos: 8, nombre: 'Rápido' },
    { id: 'normal', preguntas: 20, minutos: 15, nombre: 'Estándar' },
    { id: 'largo', preguntas: 30, minutos: 25, nombre: 'Completo' }
  ];
  let config = { formato: 'normal', unidades: null };
  let resultado = null;
  const coma = n => String(n).replace('.', ',');

  const curso = () => Datos.curso('ruby');

  /* Respuesta correcta a partir de los datos (para las preguntas que se quedaron sin responder). */
  function respuestaDe(p) {
    const cod = (t, lang = 'ruby') => `<div class="codigo"><pre><code>${Resaltado.html(t, Resaltado.detectar(t, lang))}</code></pre></div>`;
    switch (p.tipo) {
      case 'verdadero-falso': return `<b>${p.respuesta ? 'Verdadero' : 'Falso'}</b>`;
      case 'ordena-lineas': return cod(p.lineas.join('\n'));
      case 'rellena-hueco': return `<code class="en-linea">${esc([].concat(p.respuesta)[0])}</code>`;
      case 'empareja': return `<ul class="lista-pares">${p.pares.map(([a, b]) => `<li>${esc(a)} → ${esc(b)}</li>`).join('')}</ul>`;
      case 'escribe-codigo': return cod(p.solucion);
      default: return p.opciones ? `<code class="en-linea">${esc(p.opciones[p.respuesta])}</code>` : '';
    }
  }
  const unidadesConPreguntas = () => curso().unidades.filter(u => u.lecciones.length);

  /* Reparte las preguntas entre los temas elegidos por turnos, al azar dentro de cada tema. */
  function elegirPreguntas(unidades, n) {
    const bolsas = unidades.map(u => UI.barajar(u.lecciones.flatMap(l => l.preguntas)));
    const elegidas = [];
    for (let i = 0; elegidas.length < n && bolsas.some(b => b.length); i++) {
      const b = bolsas[i % bolsas.length];
      if (b.length) elegidas.push(b.pop());
    }
    return UI.barajar(elegidas);
  }

  function pintarConfig() {
    const us = unidadesConPreguntas();
    if (!config.unidades) config.unidades = us.map(u => u.id);
    const ultimo = Progreso.examenes.at(-1);
    $('#pantalla-examen').innerHTML = `
      ${UI.cabecera({ titulo: 'Modo examen LPP', volver: '#/inicio', conChips: false })}
      <section class="examen-portada">
        <div class="examen-portada__emblema" aria-hidden="true">${Iconos.cronometro}</div>
        <p class="intro__desc">Contrarreloj con preguntas de Ruby mezcladas. No verás si aciertas hasta el final:
        entonces tendrás tu <b>nota sobre 10</b> y la explicación de cada pregunta.</p>
      </section>

      <h2 class="seccion-titulo">Formato</h2>
      <div class="formatos" role="radiogroup" aria-label="Formato del examen">
        ${FORMATOS.map(f => `
          <label class="formato">
            <input type="radio" name="formato" value="${f.id}" ${config.formato === f.id ? 'checked' : ''}>
            <span class="formato__caja">
              <b>${f.nombre}</b>
              <span class="num">${f.preguntas} preguntas</span>
              <span class="formato__tiempo">${Iconos.reloj} ${f.minutos} min</span>
            </span>
          </label>`).join('')}
      </div>

      <h2 class="seccion-titulo">Temas</h2>
      <div class="temas-examen">
        ${us.map(u => `
          <label class="tema-check">
            <input type="checkbox" name="unidad" value="${u.id}" ${config.unidades.includes(u.id) ? 'checked' : ''}>
            <span class="tema-check__caja">${Iconos.check}</span>
            <span><b>${esc(u.titulo)}</b> ${esc(u.subtitulo || '')}<small>${u.lecciones.reduce((s, l) => s + l.preguntas.length, 0)} preguntas</small></span>
          </label>`).join('')}
      </div>
      <p class="ayuda" id="aviso-temas" hidden>Elige al menos un tema.</p>
      ${ultimo ? `<p class="ayuda">Tu último examen: <b class="num">${coma(ultimo.nota)}</b> (${esc(UI.fechaLarga(ultimo.dia))}).</p>` : ''}
      <button type="button" class="boton boton--primario boton--ancho" id="empezar-examen">${Iconos.play} Empezar examen</button>`;

    const p = $('#pantalla-examen');
    p.querySelectorAll('input[name="formato"]').forEach(r => r.onchange = () => { config.formato = r.value; });
    p.querySelectorAll('input[name="unidad"]').forEach(c => c.onchange = () => {
      config.unidades = [...p.querySelectorAll('input[name="unidad"]:checked')].map(x => x.value);
      $('#aviso-temas').hidden = config.unidades.length > 0;
      $('#empezar-examen').disabled = !config.unidades.length;
    });
    $('#empezar-examen').onclick = empezar;
    App.mostrar('examen');
  }

  function empezar() {
    const f = FORMATOS.find(x => x.id === config.formato);
    const us = unidadesConPreguntas().filter(u => config.unidades.includes(u.id));
    const preguntas = elegirPreguntas(us, f.preguntas);
    const limite = f.minutos * 60;
    const pantalla = $('#pantalla-leccion');
    pantalla.style.setProperty('--c', curso().color);
    App.mostrar('leccion', { barra: false });
    Leccion.iniciar({
      contenedor: pantalla, preguntas, modo: 'examen', limiteSegundos: limite,
      titulo: `Examen LPP · ${us.map(u => u.titulo.replace('Tema ', 'T')).join(', ')}`,
      alSalir: () => { location.hash === '#/examen' ? pintarConfig() : App.ir('#/examen'); },
      alTerminar: ({ aciertos, total, resultados, revision, segundos }) => {
        const r = Progreso.registrarSesion({ curso: curso(), tipo: 'examen', titulo: `Examen ${f.nombre.toLowerCase()}`,
          aciertos, total, resultados, segundos, limite, unidades: us.map(u => u.id) });
        resultado = { ...r, revision, segundos, limite, unidades: us, visto: false };
        location.hash = '#/examen/resultado';
      }
    });
  }

  function pintarResultado() {
    const r = resultado;
    if (!r) return pintarConfig();
    const aprobado = r.nota >= 5;
    const calificacion = r.nota >= 9 ? 'Sobresaliente' : r.nota >= 7 ? 'Notable' : r.nota >= 5 ? 'Aprobado' : 'Suspenso';
    const sinResponder = r.revision.filter(x => !x.respondida).length;
    const porTema = r.unidades.map(u => {
      const ids = new Set(u.lecciones.flatMap(l => l.preguntas.map(p => p.id)));
      const de = r.revision.filter(x => ids.has(x.pregunta.id));
      return { u, total: de.length, bien: de.filter(x => x.acierto).length };
    }).filter(t => t.total);

    $('#pantalla-examen').innerHTML = `
      ${UI.cabecera({ titulo: 'Resultado del examen', volver: '#/inicio', conChips: false })}
      <section class="tarjeta nota-examen nota-examen--${aprobado ? 'ok' : 'mal'}">
        ${UI.anillo(r.nota * 10, aprobado ? '#2BD98F' : '#FF5A6A', { tam: 132, texto: coma(r.nota), etiqueta: 'sobre 10' })}
        <div>
          <p class="nota-examen__calif">${calificacion}</p>
          <p class="curso__meta"><b class="num">${r.aciertos}</b> de ${r.total} correctas${sinResponder ? ` · ${sinResponder} sin responder` : ''}</p>
          <p class="curso__meta">${Iconos.reloj} ${UI.mmss(r.segundos)} de ${UI.mmss(r.limite)}${r.segundos >= r.limite ? ' · se acabó el tiempo' : ''}</p>
          <p class="curso__meta">${Iconos.rayo} +${r.xp} XP</p>
        </div>
      </section>

      <section class="tarjeta">
        <h2 class="tarjeta__titulo">Por tema</h2>
        <ul class="temas">
          ${porTema.map(t => {
            const f = t.bien / t.total, clase = f >= 0.8 ? 'ok' : f >= 0.5 ? 'medio' : 'mal';
            return `<li class="tema tema--${clase}"><div class="tema__info">
              <p class="tema__nombre"><b>${esc(t.u.titulo)}</b> ${esc(t.u.subtitulo || '')}</p>
              <div class="tema__fila">${UI.barra(f, 'barra--' + clase)}<span class="tema__pct num">${t.bien}/${t.total}</span></div>
            </div></li>`;
          }).join('')}
        </ul>
      </section>

      <h2 class="seccion-titulo">Revisión</h2>
      <ol class="revision">
        ${r.revision.map((x, i) => `
          <li class="revision__item revision__item--${x.acierto ? 'ok' : 'mal'}">
            <details>
              <summary>
                <span class="revision__marca">${x.acierto ? Iconos.check : Iconos.x}</span>
                <span class="revision__enunciado"><small>${i + 1} · ${esc(Ejercicios.nombre(x.pregunta.tipo))}${x.respondida ? '' : ' · sin responder'}</small>${esc(x.pregunta.enunciado)}</span>
              </summary>
              <div class="revision__cuerpo">
                ${x.html ? `<div class="ejercicio ejercicio--foto">${x.html}</div>` : x.pregunta.codigo ? `<div class="codigo"><pre><code>${Resaltado.html(x.pregunta.codigo, Resaltado.detectar(x.pregunta.codigo, 'ruby'))}</code></pre></div>` : ''}
                ${!x.acierto && (x.correcta || !x.respondida) ? `<div class="feedback__correcta"><span class="feedback__sub">Respuesta correcta</span> ${x.respondida ? x.correcta : respuestaDe(x.pregunta)}</div>` : ''}
                ${x.detalle || ''}
                <p class="feedback__explicacion">${esc(x.pregunta.explicacion)}</p>
              </div>
            </details>
          </li>`).join('')}
      </ol>
      <div class="fin__acciones">
        <a class="boton boton--primario boton--ancho" href="#/examen">${Iconos.repetir} Otro examen</a>
        <a class="boton boton--texto" href="#/estadisticas">Ver estadísticas</a>
      </div>`;
    App.mostrar('examen');
    if (!r.visto) {
      r.visto = true;
      Efectos.fin();
      UI.toast({ titulo: `${calificacion}: ${coma(r.nota)}`, texto: 'Revisa abajo cada pregunta con su explicación.',
                 tipo: aprobado ? 'ok' : 'mal', icono: aprobado ? Iconos.check : Iconos.x });
      App.nuevosLogros();
    }
  }

  Vistas.examen = function (sub) {
    if (!curso()?.lecciones.length) return App.ir('#/inicio');
    if (sub === 'resultado') return pintarResultado();
    pintarConfig();
  };
})();
