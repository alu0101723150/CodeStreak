/* leccion.js — Motor de lecciones y corrección.
 *
 * Muestra las preguntas una a una: el tipo de cada pregunta lo pinta y lo
 * corrige su renderizador (ejercicios.js); el motor pone la barra de progreso,
 * el botón Comprobar/Continuar, la corrección inmediata con explicación y el
 * teclado. Al acabar llama a alTerminar({ aciertos, total, falladas }).
 */
const Leccion = (() => {
  const esc = Resaltado.escapar;
  const ANIMO_ACIERTO = ['¡Correcto!', '¡Muy bien!', '¡Eso es!', '¡Perfecto!', '¡Genial!', '¡Bien hecho!'];
  const ANIMO_FALLO = ['No exactamente', 'Casi…', 'Esta no', 'Uy, no era eso'];
  const azar = lista => lista[Math.floor(Math.random() * lista.length)];

  function iniciar({ contenedor, preguntas, titulo, alSalir, alTerminar }) {
    const st = { indice: 0, aciertos: 0, falladas: [], comprobada: false, ejercicio: null };

    contenedor.innerHTML = `
      <header class="leccion-barra">
        <button type="button" class="boton-icono" data-accion="salir" aria-label="Salir de la lección">${Iconos.cerrar}</button>
        <div class="progreso" role="progressbar" aria-label="Progreso de la lección"
             aria-valuemin="0" aria-valuemax="${preguntas.length}" aria-valuenow="0">
          <div class="progreso__relleno" style="width:0%"></div>
        </div>
        <span class="leccion-contador" aria-live="polite">1/${preguntas.length}</span>
      </header>
      <main class="leccion-cuerpo" tabindex="-1"></main>
      <footer class="leccion-pie">
        <div class="feedback" aria-live="assertive"></div>
        <button type="button" class="boton boton--primario boton--ancho" data-accion="comprobar" disabled>Comprobar</button>
      </footer>`;

    const $ = s => contenedor.querySelector(s);
    const cuerpo = $('.leccion-cuerpo'), pie = $('.leccion-pie'), feedback = $('.feedback');
    const boton = $('[data-accion="comprobar"]'), barra = $('.progreso');
    const relleno = $('.progreso__relleno'), contador = $('.leccion-contador');

    function actualizarBarra(hechas) {
      relleno.style.width = `${(hechas / preguntas.length) * 100}%`;
      barra.setAttribute('aria-valuenow', hechas);
    }

    function pintarPregunta() {
      const p = preguntas[st.indice];
      st.comprobada = false;
      st.ejercicio = Ejercicios.crear(p);
      contador.textContent = `${st.indice + 1}/${preguntas.length}`;

      cuerpo.innerHTML = `
        ${titulo ? `<p class="leccion-titulo">${esc(titulo)}</p>` : ''}
        <span class="chip-tipo">${esc(Ejercicios.nombre(p.tipo))}</span>
        <h2 class="enunciado">${esc(p.enunciado).replace(/\n/g, '<br>')}</h2>
        <div class="ejercicio">${st.ejercicio.html}</div>`;

      pie.className = 'leccion-pie';
      feedback.innerHTML = '';
      boton.textContent = 'Comprobar';
      boton.disabled = true;
      st.ejercicio.montar(cuerpo.querySelector('.ejercicio'), ok => { if (!st.comprobada) boton.disabled = !ok; });
      if (!cuerpo.querySelector('input, textarea')) cuerpo.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }

    function comprobar() {
      const p = preguntas[st.indice];
      const { acierto, correcta, detalle } = st.ejercicio.corregir();
      st.comprobada = true;
      if (acierto) st.aciertos++;
      else st.falladas.push(p.id);

      pie.className = `leccion-pie leccion-pie--${acierto ? 'ok' : 'mal'}`;
      feedback.innerHTML = `
        <p class="feedback__titulo">
          <span class="feedback__icono" aria-hidden="true">${acierto ? Iconos.check : Iconos.x}</span>
          ${acierto ? azar(ANIMO_ACIERTO) : azar(ANIMO_FALLO)}
        </p>
        ${!acierto && correcta ? `<div class="feedback__correcta"><span class="feedback__sub">Respuesta correcta</span> ${correcta}</div>` : ''}
        ${detalle || ''}
        <p class="feedback__explicacion">${esc(p.explicacion)}</p>`;
      boton.textContent = 'Continuar';
      boton.disabled = false;
      actualizarBarra(st.indice + 1);
      boton.focus({ preventScroll: true });
    }

    function continuar() {
      st.indice++;
      if (st.indice < preguntas.length) pintarPregunta();
      else terminar();
    }

    function terminar() {
      document.removeEventListener('keydown', teclado);
      alTerminar({ aciertos: st.aciertos, total: preguntas.length, falladas: st.falladas });
    }

    function salir() {
      if (st.indice === 0 && !st.comprobada) return cerrar();
      if (confirm('¿Salir de la lección? Se perderá el avance de esta lección.')) cerrar();
    }
    function cerrar() {
      document.removeEventListener('keydown', teclado);
      alSalir();
    }

    /* Teclado: cada tipo usa sus teclas (1-9, V/F, A-D, Retroceso…);
     * Enter comprueba o continúa (Ctrl+Enter dentro del editor de código) y Esc sale. */
    function teclado(e) {
      const enCampo = e.target.matches && e.target.matches('input, textarea');
      if (e.key === 'Escape') { salir(); return; }
      if (e.key === 'Enter') {
        const editor = e.target.matches && e.target.matches('textarea');
        if (editor && !(e.ctrlKey || e.metaKey)) return;          // Enter = salto de línea en el editor
        if (document.activeElement === boton && !editor) return;   // el propio botón ya hace click
        if (!st.comprobada && document.activeElement?.closest?.('.ejercicio button')) return; // Enter elige ese botón
        if (!boton.disabled) { e.preventDefault(); boton.click(); }
        return;
      }
      if (enCampo || st.comprobada) return;
      if (st.ejercicio.teclado(e)) e.preventDefault();
    }

    contenedor.onclick = e => {
      const acc = e.target.closest('[data-accion]')?.dataset.accion;
      if (acc === 'salir') salir();
      if (acc === 'comprobar') st.comprobada ? continuar() : comprobar();
    };
    document.addEventListener('keydown', teclado);

    pintarPregunta();
  }

  return { iniciar, escapar: esc };
})();
