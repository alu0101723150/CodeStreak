/* ui.js — Piezas de interfaz compartidas por todas las pantallas:
 * cabecera con chips, barra de valoración, anillo, avatar, avisos flotantes
 * (toasts) y controles segmentados. Las pantallas viven en js/vistas/.
 */
const UI = (() => {
  const esc = s => Resaltado.escapar(String(s ?? ''));
  const $ = sel => document.querySelector(sel);
  const Vistas = {};

  function chips() {
    const hoy = Progreso.sesionHechaHoy();
    return `
      <div class="chips">
        <a class="chip chip--racha ${hoy ? 'chip--on' : ''}" href="#/perfil" title="Días seguidos con sesión">
          ${Iconos.fuego}<b>${Progreso.rachaActual()}</b><span class="sr"> días de racha</span>
        </a>
        <a class="chip chip--xp" href="#/estadisticas" title="Puntos de experiencia">
          ${Iconos.rayo}<b>${Progreso.xpTotal}</b><span class="sr"> XP</span>
        </a>
      </div>`;
  }

  function logo() {
    return `
      <a class="logo" href="#/inicio" aria-label="CodeStreak, inicio">
        <span class="logo__marca" aria-hidden="true">${Iconos.logo()}</span>
        <span class="logo__txt">Code<span>Streak</span></span>
      </a>`;
  }

  /* Cabecera de las pantallas principales: título (o logo) + chips. */
  function cabecera({ titulo, volver, extra = '', conChips = true } = {}) {
    return `
      <header class="cabecera">
        ${volver ? `<a class="boton-icono" href="${volver}" aria-label="Volver">${Iconos.volver}</a>` : ''}
        ${titulo ? `<h1 class="cabecera__titulo">${esc(titulo)}</h1>` : logo()}
        ${extra}
        ${conChips ? chips() : ''}
      </header>`;
  }

  const barraValoracion = v => `
    <div class="valoracion">
      <div class="valoracion__barra" role="meter" aria-valuemin="1" aria-valuemax="100" aria-valuenow="${v}" aria-label="Valoración">
        <div class="valoracion__relleno" style="width:${v}%"></div>
      </div>
      <span class="valoracion__num num">${v}<small>/100</small></span>
    </div>`;

  /* Barra fina genérica (0-1). */
  const barra = (fraccion, clase = '') => `
    <div class="barra ${clase}"><div class="barra__relleno" style="width:${Math.round(Math.max(0, Math.min(1, fraccion)) * 100)}%"></div></div>`;

  function anillo(v, color, { etiqueta = 'de 100', tam = 120, texto } = {}) {
    const r = 52, c = 2 * Math.PI * r, id = 'an' + Math.random().toString(36).slice(2, 7);
    return `
      <svg class="anillo" viewBox="0 0 120 120" width="${tam}" height="${tam}" role="img" aria-label="${esc(texto ?? v)} ${esc(etiqueta)}">
        <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${esc(color)}"/><stop offset="1" stop-color="#7B4DFF"/></linearGradient></defs>
        <circle cx="60" cy="60" r="${r}" class="anillo__fondo"/>
        <circle cx="60" cy="60" r="${r}" class="anillo__valor" stroke="url(#${id})"
                stroke-dasharray="${(c * Math.min(100, v)) / 100} ${c}" transform="rotate(-90 60 60)"/>
        <text x="60" y="64" class="anillo__num">${esc(texto ?? v)}</text>
        <text x="60" y="84" class="anillo__de">${esc(etiqueta)}</text>
      </svg>`;
  }

  /* Avatares predefinidos: degradados de la paleta. */
  const AVATARES = [
    ['#2F6BFF', '#7B4DFF'], ['#FF4D8D', '#7B4DFF'], ['#00C2FF', '#2F6BFF'], ['#2BD98F', '#00A3FF'],
    ['#FF9F1C', '#FF4D8D'], ['#A07BFF', '#4D8BFF'], ['#FFC53D', '#FF7A1C'], ['#5B6CFF', '#1B2A8F']
  ];
  function iniciales(nombre) {
    const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return '</>';
    return (partes[0][0] + (partes[1]?.[0] || '')).toUpperCase();
  }
  function avatar(tam = 'm', datos = Ajustes.todos) {
    const a = datos.avatar || { tipo: 'logo' };
    if (a.tipo === 'foto' && a.datos) {
      return `<span class="avatar avatar--${tam}"><img src="${esc(a.datos)}" alt=""></span>`;
    }
    if (a.tipo !== 'color') return `<span class="avatar avatar--logo avatar--${tam}">${Iconos.logo()}</span>`;
    const [c1, c2] = AVATARES[a.valor % AVATARES.length];
    return `<span class="avatar avatar--${tam}" style="--a1:${c1};--a2:${c2}"><span class="avatar__txt">${esc(iniciales(datos.nombre))}</span></span>`;
  }

  /* Aviso flotante, como el "¡Bien hecho!" de la guía. */
  function toast({ titulo, texto = '', icono = Iconos.check, tipo = 'ok', ms = 3800 }) {
    let zona = $('#toasts');
    const t = document.createElement('div');
    t.className = `toast toast--${tipo}`;
    t.setAttribute('role', 'status');
    t.innerHTML = `
      <span class="toast__icono" aria-hidden="true">${icono}</span>
      <span class="toast__txt"><b>${esc(titulo)}</b>${texto ? `<span>${esc(texto)}</span>` : ''}</span>
      <button type="button" class="toast__cerrar" aria-label="Cerrar aviso">${Iconos.cerrar}</button>`;
    const quitar = () => { t.classList.add('toast--sale'); setTimeout(() => t.remove(), 300); };
    t.querySelector('.toast__cerrar').onclick = quitar;
    zona.appendChild(t);
    setTimeout(quitar, ms);
  }

  /* Control segmentado accesible (grupo de radios con aspecto de botones). */
  function segmentado(nombre, opciones, actual, etiqueta) {
    return `
      <div class="segmentado" role="radiogroup" aria-label="${esc(etiqueta)}">
        ${opciones.map(([valor, texto]) => `
          <label class="segmentado__op">
            <input type="radio" name="${esc(nombre)}" value="${esc(valor)}" ${String(valor) === String(actual) ? 'checked' : ''}>
            <span>${esc(texto)}</span>
          </label>`).join('')}
      </div>`;
  }

  function interruptor(nombre, activo, etiqueta, disabled = false) {
    return `
      <label class="interruptor">
        <input type="checkbox" name="${esc(nombre)}" ${activo ? 'checked' : ''} ${disabled ? 'disabled' : ''} role="switch" aria-label="${esc(etiqueta)}">
        <span class="interruptor__pista" aria-hidden="true"><span class="interruptor__bola"></span></span>
      </label>`;
  }

  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function fechaLarga(clave) {
    const f = Progreso.deClave(clave);
    return `${DIAS_SEMANA[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}`;
  }
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;

  function barajar(lista) {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  return { esc, $, Vistas, chips, logo, cabecera, barraValoracion, barra, anillo, avatar, AVATARES, iniciales,
           toast, segmentado, interruptor, MESES, DIAS_SEMANA, fechaLarga, mmss, barajar };
})();
