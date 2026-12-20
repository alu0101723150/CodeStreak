/* ajustes.js — Perfil y preferencias del usuario, guardados en localStorage.
 *
 * Va aparte del progreso (clave propia) para que "Borrar progreso" no borre
 * también el nombre, el avatar ni las preferencias.
 * El tema y el tamaño de letra se aplican en <html data-tema data-letra>; un
 * script en <head> de index.html los aplica antes de pintar para evitar parpadeos.
 */
const Ajustes = (() => {
  const CLAVE = 'codestreak:ajustes:v1';

  const OPCIONES = {
    tema: [['oscuro', 'Oscuro'], ['claro', 'Claro'], ['auto', 'Automático']],
    metaDiaria: [5, 10, 15, 20, 30],
    letra: [['pequena', 'Pequeña'], ['normal', 'Normal'], ['grande', 'Grande'], ['muy-grande', 'Muy grande']]
  };

  const POR_DEFECTO = {
    nombre: '',
    avatar: { tipo: 'color', valor: 0 },   // o { tipo: 'foto', datos: 'data:image/jpeg;base64,…' }
    tema: 'oscuro',                        // oscuro | claro | auto (oscuro por defecto)
    horaAviso: '20:00',
    metaDiaria: 10,                        // preguntas al día
    letra: 'normal',
    sonido: true,
    vibracion: true
  };

  let datos = { ...POR_DEFECTO };
  const oyentes = new Set();
  const mediaOscuro = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;

  function cargar() {
    try {
      const leido = JSON.parse(localStorage.getItem(CLAVE) || 'null');
      if (leido) datos = { ...POR_DEFECTO, ...leido };
    } catch (e) { console.warn('No se pudieron leer los ajustes:', e); }
    aplicar();
    mediaOscuro?.addEventListener?.('change', () => { if (datos.tema === 'auto') aplicar(); });
    return datos;
  }

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); }
    catch (e) { console.warn('No se pudieron guardar los ajustes:', e); }
  }

  /* Tema efectivo: el automático sigue al sistema. */
  function temaEfectivo() {
    if (datos.tema === 'auto') return mediaOscuro && !mediaOscuro.matches ? 'claro' : 'oscuro';
    return datos.tema;
  }

  function aplicar() {
    const raiz = document.documentElement;
    const tema = temaEfectivo();
    raiz.dataset.tema = tema;
    raiz.dataset.letra = datos.letra;
    raiz.style.colorScheme = tema === 'oscuro' ? 'dark' : 'light';
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
      m.setAttribute('content', tema === 'oscuro' ? '#050A1F' : '#EEF3FF');
      m.removeAttribute('media');
    });
  }

  function poner(clave, valor) {
    datos[clave] = valor;
    guardar();
    if (clave === 'tema' || clave === 'letra') aplicar();
    oyentes.forEach(f => f(clave, valor));
  }

  /* Minutos desde medianoche de la hora del aviso ("20:00" -> 1200). */
  function minutosAviso() {
    const [h, m] = String(datos.horaAviso || '20:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  return {
    cargar, poner, temaEfectivo, minutosAviso, OPCIONES,
    alCambiar: f => oyentes.add(f),
    get: clave => datos[clave],
    get todos() { return { ...datos }; }
  };
})();
