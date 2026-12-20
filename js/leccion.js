/* leccion.js — Motor de lecciones y corrección.
 *
 * Muestra las preguntas una a una: el tipo de cada pregunta lo pinta y lo
 * corrige su renderizador (ejercicios.js); el motor pone la barra de progreso,
 * el botón Comprobar/Continuar, la corrección con explicación y el teclado.
 *
 * Dos modos:
 *  - 'normal': corrección inmediata con explicación.
 *  - 'examen': contrarreloj, sin corrección hasta el final. Se guarda una
 *    "foto" de cada pregunta corregida para la revisión final.
 * Al acabar llama a alTerminar({ aciertos, total, falladas, resultados, revision, segundos }).
 */
const Leccion = (() => {
  const esc = Resaltado.escapar;
  const ANIMO_ACIERTO = ['¡Correcto!', '¡Muy bien!', '¡Eso es!', '¡Perfecto!', '¡Genial!', '¡Bien hecho!'];
  const ANIMO_FALLO = ['No exactamente', 'Casi…', 'Esta no', 'Uy, no era eso'];
  const azar = lista => lista[Math.floor(Math.random() * lista.length)];
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

  /* Copia el estado visible de los campos al HTML para poder guardar la "foto". */
  function foto(raiz) {
    raiz.querySelectorAll('input').forEach(i => i.setAttribute('value', i.value));
    raiz.querySelectorAll('textarea').forEach(t => { t.textContent = t.value; });
    raiz.querySelectorAll('button, input, textarea').forEach(el => el.setAttribute('disabled', ''));
    return raiz.innerHTML;
  }

  function iniciar({ contenedor, preguntas, titulo, modo = 'normal', limiteSegundos = 0, alSalir, alTerminar }) {
    const examen = modo === 'examen';
    const st = { indice: 0, aciertos: 0, falladas: [], resultados: [], revision: [], comprobada: false,
                 ejercicio: null, inicio: Date.now(), reloj: null, terminado: false };

    contenedor.innerHTML = `
      <header class="leccion-barra">
        <button type="button" class="boton-icono" data-accion="salir" aria-label="Salir">${Iconos.cerrar}</button>
        <div class="progreso" role="progressbar" aria-label="Progreso"
             aria-valuemin="0" aria-valuemax="${preguntas.length}" aria-valuenow="0">
          <div class="progreso__relleno" style="width:0%"></div>
        </div>
        ${examen ? `<span class="reloj-examen" role="timer" aria-label="Tiempo restante">${Iconos.cronometro}<b>${mmss(limiteSegundos)}</b></span>` : ''}
        <span class="leccion-contador" aria-live="polite">1/${preguntas.length}</span>
      </header>
      <main class="leccion-cuerpo" tabindex="-1"></main>
      <footer class="leccion-pie">
        <div class="feedback" aria-live="assertive"></div>
        <div class="leccion-pie__botones">
          ${examen ? '<button type="button" class="boton boton--secundario" data-accion="saltar">Saltar</button>' : ''}
          <button type="button" class="boton boton--primario boton--ancho" data-accion="comprobar" disabled>${examen ? 'Responder' : 'Comprobar'}</button>
        </div>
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
      boton.textContent = examen ? 'Responder' : 'Comprobar';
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
      st.resultados.push({ id: p.id, acierto });

      if (examen) {
        // Sin corrección visible: se guarda la foto y se pasa a la siguiente.
        st.revision.push({ pregunta: p, acierto, respondida: true, correcta, detalle,
                           html: foto(cuerpo.querySelector('.ejercicio')) });
        actualizarBarra(st.indice + 1);
        Efectos.tic();
        return continuar();
      }

      acierto ? Efectos.acierto() : Efectos.fallo();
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

    /* Examen: pregunta sin responder (saltada o sin tiempo). */
    function sinResponder(p) {
      st.falladas.push(p.id);
      st.resultados.push({ id: p.id, acierto: false });
      st.revision.push({ pregunta: p, acierto: false, respondida: false, html: '' });
    }

    function saltar() {
      sinResponder(preguntas[st.indice]);
      actualizarBarra(st.indice + 1);
      continuar();
    }

    function continuar() {
      st.indice++;
      if (st.indice < preguntas.length) pintarPregunta();
      else terminar();
    }

    function terminar() {
      if (st.terminado) return;
      st.terminado = true;
      clearInterval(st.reloj);
      document.removeEventListener('keydown', teclado);
      // Si se acaba el tiempo, lo que queda cuenta como no respondido.
      if (examen) {
        if (st.indice < preguntas.length && !st.comprobada) sinResponder(preguntas[st.indice]);
        for (let i = st.indice + 1; i < preguntas.length; i++) sinResponder(preguntas[i]);
      }
      const segundos = Math.round((Date.now() - st.inicio) / 1000);
      alTerminar({ aciertos: st.aciertos, total: preguntas.length, falladas: st.falladas,
                   resultados: st.resultados, revision: st.revision, segundos: examen ? Math.min(segundos, limiteSegundos) : segundos });
    }

    function salir() {
      if (st.indice === 0 && !st.comprobada) return cerrar();
      const texto = examen ? '¿Abandonar el examen? No se guardará la nota.' : '¿Salir de la lección? Se perderá el avance de esta lección.';
      if (confirm(texto)) cerrar();
    }
    function cerrar() {
      st.terminado = true;
      clearInterval(st.reloj);
      document.removeEventListener('keydown', teclado);
      alSalir();
    }

    /* Teclado: cada tipo usa sus teclas (1-9, V/F, A-D, Retroceso…);
     * Enter comprueba o continúa (Ctrl+Enter dentro del editor de código) y Esc sale. */
    function teclado(e) {
      if (!contenedor.isConnected || contenedor.hidden) return;
      const enCampo = e.target.matches && e.target.matches('input, textarea');
      if (e.key === 'Escape') { salir(); return; }
      if (e.key === 'Enter') {
        const editor = e.target.matches && e.target.matches('textarea');
        if (editor && !(e.ctrlKey || e.metaKey)) return;          // Enter = salto de línea en el editor
        if (document.activeElement?.matches?.('.leccion-pie button') && !editor) return;   // el propio botón ya hace click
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
      if (acc === 'saltar') saltar();
      if (acc === 'comprobar') st.comprobada && !examen ? continuar() : comprobar();
    };
    document.addEventListener('keydown', teclado);

    if (examen && limiteSegundos) {
      const reloj = $('.reloj-examen');
      st.reloj = setInterval(() => {
        const queda = limiteSegundos - Math.floor((Date.now() - st.inicio) / 1000);
        reloj.querySelector('b').textContent = mmss(Math.max(0, queda));
        reloj.classList.toggle('reloj-examen--poco', queda <= 60);
        if (queda <= 0) terminar();
      }, 250);
    }

    pintarPregunta();
  }

  return { iniciar, escapar: esc };
})();
