/* leccion.js — Motor de lecciones y corrección.
 *
 * Recibe una lista de preguntas (tal cual vienen del JSON) y las muestra
 * una a una: elegir opción → Comprobar → corrección inmediata con
 * explicación → Continuar. Al acabar llama a alTerminar(resultado).
 *
 * Fase 1: todos los tipos del contenido semilla son de opción múltiple
 * (concepto, completa-codigo, salida-por-pantalla).
 */
const Leccion = (() => {
  const HUECO = '____';

  const NOMBRES_TIPO = {
    'concepto': 'Concepto',
    'completa-codigo': 'Completa el código',
    'salida-por-pantalla': '¿Qué sale por pantalla?',
    'encuentra-error': 'Encuentra el error',
    'verdadero-falso': 'Verdadero o falso'
  };

  const ANIMO_ACIERTO = ['¡Correcto!', '¡Muy bien!', '¡Eso es!', '¡Perfecto!', '¡Genial!'];
  const ANIMO_FALLO = ['No exactamente', 'Casi…', 'Esta no', 'Uy, no era esa'];

  /* ---------- Utilidades ---------- */
  const escapar = s => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const azar = lista => lista[Math.floor(Math.random() * lista.length)];

  function barajar(lista) {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------- Resaltado de sintaxis sencillo (Ruby / C++ / shell) ---------- */
  const PALABRAS = new Set([
    // Ruby
    'def', 'end', 'class', 'module', 'if', 'elsif', 'else', 'unless', 'case', 'when', 'while',
    'until', 'for', 'in', 'do', 'return', 'yield', 'self', 'nil', 'true', 'false', 'and', 'or',
    'not', 'begin', 'rescue', 'ensure', 'raise', 'then', 'super', 'puts', 'print', 'require',
    'attr_reader', 'attr_writer', 'attr_accessor', 'include', 'extend', 'lambda', 'proc',
    // C++
    'int', 'double', 'float', 'char', 'bool', 'void', 'auto', 'const', 'static', 'virtual',
    'override', 'public', 'private', 'protected', 'struct', 'template', 'typename', 'new',
    'delete', 'nullptr', 'using', 'namespace', 'std', 'try', 'catch', 'throw', 'friend'
  ]);

  const REGLAS = [
    ['hueco', /^_{4}/],
    ['comentario', /^(#(?!\{)[^\n]*|\/\/[^\n]*)/],
    ['cadena', /^("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/],
    ['regex', /^\/(?![\s/])(?:\\.|[^/\\\n])+\/[a-z]*/],
    ['simbolo', /^:[a-zA-Z_]\w*[?!]?/],
    ['numero', /^\d+(\.\d+)?/],
    ['variable', /^(@@|@|\$)[a-zA-Z_]\w*/],
    ['palabra', /^[a-zA-Z_]\w*[?!]?/],
    ['espacio', /^\s+/],
    ['otro', /^./]
  ];

  function resaltarCadena(texto) {
    // Dentro de cadenas con comillas dobles, #{...} se muestra como interpolación
    if (!texto.startsWith('"')) return `<span class="tk-cadena">${escapar(texto)}</span>`;
    const partes = texto.split(/(#\{[^}]*\})/);
    return partes.map(p => p.startsWith('#{')
      ? `<span class="tk-interp">${escapar(p)}</span>`
      : `<span class="tk-cadena">${escapar(p)}</span>`).join('');
  }

  function resaltar(codigo, relleno = null) {
    let html = '';
    let resto = codigo;
    let anterior = '';
    while (resto.length) {
      for (const [tipo, re] of REGLAS) {
        const m = resto.match(re);
        if (!m) continue;
        // Una "/" solo abre regex si no va detrás de un valor (evita confundir divisiones)
        if (tipo === 'regex' && /[\w)\]]\s*$/.test(anterior)) continue;
        const t = m[0];
        if (tipo === 'hueco') {
          html += relleno !== null
            ? `<span class="hueco hueco--relleno">${escapar(relleno)}</span>`
            : `<span class="hueco" aria-label="hueco">${HUECO}</span>`;
        } else if (tipo === 'cadena') html += resaltarCadena(t);
        else if (tipo === 'palabra') html += PALABRAS.has(t) ? `<span class="tk-clave">${escapar(t)}</span>` : escapar(t);
        else if (tipo === 'espacio' || tipo === 'otro') html += escapar(t);
        else html += `<span class="tk-${tipo}">${escapar(t)}</span>`;
        if (tipo !== 'espacio') anterior += t;
        resto = resto.slice(t.length);
        break;
      }
    }
    return html;
  }

  /* ---------- Motor ---------- */
  function iniciar({ contenedor, preguntas, titulo, alSalir, alTerminar }) {
    const st = {
      indice: 0,
      aciertos: 0,
      falladas: [],
      orden: [],        // orden barajado de las opciones de la pregunta actual
      elegida: null,    // índice (en el orden mostrado) de la opción elegida
      comprobada: false
    };

    contenedor.innerHTML = `
      <header class="leccion-barra">
        <button class="boton-icono" data-accion="salir" aria-label="Salir de la lección">✕</button>
        <div class="progreso" role="progressbar" aria-label="Progreso de la lección"
             aria-valuemin="0" aria-valuemax="${preguntas.length}" aria-valuenow="0">
          <div class="progreso__relleno" style="width:0%"></div>
        </div>
        <span class="leccion-contador" aria-live="polite">1/${preguntas.length}</span>
      </header>
      <main class="leccion-cuerpo" tabindex="-1"></main>
      <footer class="leccion-pie">
        <div class="feedback" aria-live="assertive"></div>
        <button class="boton boton--primario boton--ancho" data-accion="comprobar" disabled>Comprobar</button>
      </footer>`;

    const cuerpo = contenedor.querySelector('.leccion-cuerpo');
    const pie = contenedor.querySelector('.leccion-pie');
    const feedback = contenedor.querySelector('.feedback');
    const boton = contenedor.querySelector('[data-accion="comprobar"]');
    const barra = contenedor.querySelector('.progreso');
    const relleno = contenedor.querySelector('.progreso__relleno');
    const contador = contenedor.querySelector('.leccion-contador');

    function actualizarBarra(hechas) {
      relleno.style.width = `${(hechas / preguntas.length) * 100}%`;
      barra.setAttribute('aria-valuenow', hechas);
    }

    function pintarPregunta() {
      const p = preguntas[st.indice];
      st.orden = barajar(p.opciones.map((_, i) => i));
      st.elegida = null;
      st.comprobada = false;
      contador.textContent = `${st.indice + 1}/${preguntas.length}`;

      cuerpo.innerHTML = `
        ${titulo ? `<p class="leccion-titulo">${escapar(titulo)}</p>` : ''}
        <span class="chip-tipo">${escapar(NOMBRES_TIPO[p.tipo] || p.tipo)}</span>
        <h2 class="enunciado">${escapar(p.enunciado)}</h2>
        ${p.codigo ? `<pre class="codigo"><code>${resaltar(p.codigo)}</code></pre>` : ''}
        <div class="opciones" role="radiogroup" aria-label="Opciones">
          ${st.orden.map((orig, i) => `
            <button class="opcion ${p.codigo || p.tipo !== 'concepto' ? 'opcion--codigo' : ''}"
                    role="radio" aria-checked="false" data-i="${i}">
              <span class="opcion__tecla" aria-hidden="true">${i + 1}</span>
              <span class="opcion__texto">${escapar(p.opciones[orig])}</span>
            </button>`).join('')}
        </div>`;

      pie.className = 'leccion-pie';
      feedback.innerHTML = '';
      boton.textContent = 'Comprobar';
      boton.disabled = true;
      cuerpo.focus({ preventScroll: true });
      cuerpo.scrollTop = 0;
    }

    function elegir(i) {
      if (st.comprobada) return;
      st.elegida = i;
      cuerpo.querySelectorAll('.opcion').forEach((b, j) => {
        b.classList.toggle('opcion--elegida', j === i);
        b.setAttribute('aria-checked', j === i ? 'true' : 'false');
      });
      boton.disabled = false;
    }

    function comprobar() {
      const p = preguntas[st.indice];
      const original = st.orden[st.elegida];
      const acierto = original === p.respuesta;
      st.comprobada = true;
      if (acierto) st.aciertos++;
      else st.falladas.push(p.id);

      cuerpo.querySelectorAll('.opcion').forEach((b, j) => {
        b.disabled = true;
        if (st.orden[j] === p.respuesta) b.classList.add('opcion--correcta');
        else if (j === st.elegida) b.classList.add('opcion--incorrecta');
      });

      // En "completa el código", el hueco se rellena con la respuesta correcta
      const pre = cuerpo.querySelector('.codigo code');
      if (pre && p.codigo.includes(HUECO)) pre.innerHTML = resaltar(p.codigo, p.opciones[p.respuesta]);

      pie.className = `leccion-pie leccion-pie--${acierto ? 'ok' : 'mal'}`;
      feedback.innerHTML = `
        <p class="feedback__titulo">
          <span class="feedback__icono" aria-hidden="true">${acierto ? '✓' : '✗'}</span>
          ${acierto ? azar(ANIMO_ACIERTO) : azar(ANIMO_FALLO)}
        </p>
        ${acierto ? '' : `<p class="feedback__correcta">Respuesta correcta: <strong>${escapar(p.opciones[p.respuesta])}</strong></p>`}
        <p class="feedback__explicacion">${escapar(p.explicacion)}</p>`;
      boton.textContent = 'Continuar';
      actualizarBarra(st.indice + 1);
      boton.focus();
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

    /* Navegación con teclado: 1-9 elige opción, Enter comprueba/continúa, Esc sale. */
    function teclado(e) {
      if (e.target.closest && e.target.closest('input, textarea')) return;
      const n = parseInt(e.key, 10);
      if (!st.comprobada && n >= 1 && n <= st.orden.length) { elegir(n - 1); e.preventDefault(); }
      else if (e.key === 'Enter' && !boton.disabled && document.activeElement !== boton) { boton.click(); e.preventDefault(); }
      else if (e.key === 'Escape') salir();
    }

    contenedor.onclick = e => {
      const op = e.target.closest('.opcion');
      if (op) return elegir(Number(op.dataset.i));
      const acc = e.target.closest('[data-accion]')?.dataset.accion;
      if (acc === 'salir') salir();
      if (acc === 'comprobar') st.comprobada ? continuar() : comprobar();
    };
    document.addEventListener('keydown', teclado);

    pintarPregunta();
  }

  return { iniciar, resaltar, escapar };
})();
