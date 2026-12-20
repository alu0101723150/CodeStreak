/* logros.js — Definición de los logros y comprobación de cuáles se han conseguido.
 *
 * Cada logro calcula su progreso [hecho, meta] a partir del estado guardado,
 * así funcionan también con el progreso de fases anteriores. La fecha en que
 * se consigue se guarda en Progreso (marcarLogros) para enseñarla.
 */
const Logros = (() => {
  const max = (lista, f) => lista.reduce((m, x) => Math.max(m, f(x)), 0);
  const sesiones = () => Object.values(Progreso.dias).flatMap(d => d.sesiones);
  const cursoCompleto = id => {
    const c = Datos.curso(id);
    return c && c.lecciones.length ? [Progreso.leccionesCompletadas(c), c.lecciones.length] : [0, 1];
  };

  /* icono: nombre en Iconos; color: tono de la insignia */
  const LISTA = [
    { id: 'primera', nombre: 'Primer paso', desc: 'Completa tu primera lección.', icono: 'estrella', color: '#4D8BFF',
      progreso: () => [Math.min(1, Object.values(Progreso.dias).length || Progreso.diasActivos.length), 1] },
    { id: 'racha-3', nombre: 'En marcha', desc: 'Consigue una racha de 3 días.', icono: 'fuego', color: '#FF8A1F',
      progreso: () => [Math.min(Progreso.mejorRacha, 3), 3] },
    { id: 'racha-7', nombre: 'Semana de fuego', desc: 'Consigue una racha de 7 días.', icono: 'fuego', color: '#FF5A1F',
      progreso: () => [Math.min(Progreso.mejorRacha, 7), 7] },
    { id: 'racha-30', nombre: 'Imparable', desc: 'Consigue una racha de 30 días.', icono: 'fuego', color: '#FF3D6E',
      progreso: () => [Math.min(Progreso.mejorRacha, 30), 30] },
    { id: 'meta', nombre: 'Objetivo cumplido', desc: 'Llega a tu meta diaria de preguntas.', icono: 'diana', color: '#2BD98F',
      progreso: () => [Math.min(max(Object.values(Progreso.dias), d => d.preguntas), Ajustes.get('metaDiaria')), Ajustes.get('metaDiaria')] },
    { id: 'perfecta', nombre: 'Sin fallos', desc: 'Termina una sesión sin ningún fallo.', icono: 'corona', color: '#FFC53D',
      progreso: () => [Progreso.leccionesDominadas() || sesiones().some(s => s.total && s.aciertos === s.total) ? 1 : 0, 1] },
    { id: 'dominadas-5', nombre: 'Coleccionista de coronas', desc: 'Domina 5 lecciones (100 % de aciertos).', icono: 'corona', color: '#F5A300',
      progreso: () => [Math.min(Progreso.leccionesDominadas(), 5), 5] },
    { id: 'preguntas-100', nombre: 'Cien respuestas', desc: 'Responde 100 preguntas.', icono: 'check', color: '#7B4DFF',
      progreso: () => [Math.min(Progreso.totales.respondidas, 100), 100] },
    { id: 'preguntas-500', nombre: 'Quinientas', desc: 'Responde 500 preguntas.', icono: 'check', color: '#A07BFF',
      progreso: () => [Math.min(Progreso.totales.respondidas, 500), 500] },
    { id: 'xp-1000', nombre: 'Mil XP', desc: 'Acumula 1000 puntos de experiencia.', icono: 'rayo', color: '#FFC53D',
      progreso: () => [Math.min(Progreso.xpTotal, 1000), 1000] },
    { id: 'xp-5000', nombre: 'Cinco mil XP', desc: 'Acumula 5000 puntos de experiencia.', icono: 'rayo', color: '#FF9F1C',
      progreso: () => [Math.min(Progreso.xpTotal, 5000), 5000] },
    { id: 'ruby', nombre: 'Rubyista', desc: 'Completa todas las lecciones de Ruby.', icono: 'gema', color: '#FF4D8D',
      progreso: () => cursoCompleto('ruby') },
    { id: 'cpp', nombre: 'Maestro de C++', desc: 'Completa todas las lecciones de C++.', icono: 'engranaje', color: '#3D8BFF',
      progreso: () => cursoCompleto('cpp') },
    { id: 'examen-5', nombre: 'Aprobado', desc: 'Saca al menos un 5 en el modo examen LPP.', icono: 'examen', color: '#2BD98F',
      progreso: () => [Progreso.examenes.some(e => e.nota >= 5) ? 1 : 0, 1] },
    { id: 'examen-9', nombre: 'Sobresaliente', desc: 'Saca al menos un 9 en el modo examen LPP.', icono: 'trofeo', color: '#FFC53D',
      progreso: () => [Progreso.examenes.some(e => e.nota >= 9) ? 1 : 0, 1] },
    { id: 'protector', nombre: 'Salvavidas', desc: 'Un protector ha salvado tu racha.', icono: 'escudo', color: '#4DD0FF',
      progreso: () => [Progreso.protector.usados.length ? 1 : 0, 1] },
    { id: 'madrugador', nombre: 'Madrugador', desc: 'Haz una sesión antes de las 9:00.', icono: 'sol', color: '#FFB347',
      progreso: () => [sesiones().some(s => s.hora < '09:00') ? 1 : 0, 1] },
    { id: 'buho', nombre: 'Búho nocturno', desc: 'Haz una sesión después de las 23:00.', icono: 'luna', color: '#8C7BFF',
      progreso: () => [sesiones().some(s => s.hora >= '23:00') ? 1 : 0, 1] }
  ];

  function estado() {
    return LISTA.map(l => {
      const [hecho, meta] = l.progreso();
      return { ...l, hecho, meta, conseguido: !!Progreso.logros[l.id] || hecho >= meta, fecha: Progreso.logros[l.id] || null };
    });
  }

  /* Revisa la lista y guarda los conseguidos. Devuelve los nuevos (para el aviso). */
  function revisar() {
    const lista = estado();
    const nuevos = Progreso.marcarLogros(lista.filter(l => l.hecho >= l.meta).map(l => l.id));
    return lista.filter(l => nuevos.includes(l.id));
  }

  return { estado, revisar, total: LISTA.length };
})();
