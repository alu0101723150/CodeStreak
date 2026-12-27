/* ejercicios.js — Un renderizador por tipo de ejercicio.
 *
 * Cada tipo devuelve un objeto con:
 *   html                 → contenido que va debajo del enunciado
 *   montar(raiz, listo)  → engancha eventos; llama a listo(true/false) para activar "Comprobar"
 *   corregir()           → { acierto, correcta (html o null), detalle (html o null) }
 *   teclado(e)           → true si ha usado la tecla
 *
 * El motor (leccion.js) no sabe nada de cada tipo: añadir uno nuevo es añadirlo aquí
 * y su validación en datos.js.
 */
const Ejercicios = (() => {
  const esc = Resaltado.escapar;

  function barajar(lista) {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  /* Baraja asegurando que no queda en el orden original (si hay más de un elemento distinto). */
  function barajarDistinto(lista, clave = x => x) {
    if (new Set(lista.map(clave)).size < 2) return [...lista];
    let a;
    do { a = barajar(lista); } while (a.every((x, i) => clave(x) === clave(lista[i])));
    return a;
  }

  const lenguajeDe = p => Resaltado.detectar(p.codigo || '', p.curso);
  const bloqueCodigo = (codigo, lenguaje, etiqueta = null, extra = {}) => `
    <figure class="codigo">
      ${etiqueta ? `<figcaption class="codigo__etq">${esc(etiqueta)}</figcaption>` : ''}
      <pre><code>${Resaltado.html(codigo, lenguaje, extra)}</code></pre>
    </figure>`;

  /* Teclas 1-9 para elegir la opción n */
  const numeroTecla = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return null;
    const n = parseInt(e.key, 10);
    return Number.isInteger(n) && n >= 1 ? n - 1 : null;
  };

  /* ---------- Opción múltiple: concepto, completa-codigo, salida-por-pantalla, comparador ---------- */
  function opcionMultiple(p) {
    const orden = barajar(p.opciones.map((_, i) => i));
    const esComparador = p.tipo === 'comparador';
    const lenguajeOpciones = esComparador ? 'ruby' : lenguajeDe(p);
    const opcionesConCodigo = p.tipo !== 'concepto';
    let elegida = null, raiz, listo;

    let cabecera = '';
    if (esComparador) {
      cabecera = `
        <div class="comparador">
          ${bloqueCodigo(p.codigoCpp, 'cpp', 'C++')}
          <div class="comparador__flecha" aria-hidden="true">${Iconos.flecha}<span>Ruby</span></div>
        </div>`;
    } else if (p.codigo) {
      cabecera = bloqueCodigo(p.codigo, lenguajeDe(p));
    }

    const html = `${cabecera}
      <div class="opciones" role="radiogroup" aria-label="Opciones">
        ${orden.map((orig, i) => {
          const texto = p.opciones[orig];
          const multilinea = texto.includes('\n');
          const contenido = opcionesConCodigo
            ? `<code class="opcion__codigo ${multilinea ? 'opcion__codigo--bloque' : ''} ${p.tipo === 'salida-por-pantalla' ? 'opcion__codigo--salida' : ''}">${
                p.tipo === 'salida-por-pantalla' ? esc(texto) : Resaltado.html(texto, lenguajeOpciones)}</code>`  // una salida es texto, no código
            : `<span class="opcion__texto">${esc(texto)}</span>`;
          return `
            <button type="button" class="opcion" role="radio" aria-checked="false" data-i="${i}">
              <span class="tecla" aria-hidden="true">${i + 1}</span>${contenido}
            </button>`;
        }).join('')}
      </div>`;

    function elegir(i) {
      elegida = i;
      raiz.querySelectorAll('.opcion').forEach((b, j) => {
        b.classList.toggle('opcion--elegida', j === i);
        b.setAttribute('aria-checked', String(j === i));
      });
      listo(true);
    }

    return {
      html,
      montar(r, l) {
        raiz = r; listo = l;
        raiz.querySelectorAll('.opcion').forEach(b => b.addEventListener('click', () => elegir(Number(b.dataset.i))));
      },
      teclado(e) {
        const n = numeroTecla(e);
        if (n !== null && n < orden.length) { elegir(n); return true; }
        return false;
      },
      corregir() {
        const acierto = orden[elegida] === p.respuesta;
        raiz.querySelectorAll('.opcion').forEach((b, j) => {
          b.disabled = true;
          if (orden[j] === p.respuesta) b.classList.add('opcion--correcta');
          else if (j === elegida) b.classList.add('opcion--incorrecta');
        });
        // En "completa el código" el hueco se rellena con la respuesta correcta
        if (p.tipo === 'completa-codigo' && p.codigo) {
          raiz.querySelector('.codigo code').innerHTML =
            Resaltado.html(p.codigo, lenguajeDe(p), { relleno: p.opciones[p.respuesta] });
        }
        const correcta = p.opciones[p.respuesta];
        return {
          acierto,
          correcta: correcta.includes('\n')
            ? bloqueCodigo(correcta, lenguajeOpciones)
            : `<strong>${esc(correcta)}</strong>`,
          detalle: null
        };
      }
    };
  }

  /* ---------- Verdadero / falso ---------- */
  function verdaderoFalso(p) {
    let elegida = null, raiz, listo;
    const html = `
      ${p.codigo ? bloqueCodigo(p.codigo, lenguajeDe(p)) : ''}
      <div class="vf" role="radiogroup" aria-label="Verdadero o falso">
        <button type="button" class="opcion vf__btn" role="radio" aria-checked="false" data-v="true">
          <span class="tecla" aria-hidden="true">V</span><span class="vf__ico">${Iconos.check}</span>Verdadero
        </button>
        <button type="button" class="opcion vf__btn" role="radio" aria-checked="false" data-v="false">
          <span class="tecla" aria-hidden="true">F</span><span class="vf__ico">${Iconos.x}</span>Falso
        </button>
      </div>`;
    function elegir(v) {
      elegida = v;
      raiz.querySelectorAll('.vf__btn').forEach(b => {
        const sel = b.dataset.v === String(v);
        b.classList.toggle('opcion--elegida', sel);
        b.setAttribute('aria-checked', String(sel));
      });
      listo(true);
    }
    return {
      html,
      montar(r, l) {
        raiz = r; listo = l;
        raiz.querySelectorAll('.vf__btn').forEach(b => b.addEventListener('click', () => elegir(b.dataset.v === 'true')));
      },
      teclado(e) {
        const k = e.key.toLowerCase();
        if (k === 'v' || k === '1') { elegir(true); return true; }
        if (k === 'f' || k === '2') { elegir(false); return true; }
        return false;
      },
      corregir() {
        const acierto = elegida === p.respuesta;
        raiz.querySelectorAll('.vf__btn').forEach(b => {
          b.disabled = true;
          const v = b.dataset.v === 'true';
          if (v === p.respuesta) b.classList.add('opcion--correcta');
          else if (v === elegida) b.classList.add('opcion--incorrecta');
        });
        return { acierto, correcta: `<strong>${p.respuesta ? 'Verdadero' : 'Falso'}</strong>`, detalle: null };
      }
    };
  }

  /* ---------- Ordena las líneas (tocándolas en orden) ---------- */
  function ordenaLineas(p) {
    const lenguaje = Resaltado.detectar(p.lineas.join('\n'), p.curso);
    const piezas = barajarDistinto(p.lineas.map((texto, i) => ({ texto, i })), x => x.texto);
    const elegidas = [];   // índices dentro de "piezas"
    let raiz, listo;

    const pintaLinea = texto => Resaltado.html(texto, lenguaje);

    const html = `
      <p class="ayuda">Toca las líneas en el orden correcto. Toca una línea de tu respuesta para devolverla.</p>
      <ol class="ordena__respuesta" aria-label="Tu respuesta" data-vacio="Tu respuesta aparecerá aquí"></ol>
      <div class="ordena__banco" aria-label="Líneas disponibles">
        ${piezas.map((pz, k) => `
          <button type="button" class="linea" data-k="${k}">
            <span class="tecla" aria-hidden="true">${k + 1}</span>
            <code>${pintaLinea(pz.texto)}</code>
          </button>`).join('')}
      </div>`;

    function repintar() {
      const lista = raiz.querySelector('.ordena__respuesta');
      lista.innerHTML = elegidas.map((k, pos) => `
        <li><button type="button" class="linea linea--colocada" data-pos="${pos}" aria-label="Quitar línea ${pos + 1}">
          <span class="linea__num">${pos + 1}</span><code>${pintaLinea(piezas[k].texto)}</code>
        </button></li>`).join('');
      raiz.querySelectorAll('.ordena__banco .linea').forEach(b => {
        b.hidden = elegidas.includes(Number(b.dataset.k));
      });
      listo(elegidas.length === piezas.length);
    }
    function anadir(k) {
      if (k < piezas.length && !elegidas.includes(k)) { elegidas.push(k); repintar(); }
    }
    function quitar(pos) { elegidas.splice(pos, 1); repintar(); }

    return {
      html,
      montar(r, l) {
        raiz = r; listo = l;
        raiz.querySelector('.ordena__banco').addEventListener('click', e => {
          const b = e.target.closest('.linea'); if (b) anadir(Number(b.dataset.k));
        });
        raiz.querySelector('.ordena__respuesta').addEventListener('click', e => {
          const b = e.target.closest('.linea'); if (b && !b.disabled) quitar(Number(b.dataset.pos));
        });
      },
      teclado(e) {
        const n = numeroTecla(e);
        if (n !== null && n < piezas.length) { anadir(n); return true; }
        if (e.key === 'Backspace' && elegidas.length) { quitar(elegidas.length - 1); return true; }
        return false;
      },
      corregir() {
        const acierto = elegidas.every((k, pos) => piezas[k].texto === p.lineas[pos]);
        raiz.querySelectorAll('.ordena__respuesta .linea').forEach((b, pos) => {
          b.disabled = true;
          b.classList.add(piezas[elegidas[pos]].texto === p.lineas[pos] ? 'linea--ok' : 'linea--mal');
        });
        return { acierto, correcta: bloqueCodigo(p.lineas.join('\n'), lenguaje), detalle: null };
      }
    };
  }

  /* ---------- Rellena el hueco escribiendo (tolera espacios) ---------- */
  const normalizar = s => String(s).replace(/\s+/g, '');
  function rellenaHueco(p) {
    const aceptadas = Array.isArray(p.respuesta) ? p.respuesta : [p.respuesta];
    const ancho = Math.max(4, ...aceptadas.map(a => a.length)) + 1;
    const input = `<input class="hueco-input" type="text" aria-label="Escribe lo que falta"
      autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"
      enterkeyhint="done" style="width:${ancho}ch">`;
    const lenguaje = lenguajeDe(p);
    let raiz, campo;
    return {
      html: `
        ${bloqueCodigo(p.codigo, lenguaje, null, { huecoHtml: input })}
        <p class="ayuda">Escribe en el hueco. Los espacios no cuentan.</p>`,
      montar(r, listo) {
        raiz = r;
        campo = raiz.querySelector('.hueco-input');
        campo.addEventListener('input', () => listo(campo.value.trim().length > 0));
        setTimeout(() => campo.focus({ preventScroll: true }), 50);
      },
      teclado() { return false; },
      corregir() {
        const acierto = aceptadas.some(a => normalizar(a) === normalizar(campo.value));
        campo.readOnly = true;
        campo.classList.add(acierto ? 'hueco-input--ok' : 'hueco-input--mal');
        const otras = aceptadas.length > 1 ? ` <span class="suave">(también vale: ${aceptadas.slice(1).map(esc).join(', ')})</span>` : '';
        return { acierto, correcta: `<code class="en-linea">${esc(aceptadas[0])}</code>${otras}`, detalle: null };
      }
    };
  }

  /* ---------- Empareja ---------- */
  const pareceCodigo = t => /[(){}<>:=*&\[\]_@#.]|^\d|^[a-z_]+( [A-Z]\w*)?$/.test(t);
  function empareja(p) {
    const izq = barajar(p.pares.map((par, i) => ({ texto: par[0], i })));
    const der = barajarDistinto(p.pares.map((par, i) => ({ texto: par[1], i })), x => x.i);
    const LETRAS = 'abcdefgh';
    let selIzq = null, selDer = null, errores = 0, hechos = 0, raiz, listo;

    const boton = (lado, item, k) => `
      <button type="button" class="pareja pareja--${lado}" data-lado="${lado}" data-k="${k}">
        <span class="tecla" aria-hidden="true">${lado === 'izq' ? k + 1 : LETRAS[k].toUpperCase()}</span>
        <span class="pareja__texto ${lado === 'izq' && pareceCodigo(item.texto) ? 'pareja__texto--codigo' : ''}">${esc(item.texto)}</span>
      </button>`;

    const html = `
      <p class="ayuda">Toca un elemento de cada columna para emparejarlos.</p>
      <div class="empareja">
        <div class="empareja__col">${izq.map((it, k) => boton('izq', it, k)).join('')}</div>
        <div class="empareja__col">${der.map((it, k) => boton('der', it, k)).join('')}</div>
      </div>`;

    function seleccionar(lado, k) {
      const btn = raiz.querySelector(`.pareja[data-lado="${lado}"][data-k="${k}"]`);
      if (!btn || btn.disabled) return;
      if (lado === 'izq') selIzq = k; else selDer = k;
      raiz.querySelectorAll(`.pareja[data-lado="${lado}"]`).forEach(b =>
        b.classList.toggle('pareja--sel', Number(b.dataset.k) === k));
      if (selIzq === null || selDer === null) return;

      const bi = raiz.querySelector(`.pareja[data-lado="izq"][data-k="${selIzq}"]`);
      const bd = raiz.querySelector(`.pareja[data-lado="der"][data-k="${selDer}"]`);
      if (izq[selIzq].i === der[selDer].i) {
        [bi, bd].forEach(b => { b.classList.remove('pareja--sel'); b.classList.add('pareja--ok'); b.disabled = true; });
        hechos++;
        if (hechos === p.pares.length) listo(true);
      } else {
        errores++;
        [bi, bd].forEach(b => {
          b.classList.remove('pareja--sel'); b.classList.add('pareja--fallo');
          setTimeout(() => b.classList.remove('pareja--fallo'), 600);
        });
      }
      selIzq = selDer = null;
    }

    return {
      html,
      montar(r, l) {
        raiz = r; listo = l;
        raiz.querySelector('.empareja').addEventListener('click', e => {
          const b = e.target.closest('.pareja');
          if (b) seleccionar(b.dataset.lado, Number(b.dataset.k));
        });
      },
      teclado(e) {
        const n = numeroTecla(e);
        if (n !== null && n < izq.length) { seleccionar('izq', n); return true; }
        const l = LETRAS.indexOf(e.key.toLowerCase());
        if (e.key.length === 1 && l >= 0 && l < der.length) { seleccionar('der', l); return true; }
        return false;
      },
      corregir() {
        const acierto = errores === 0;
        return {
          acierto,
          correcta: null,
          detalle: acierto ? null : `<p>Has emparejado todo, pero con ${errores} ${errores === 1 ? 'fallo' : 'fallos'} por el camino.</p>
            <ul class="lista-pares">${p.pares.map(([a, b]) => `<li><code class="en-linea">${esc(a)}</code> → ${esc(b)}</li>`).join('')}</ul>`
        };
      }
    };
  }

  /* ---------- Escribe tú el código (comprobación por palabras clave y estructura) ---------- */
  function escribeCodigo(p) {
    const lenguaje = ['cpp', 'sql'].includes(p.curso) ? p.curso : 'ruby';
    let raiz, area;
    return {
      html: `
        <label class="editor">
          <span class="editor__etq">${Iconos.codigo} ${{ cpp: 'C++', sql: 'SQL' }[lenguaje] || 'Ruby'}</span>
          <textarea class="editor__area" rows="7" spellcheck="false" autocomplete="off"
            autocapitalize="off" autocorrect="off" aria-label="Escribe tu código aquí"
            placeholder="Escribe tu código aquí…"></textarea>
        </label>
        <p class="ayuda">Se comprueban palabras clave y estructura, no se ejecuta. <kbd>Tab</kbd> sangra · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> comprueba.</p>`,
      montar(r, listo) {
        raiz = r;
        area = raiz.querySelector('.editor__area');
        area.addEventListener('input', () => listo(area.value.trim().length > 0));
        area.addEventListener('keydown', e => {
          if (e.key === 'Tab' && !e.shiftKey) {
            e.preventDefault();
            const { selectionStart: a, selectionEnd: b, value } = area;
            area.value = value.slice(0, a) + '  ' + value.slice(b);
            area.selectionStart = area.selectionEnd = a + 2;
            area.dispatchEvent(new Event('input'));
          }
        });
      },
      teclado() { return false; },
      corregir() {
        const codigo = area.value;
        const resultados = p.comprobacion.map(c => ({ ...c, ok: new RegExp(c.regex).test(codigo) }));
        const acierto = resultados.every(r => r.ok);
        area.readOnly = true;
        area.classList.add(acierto ? 'editor__area--ok' : 'editor__area--mal');
        return {
          acierto,
          correcta: null,
          detalle: `
            <ul class="checks">${resultados.map(r => `
              <li class="${r.ok ? 'check--ok' : 'check--mal'}">${r.ok ? Iconos.check : Iconos.x}${esc(r.mensaje)}</li>`).join('')}
            </ul>
            <p class="feedback__sub">Solución modelo</p>
            ${bloqueCodigo(p.solucion, lenguaje)}`
        };
      }
    };
  }

  const TIPOS = {
    'concepto': { nombre: 'Concepto', crear: opcionMultiple },
    'completa-codigo': { nombre: 'Completa el código', crear: opcionMultiple },
    'salida-por-pantalla': { nombre: '¿Qué sale por pantalla?', crear: opcionMultiple },
    'comparador': { nombre: 'De C++ a Ruby', crear: opcionMultiple },
    'verdadero-falso': { nombre: 'Verdadero o falso', crear: verdaderoFalso },
    'ordena-lineas': { nombre: 'Ordena las líneas', crear: ordenaLineas },
    'rellena-hueco': { nombre: 'Escribe la sintaxis', crear: rellenaHueco },
    'empareja': { nombre: 'Empareja', crear: empareja },
    'escribe-codigo': { nombre: 'Escribe el código', crear: escribeCodigo }
  };

  return {
    TIPOS,
    nombre: tipo => TIPOS[tipo]?.nombre || tipo,
    crear: p => TIPOS[p.tipo].crear(p),
    bloqueCodigo
  };
})();
