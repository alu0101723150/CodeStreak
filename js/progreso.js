/* progreso.js — Racha, protector, calendario, XP, valoración 1-100,
 * estadísticas por pregunta y por tema, exámenes y guardado en localStorage.
 *
 * Todo el estado del usuario vive en un único objeto guardado bajo CLAVE.
 * La versión 2 (Fase 3) amplía la 1 sin perder nada: al cargar un progreso
 * antiguo se migra solo (ver migrar()).
 */
const Progreso = (() => {
  const CLAVE = 'codestreak:progreso:v1';   // se mantiene la clave para no perder el progreso de las Fases 1-2

  const XP = {
    porAcierto: 10,
    bonusPerfecta: 10,
    factorRepaso: 0.5     // repetir lección, repaso y repaso por tema suman la mitad
  };
  const PROTECTOR = {
    inicial: 1,           // protectores con los que se empieza
    maximo: 2,            // como mucho se guardan 2
    cadaDias: 7           // se gana uno cada 7 días de racha
  };

  let estado = nuevoEstado();
  let almacenamientoDisponible = true;
  let salvadosAlCargar = [];   // días que un protector salvó al abrir la app (para avisar)

  function nuevoEstado() {
    return {
      version: 2,
      creado: claveDia(),
      xpTotal: 0,
      racha: { actual: 0, mejor: 0, ultimoDia: null },
      protector: { disponibles: PROTECTOR.inicial, usados: [] },  // usados: días salvados por un protector
      diasActivos: [],      // 'AAAA-MM-DD' de cada día con sesión hecha
      dias: {},             // 'AAAA-MM-DD' -> { preguntas, aciertos, xp, sesiones: [...] }
      cursos: {},           // cursoId -> { lecciones: { leccionId -> registro } }
      preguntas: {},        // preguntaId -> { v: veces, a: aciertos, u: 1|0 (última bien), d: día }
      totales: { respondidas: 0, aciertos: 0 },
      fallos: {},           // preguntaId -> { veces, ultimoDia } (compatibilidad Fase 1-2)
      examenes: [],         // { dia, hora, aciertos, total, nota, segundos, limite, unidades }
      logros: {}            // logroId -> día en que se consiguió
    };
  }

  /* ---------- Fechas en hora local ---------- */
  function claveDia(fecha = new Date()) {
    const a = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${a}-${m}-${d}`;
  }
  function deClave(clave) {
    const [a, m, d] = clave.split('-').map(Number);
    return new Date(a, m - 1, d);
  }
  function sumarDias(clave, n) {
    const f = deClave(clave);
    f.setDate(f.getDate() + n);
    return claveDia(f);
  }
  const claveAyer = () => sumarDias(claveDia(), -1);
  const horaActual = () => new Date().toTimeString().slice(0, 5);

  /* ---------- Guardado y migración ---------- */
  function migrar(leido) {
    const base = nuevoEstado();
    const e = { ...base, ...leido,
      racha: { ...base.racha, ...leido.racha },
      protector: { ...base.protector, ...(leido.protector || {}) },
      totales: { ...base.totales, ...(leido.totales || {}) } };
    if (!leido.version || leido.version < 2) {
      // Fase 1-2: los totales salían de los registros de cada lección.
      for (const c of Object.values(e.cursos || {})) {
        for (const r of Object.values(c.lecciones || {})) {
          e.totales.respondidas += r.respondidasTotales || 0;
          e.totales.aciertos += r.aciertosTotales || 0;
        }
      }
      e.creado = [...(e.diasActivos || [])].sort()[0] || base.creado;
      e.version = 2;
    }
    return e;
  }

  function cargar() {
    try {
      const texto = localStorage.getItem(CLAVE);
      if (texto) estado = migrar(JSON.parse(texto));
    } catch (e) {
      almacenamientoDisponible = false;
      console.warn('No se pudo leer el progreso guardado:', e);
    }
    salvadosAlCargar = revisarRacha();
    return estado;
  }
  function tomarSalvados() {
    const r = salvadosAlCargar;
    salvadosAlCargar = [];
    return r;
  }

  function guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado));
    } catch (e) {
      almacenamientoDisponible = false;
      console.warn('No se pudo guardar el progreso:', e);
    }
  }

  function reiniciar() {
    estado = nuevoEstado();
    try { localStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento */ }
  }

  /* ---------- Racha y protector ----------
   * Si faltan días desde la última sesión y hay protectores suficientes, se
   * gastan solos (uno por día perdido) y la racha sigue viva; si no, se pierde.
   * Se llama al cargar y cada vez que se pinta una pantalla (el día puede
   * cambiar con la app abierta). Devuelve los días salvados ahora mismo. */
  function revisarRacha() {
    const { actual, ultimoDia } = estado.racha;
    const ayer = claveAyer();
    if (!ultimoDia || ultimoDia >= ayer || actual === 0) return [];
    const perdidos = [];
    for (let d = sumarDias(ultimoDia, 1); d <= ayer; d = sumarDias(d, 1)) perdidos.push(d);
    if (perdidos.length <= estado.protector.disponibles) {
      estado.protector.disponibles -= perdidos.length;
      estado.protector.usados.push(...perdidos);
      estado.racha.ultimoDia = ayer;
      guardar();
      return perdidos;
    }
    estado.racha.actual = 0;
    guardar();
    return [];
  }

  /* La racha guardada solo vale si el último día fue hoy o ayer. */
  function rachaActual() {
    const { actual, ultimoDia } = estado.racha;
    return (ultimoDia === claveDia() || ultimoDia === claveAyer()) ? actual : 0;
  }
  const sesionHechaHoy = () => estado.diasActivos.includes(claveDia());
  const diasParaProtector = () => PROTECTOR.cadaDias - (rachaActual() % PROTECTOR.cadaDias);

  /* ---------- Lecciones ---------- */
  function registroCurso(cursoId) {
    if (!estado.cursos[cursoId]) estado.cursos[cursoId] = { lecciones: {} };
    return estado.cursos[cursoId];
  }
  function registroLeccion(cursoId, leccionId) {
    return estado.cursos[cursoId]?.lecciones[leccionId] || null;
  }

  /* Estado de cada nodo del camino: completada | dominada | actual | bloqueada.
   * La primera lección no completada es la actual; las siguientes, bloqueadas. */
  function estadoLeccion(curso, leccionId) {
    let actualEncontrada = false;
    for (const l of curso.lecciones) {
      const reg = registroLeccion(curso.id, l.id);
      let est;
      if (reg?.completada) est = reg.mejorAcierto === 1 ? 'dominada' : 'completada';
      else if (!actualEncontrada) { est = 'actual'; actualEncontrada = true; }
      else est = 'bloqueada';
      if (l.id === leccionId) return est;
    }
    return 'bloqueada';
  }
  const leccionActual = curso => curso.lecciones.find(l => !registroLeccion(curso.id, l.id)?.completada) || null;
  const leccionesCompletadas = curso => curso.lecciones.filter(l => registroLeccion(curso.id, l.id)?.completada).length;
  const leccionesDominadas = () => Object.values(estado.cursos)
    .reduce((n, c) => n + Object.values(c.lecciones).filter(r => r.completada && r.mejorAcierto === 1).length, 0);

  /* Mejor nº de aciertos de una lección (los registros de las Fases 1-2 solo guardaban el %). */
  function mejoresAciertos(cursoId, leccion) {
    const reg = registroLeccion(cursoId, leccion.id);
    if (!reg) return 0;
    return reg.mejorAciertos ?? Math.round((reg.mejorAcierto || 0) * leccion.preguntas.length);
  }

  /* ---------- Valoración 1-100 ----------
   *   valoración = mín(100, máx(1, redondeo(100 · A / M)))
   *   A = suma del MEJOR nº de aciertos conseguido en cada lección del curso
   *   M = meta fija del curso (campo "metaValoracion" del JSON: aciertos que valen 100)
   * Como M no depende de cuántas lecciones haya, añadir lecciones no la baja;
   * y como cada lección cuenta su mejor marca, un mal día tampoco. */
  function metaValoracion(curso) {
    return curso.metaValoracion || curso.lecciones.reduce((s, l) => s + l.preguntas.length, 0) || 1;
  }
  function valoracion(curso) {
    if (!curso.lecciones.length) return 1;
    const a = curso.lecciones.reduce((s, l) => s + mejoresAciertos(curso.id, l), 0);
    return Math.min(100, Math.max(1, Math.round((100 * a) / metaValoracion(curso))));
  }
  const puntosValoracion = curso => curso.lecciones.reduce((s, l) => s + mejoresAciertos(curso.id, l), 0);

  function aciertosTotales(curso) {
    const regs = Object.values(estado.cursos[curso.id]?.lecciones || {});
    return regs.reduce((acc, r) => ({ aciertos: acc.aciertos + (r.aciertosTotales || 0),
                                      respondidas: acc.respondidas + (r.respondidasTotales || 0) }),
                       { aciertos: 0, respondidas: 0 });
  }

  /* ---------- Dominio por tema (unidad) ----------
   * Cada pregunta puntúa 1 si la última vez se acertó, 0,4 si se ha acertado
   * alguna vez pero la última se falló y 0 si nunca se ha acertado o no se ha visto.
   * Las preguntas de lecciones completadas antes de la Fase 3 (sin historial por
   * pregunta) puntúan el mejor % de su lección. Dominio = media de la unidad. */
  function puntuacionPregunta(cursoId, leccion, id) {
    const s = estado.preguntas[id];
    if (s) return { vista: true, p: s.u ? 1 : s.a > 0 ? 0.4 : 0 };
    const reg = registroLeccion(cursoId, leccion.id);
    if (reg?.completada) return { vista: true, p: reg.mejorAcierto || 0 };
    return { vista: false, p: 0 };
  }

  function dominioTemas(curso) {
    return curso.unidades.filter(u => u.lecciones.length).map(u => {
      let total = 0, vistas = 0, suma = 0, falladas = 0;
      for (const l of u.lecciones) for (const p of l.preguntas) {
        const r = puntuacionPregunta(curso.id, l, p.id);
        total++; suma += r.p;
        if (r.vista) vistas++;
        if (estado.preguntas[p.id] && !estado.preguntas[p.id].u) falladas++;
      }
      const dominio = total ? suma / total : 0;
      const estadoTema = !vistas ? 'nuevo' : dominio >= 0.8 ? 'dominado' : dominio >= 0.5 ? 'progreso' : 'repasar';
      return { unidad: u, total, vistas, falladas, dominio, estado: estadoTema };
    });
  }

  /* Preguntas para repasar un tema: primero las falladas la última vez, luego
   * las de menor % de acierto; solo de lecciones ya completadas o con historial. */
  function preguntasRepasoTema(curso, unidadId, n = 10) {
    const u = curso.unidades.find(x => x.id === unidadId);
    if (!u) return [];
    const candidatas = [];
    for (const l of u.lecciones) {
      const completada = registroLeccion(curso.id, l.id)?.completada;
      for (const p of l.preguntas) {
        const s = estado.preguntas[p.id];
        if (!s && !completada) continue;
        const prioridad = s ? (s.u ? 2 : 0) + (s.v ? s.a / s.v : 0) : 1.5;
        candidatas.push({ p, prioridad: prioridad + Math.random() * 0.3 });
      }
    }
    return candidatas.sort((a, b) => a.prioridad - b.prioridad).slice(0, n).map(x => x.p);
  }

  /* ---------- Registro de una sesión ----------
   * tipo: 'leccion' | 'repaso' | 'tema' | 'examen'
   * resultados: [{ id, acierto }] de cada pregunta (para estadísticas por tema). */
  function registrarSesion({ curso, leccionId, tipo = 'leccion', titulo, aciertos, total, resultados = [], segundos, limite, unidades }) {
    revisarRacha();
    const valoracionAntes = valoracion(curso);
    const rachaAntes = rachaActual();
    const hoy = claveDia();
    const perfecta = aciertos === total && total > 0;

    // Registro de la lección (solo lecciones del camino)
    let esRepaso = tipo !== 'leccion' && tipo !== 'examen';
    if (tipo === 'leccion') {
      const lecciones = registroCurso(curso.id).lecciones;
      const reg = lecciones[leccionId] || (lecciones[leccionId] = {
        completada: false, mejorAcierto: 0, mejorAciertos: 0, veces: 0, aciertosTotales: 0, respondidasTotales: 0
      });
      esRepaso = reg.completada;
      reg.completada = true;
      reg.mejorAcierto = Math.max(reg.mejorAcierto || 0, total ? aciertos / total : 0);
      reg.mejorAciertos = Math.max(reg.mejorAciertos ?? Math.round((reg.mejorAcierto || 0) * total), aciertos);
      reg.veces += 1;
      reg.aciertosTotales += aciertos;
      reg.respondidasTotales += total;
      reg.ultimoDia = hoy;
    }

    // XP
    let xp = aciertos * XP.porAcierto + (perfecta && tipo !== 'examen' ? XP.bonusPerfecta : 0);
    if (esRepaso) xp = Math.round(xp * XP.factorRepaso);

    // Estadísticas por pregunta
    for (const { id, acierto } of resultados) {
      const s = estado.preguntas[id] || { v: 0, a: 0, u: 0 };
      s.v += 1; s.a += acierto ? 1 : 0; s.u = acierto ? 1 : 0; s.d = hoy;
      estado.preguntas[id] = s;
      if (!acierto) {
        const f = estado.fallos[id] || { veces: 0 };
        estado.fallos[id] = { veces: f.veces + 1, ultimoDia: hoy };
      }
    }
    estado.totales.respondidas += total;
    estado.totales.aciertos += aciertos;

    // Exámenes
    let nota = null;
    if (tipo === 'examen') {
      nota = total ? Math.round((aciertos / total) * 100) / 10 : 0;
      estado.examenes.push({ dia: hoy, hora: horaActual(), aciertos, total, nota, segundos, limite, unidades });
    }

    // Racha: se activa o se mantiene con cualquier sesión terminada
    let rachaNueva = false, protectorGanado = false;
    if (estado.racha.ultimoDia !== hoy) {
      estado.racha.actual = estado.racha.ultimoDia === claveAyer() ? estado.racha.actual + 1 : 1;
      estado.racha.ultimoDia = hoy;
      estado.racha.mejor = Math.max(estado.racha.mejor, estado.racha.actual);
      rachaNueva = true;
      if (estado.racha.actual % PROTECTOR.cadaDias === 0 && estado.protector.disponibles < PROTECTOR.maximo) {
        estado.protector.disponibles += 1;
        protectorGanado = true;
      }
    }
    if (!estado.diasActivos.includes(hoy)) estado.diasActivos.push(hoy);

    // Calendario: detalle del día
    const dia = estado.dias[hoy] || (estado.dias[hoy] = { preguntas: 0, aciertos: 0, xp: 0, sesiones: [] });
    dia.preguntas += total; dia.aciertos += aciertos; dia.xp += xp;
    dia.sesiones.push({ curso: curso.id, tipo, titulo: titulo || '', aciertos, total, xp, hora: horaActual() });

    estado.xpTotal += xp;
    guardar();

    return {
      xp, perfecta, esRepaso, aciertos, total, tipo, nota, segundos,
      rachaAntes, rachaDespues: rachaActual(), rachaNueva, protectorGanado,
      valoracionAntes, valoracionDespues: valoracion(curso)
    };
  }

  /* Marca logros nuevos; devuelve los ids que se acaban de conseguir. */
  function marcarLogros(ids) {
    const nuevos = ids.filter(id => !estado.logros[id]);
    for (const id of nuevos) estado.logros[id] = claveDia();
    if (nuevos.length) guardar();
    return nuevos;
  }

  const hoyDetalle = () => estado.dias[claveDia()] || { preguntas: 0, aciertos: 0, xp: 0, sesiones: [] };

  return {
    cargar, guardar, reiniciar, revisarRacha, tomarSalvados,
    claveDia, sumarDias, deClave,
    rachaActual, sesionHechaHoy, diasParaProtector,
    estadoLeccion, leccionActual, leccionesCompletadas, leccionesDominadas, registroLeccion,
    valoracion, metaValoracion, puntosValoracion, aciertosTotales,
    dominioTemas, preguntasRepasoTema,
    registrarSesion, marcarLogros, hoyDetalle,
    get xpTotal() { return estado.xpTotal; },
    get mejorRacha() { return estado.racha.mejor; },
    get diasActivos() { return estado.diasActivos; },
    get dias() { return estado.dias; },
    get protector() { return { ...estado.protector, maximo: PROTECTOR.maximo, cadaDias: PROTECTOR.cadaDias }; },
    get preguntas() { return estado.preguntas; },
    get totales() { return estado.totales; },
    get examenes() { return estado.examenes; },
    get logros() { return estado.logros; },
    get creado() { return estado.creado; },
    get almacenamientoDisponible() { return almacenamientoDisponible; },
    XP, PROTECTOR
  };
})();
