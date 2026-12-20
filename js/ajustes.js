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
    avatar: { tipo: 'logo' },              // o { tipo: 'color', valor: n } o { tipo: 'foto', datos: 'data:image/jpeg;base64,…' }
    version: 2,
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
      if (leido) {
        datos = { ...POR_DEFECTO, ...leido };
        // Fase 4: el avatar por defecto pasa a ser el logo. Quien seguía con el
        // color por defecto de la Fase 3 (sin versión) recibe el logo; el resto se respeta.
        if (!leido.version) {
          if (leido.avatar?.tipo === 'color' && leido.avatar.valor === 0) datos.avatar = { tipo: 'logo' };
          datos.version = 2;
          guardar();
        }
      }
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
      m.setAttribute('content', tema === 'oscuro' ? '#050B24' : '#EEF3FF');
      m.removeAttribute('media');
    });
  }

  function poner(clave, valor) {
    datos[clave] = valor;
    guardar();
    if (clave === 'tema' || clave === 'letra') aplicar();
    oyentes.forEach(f => f(clave, valor));
  }

  /* Ajustes leídos de una copia de seguridad: se toma solo lo conocido y válido;
   * lo que falte o esté mal se queda como estaba. */
  function sanear(a) {
    if (!a || typeof a !== 'object') return {};
    const r = {};
    if (typeof a.nombre === 'string') r.nombre = a.nombre.slice(0, 24);
    const av = a.avatar;
    if (av?.tipo === 'logo') r.avatar = { tipo: 'logo' };
    else if (av?.tipo === 'color' && Number.isInteger(av.valor) && av.valor >= 0) r.avatar = { tipo: 'color', valor: av.valor };
    else if (av?.tipo === 'foto' && typeof av.datos === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(av.datos))
      r.avatar = { tipo: 'foto', datos: av.datos };
    if (OPCIONES.tema.some(([v]) => v === a.tema)) r.tema = a.tema;
    if (typeof a.horaAviso === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(a.horaAviso)) r.horaAviso = a.horaAviso;
    if (OPCIONES.metaDiaria.includes(a.metaDiaria)) r.metaDiaria = a.metaDiaria;
    if (OPCIONES.letra.some(([v]) => v === a.letra)) r.letra = a.letra;
    if (typeof a.sonido === 'boolean') r.sonido = a.sonido;
    if (typeof a.vibracion === 'boolean') r.vibracion = a.vibracion;
    return r;
  }
  function importar(a) {
    datos = { ...datos, ...sanear(a), version: 2 };
    guardar();
    aplicar();
    oyentes.forEach(f => f('*', null));
  }

  /* Minutos desde medianoche de la hora del aviso ("20:00" -> 1200). */
  function minutosAviso() {
    const [h, m] = String(datos.horaAviso || '20:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  return {
    cargar, poner, temaEfectivo, minutosAviso, OPCIONES, sanear, importar,
    alCambiar: f => oyentes.add(f),
    get: clave => datos[clave],
    get todos() { return { ...datos }; }
  };
})();
