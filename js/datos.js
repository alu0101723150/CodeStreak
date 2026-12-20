/* datos.js — Carga de los archivos de contenido (data/*.json).
 *
 * El motor no conoce ningún curso: lee data/cursos.json para saber qué
 * cursos hay y después carga data/<curso>.json de cada uno.
 * Añadir un curso = añadir su JSON y su id en data/cursos.json.
 */
const Datos = (() => {
  const cursos = [];          // en el orden de data/cursos.json
  const porId = new Map();    // id de curso -> curso

  async function leerJSON(ruta) {
    const resp = await fetch(ruta, { cache: 'no-cache' });
    if (!resp.ok) throw new Error(`No se pudo cargar ${ruta} (${resp.status})`);
    return resp.json();
  }

  /* Campos que necesita cada tipo de ejercicio, además de id, tipo, enunciado y explicacion. */
  const esIndice = p => Array.isArray(p.opciones) && p.opciones.length >= 2 &&
    Number.isInteger(p.respuesta) && p.respuesta >= 0 && p.respuesta < p.opciones.length;
  const VALIDAR = {
    'concepto': esIndice,
    'completa-codigo': p => esIndice(p) && typeof p.codigo === 'string' && p.codigo.includes('____'),
    'salida-por-pantalla': p => esIndice(p) && typeof p.codigo === 'string',
    'comparador': p => esIndice(p) && typeof p.codigoCpp === 'string',
    'verdadero-falso': p => typeof p.respuesta === 'boolean',
    'ordena-lineas': p => Array.isArray(p.lineas) && p.lineas.length >= 2,
    'rellena-hueco': p => typeof p.codigo === 'string' && p.codigo.includes('____') &&
      (typeof p.respuesta === 'string' || (Array.isArray(p.respuesta) && p.respuesta.length > 0)),
    'empareja': p => Array.isArray(p.pares) && p.pares.length >= 2 && p.pares.every(x => Array.isArray(x) && x.length === 2),
    'escribe-codigo': p => typeof p.solucion === 'string' && Array.isArray(p.comprobacion) &&
      p.comprobacion.length > 0 && p.comprobacion.every(c => { try { new RegExp(c.regex); return !!c.mensaje; } catch { return false; } })
  };

  /* Regla de oro: ninguna pregunta entra sin explicación ni con datos rotos. */
  function preguntaValida(p) {
    const falta = ['id', 'tipo', 'enunciado', 'explicacion'].filter(c => !p[c]);
    if (falta.length) {
      console.warn(`Pregunta ${p.id || '(sin id)'} descartada: falta ${falta.join(', ')}`);
      return false;
    }
    if (!VALIDAR[p.tipo]) {
      console.warn(`Pregunta ${p.id} descartada: tipo desconocido "${p.tipo}"`);
      return false;
    }
    if (!VALIDAR[p.tipo](p)) {
      console.warn(`Pregunta ${p.id} descartada: datos incompletos para el tipo ${p.tipo}`);
      return false;
    }
    return true;
  }

  function prepararCurso(json) {
    const preguntas = new Map();
    for (const p of json.preguntas || []) {
      if (preguntaValida(p)) preguntas.set(p.id, p);
    }

    // Cada lección se queda solo con las preguntas que existen y son válidas.
    const unidades = (json.unidades || []).map(u => ({
      ...u,
      lecciones: (u.lecciones || [])
        .map(l => ({
          ...l,
          unidadId: u.id,
          preguntas: (l.preguntas || []).map(id => {
            if (!preguntas.has(id)) console.warn(`Lección ${l.id}: la pregunta ${id} no existe`);
            return preguntas.get(id);
          }).filter(Boolean)
        }))
        .filter(l => l.preguntas.length > 0)
    }));

    // Lista plana de lecciones jugables, en orden de camino.
    const lecciones = unidades.flatMap(u => u.lecciones);

    return { ...json, unidades, lecciones, preguntasPorId: preguntas };
  }

  async function cargar() {
    const indice = await leerJSON('data/cursos.json');
    const jsons = await Promise.all(indice.cursos.map(id => leerJSON(`data/${id}.json`)));
    cursos.length = 0;
    porId.clear();
    for (const json of jsons) {
      const curso = prepararCurso(json);
      cursos.push(curso);
      porId.set(curso.id, curso);
    }
    return cursos;
  }

  return {
    cargar,
    cursos: () => cursos,
    curso: id => porId.get(id),
    leccion: (cursoId, leccionId) => porId.get(cursoId)?.lecciones.find(l => l.id === leccionId)
  };
})();
