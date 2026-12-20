/* progreso.js — Racha, XP, valoración 1-100 y guardado en localStorage.
 *
 * Todo el estado del usuario vive en un único objeto guardado bajo la
 * clave CLAVE. Si el navegador no deja usar localStorage, la app sigue
 * funcionando pero sin memoria entre visitas.
 */
const Progreso = (() => {
  const CLAVE = 'codestreak:progreso:v1';

  /* Reglas de XP (Fase 1). */
  const XP = {
    porAcierto: 10,
    bonusPerfecta: 10,
    factorRepaso: 0.5   // repetir una lección ya completada suma la mitad
  };

  let estado = nuevoEstado();
  let almacenamientoDisponible = true;

  function nuevoEstado() {
    return {
      version: 1,
      xpTotal: 0,
      racha: { actual: 0, mejor: 0, ultimoDia: null },
      diasActivos: [],        // 'AAAA-MM-DD' de cada día con sesión hecha
      cursos: {},             // cursoId -> { lecciones: { leccionId -> registro } }
      fallos: {}              // preguntaId -> { veces, ultimoDia } (para el repaso de la Fase 2)
    };
  }

  /* ---------- Fechas en hora local ---------- */
  function claveDia(fecha = new Date()) {
    const a = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${a}-${m}-${d}`;
  }
  function claveAyer() {
    const f = new Date();
    f.setDate(f.getDate() - 1);
    return claveDia(f);
  }

  /* ---------- Guardado ---------- */
  function cargar() {
    try {
      const texto = localStorage.getItem(CLAVE);
      if (texto) {
        const leido = JSON.parse(texto);
        estado = { ...nuevoEstado(), ...leido, racha: { ...nuevoEstado().racha, ...leido.racha } };
      }
    } catch (e) {
      almacenamientoDisponible = false;
      console.warn('No se pudo leer el progreso guardado:', e);
    }
    return estado;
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

  /* ---------- Racha ---------- */
  /* La racha guardada solo vale si el último día fue hoy o ayer. */
  function rachaActual() {
    const { actual, ultimoDia } = estado.racha;
    return (ultimoDia === claveDia() || ultimoDia === claveAyer()) ? actual : 0;
  }
  function sesionHechaHoy() {
    return estado.racha.ultimoDia === claveDia();
  }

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

  function leccionActual(curso) {
    return curso.lecciones.find(l => !registroLeccion(curso.id, l.id)?.completada) || null;
  }

  function leccionesCompletadas(curso) {
    return curso.lecciones.filter(l => registroLeccion(curso.id, l.id)?.completada).length;
  }

  /* ---------- Valoración 1-100 ----------
   * Opción elegida (apartado 11, pendiente de confirmar): niveles completados
   * ponderados con el porcentaje de aciertos. Cada lección aporta su MEJOR
   * porcentaje de aciertos, así la valoración nunca baja por un mal día.
   *   valoración = máx(1, redondeo(100 · Σ mejorAcierto / nº de lecciones))  */
  function valoracion(curso) {
    const total = curso.lecciones.length;
    if (!total) return 1;
    const suma = curso.lecciones.reduce(
      (s, l) => s + (registroLeccion(curso.id, l.id)?.mejorAcierto || 0), 0);
    return Math.max(1, Math.round((100 * suma) / total));
  }

  function aciertosTotales(curso) {
    const regs = Object.values(estado.cursos[curso.id]?.lecciones || {});
    return regs.reduce((acc, r) => ({ aciertos: acc.aciertos + (r.aciertosTotales || 0),
                                      respondidas: acc.respondidas + (r.respondidasTotales || 0) }),
                       { aciertos: 0, respondidas: 0 });
  }

  /* Se llama al terminar una lección. Devuelve el resumen para la pantalla final. */
  function registrarSesion({ curso, leccionId, aciertos, total, falladas }) {
    const valoracionAntes = valoracion(curso);
    const rachaAntes = rachaActual();
    const hoy = claveDia();

    // XP
    const reg = registroCurso(curso.id).lecciones[leccionId] ||
      (registroCurso(curso.id).lecciones[leccionId] = {
        completada: false, mejorAcierto: 0, veces: 0, aciertosTotales: 0, respondidasTotales: 0
      });
    const esRepaso = reg.completada || leccionId === 'repaso';
    const perfecta = aciertos === total;
    let xp = aciertos * XP.porAcierto + (perfecta ? XP.bonusPerfecta : 0);
    if (esRepaso) xp = Math.round(xp * XP.factorRepaso);

    // Registro de la lección
    const porcentaje = total ? aciertos / total : 0;
    reg.completada = true;
    reg.mejorAcierto = Math.max(reg.mejorAcierto, porcentaje);
    reg.veces += 1;
    reg.aciertosTotales += aciertos;
    reg.respondidasTotales += total;
    reg.ultimoDia = hoy;

    // Fallos (se guardan ya para el repaso espaciado de la Fase 2)
    for (const id of falladas) {
      const f = estado.fallos[id] || { veces: 0 };
      estado.fallos[id] = { veces: f.veces + 1, ultimoDia: hoy };
    }

    // Racha: se activa o se mantiene al completar la sesión
    let rachaNueva = false;
    if (estado.racha.ultimoDia !== hoy) {
      estado.racha.actual = estado.racha.ultimoDia === claveAyer() ? estado.racha.actual + 1 : 1;
      estado.racha.ultimoDia = hoy;
      estado.racha.mejor = Math.max(estado.racha.mejor, estado.racha.actual);
      rachaNueva = true;
    }
    if (!estado.diasActivos.includes(hoy)) estado.diasActivos.push(hoy);

    estado.xpTotal += xp;
    guardar();

    return {
      xp, perfecta, esRepaso, aciertos, total,
      rachaAntes, rachaDespues: rachaActual(), rachaNueva,
      valoracionAntes, valoracionDespues: valoracion(curso)
    };
  }

  return {
    cargar, guardar, reiniciar,
    rachaActual, sesionHechaHoy,
    estadoLeccion, leccionActual, leccionesCompletadas,
    valoracion, aciertosTotales, registrarSesion,
    get xpTotal() { return estado.xpTotal; },
    get mejorRacha() { return estado.racha.mejor; },
    get diasActivos() { return estado.diasActivos.length; },
    get almacenamientoDisponible() { return almacenamientoDisponible; },
    XP
  };
})();
