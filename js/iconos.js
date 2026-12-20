/* iconos.js — Iconos SVG en línea (sin dependencias, heredan el color con currentColor). */
const Iconos = (() => {
  const svg = (cuerpo, extra = '') =>
    `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${cuerpo}</svg>`;

  const I = {
    inicio: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
    progreso: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    volver: svg('<path d="M15 18l-6-6 6-6"/>'),
    cerrar: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    flecha: svg('<path d="M9 18l6-6-6-6"/>'),
    play: svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    candado: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    estrella: svg('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor"/>'),
    corona: svg('<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="currentColor"/>'),
    rayo: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor" stroke="none"/>'),
    diana: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>'),
    trofeo: svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>'),
    codigo: svg('<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'),
    borrar: svg('<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM17 9l-5 6M12 9l5 6"/>'),
    // El degradado #gFuego está definido una sola vez en index.html (un degradado dentro
    // de una pantalla oculta con display:none no se pinta).
    fuego: `<svg class="ico ico--fuego" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="url(#gFuego)" d="M12 2.5c.6 3 5.8 5.6 5.8 11.2A5.8 5.8 0 0 1 12 19.5a5.8 5.8 0 0 1-5.8-5.8c0-2.7 1.4-4.5 2.9-5.6-.1 1.9.7 3.3 2 3.6-.6-3.5.1-6.6.9-9.2z"/><path fill="#FFE29A" d="M12 19.5a2.6 2.6 0 0 1-2.6-2.6c0-1.6 1.3-2.6 2.6-4 1.3 1.4 2.6 2.4 2.6 4a2.6 2.6 0 0 1-2.6 2.6z"/>
    </svg>`
  };

  /* Hexágono del curso con su sigla, como en la guía visual. */
  function hexagono(sigla, color) {
    const id = 'hx' + Math.random().toString(36).slice(2, 7);
    return `<svg class="hex" viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#6A3DFF"/>
      </linearGradient></defs>
      <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="url(#${id})" opacity=".22"/>
      <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill="none" stroke="url(#${id})" stroke-width="2.5"/>
      <text x="32" y="38.5" text-anchor="middle" class="hex__txt">${Resaltado.escapar(sigla)}</text>
    </svg>`;
  }

  return { ...I, hexagono };
})();
