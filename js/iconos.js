/* iconos.js — Iconos SVG en línea (sin dependencias).
 *
 * Un solo sistema: rejilla de 24 px, esquinas redondeadas y dos variantes
 *  - de línea (trazo 2 px) para acciones de la interfaz;
 *  - macizos para la barra inferior, insignias y estadísticas, como en la guía.
 * Todos heredan el color con currentColor salvo el fuego, que lleva su degradado.
 */
const Iconos = (() => {
  const linea = cuerpo =>
    `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${cuerpo}</svg>`;
  const macizo = cuerpo =>
    `<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${cuerpo}</svg>`;

  const I = {
    /* ----- Barra inferior (macizos) ----- */
    inicio: macizo('<path d="M10.6 2.6a2.2 2.2 0 0 1 2.8 0l7.4 6.1c.5.4.8 1 .8 1.7V19a2.5 2.5 0 0 1-2.5 2.5H15a1 1 0 0 1-1-1V16a2 2 0 0 0-4 0v4.5a1 1 0 0 1-1 1H4.9A2.5 2.5 0 0 1 2.4 19v-8.6c0-.7.3-1.3.8-1.7z"/>'),
    estadisticas: macizo('<rect x="3" y="12" width="4.6" height="9" rx="1.6"/><rect x="9.7" y="3" width="4.6" height="18" rx="1.6"/><rect x="16.4" y="8" width="4.6" height="13" rx="1.6"/>'),
    logros: macizo('<path d="M7 2.5h10a1 1 0 0 1 1 1V5h2.2a1 1 0 0 1 1 1v1.3a4.7 4.7 0 0 1-4.1 4.7A6 6 0 0 1 13 15.9V18h2.5a1.5 1.5 0 0 1 1.5 1.5v1a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-1A1.5 1.5 0 0 1 8.5 18H11v-2.1A6 6 0 0 1 6.9 12 4.7 4.7 0 0 1 2.8 7.3V6a1 1 0 0 1 1-1H6V3.5a1 1 0 0 1 1-1zM6 7H4.8v.3A2.7 2.7 0 0 0 6.3 9.7 6 6 0 0 1 6 8zm12 0v1a6 6 0 0 1-.3 1.7 2.7 2.7 0 0 0 1.5-2.4V7z"/>'),
    perfil: macizo('<circle cx="12" cy="7.5" r="4.5"/><path d="M3.5 20.2C3.5 15.9 7.3 13.5 12 13.5s8.5 2.4 8.5 6.7a1.3 1.3 0 0 1-1.3 1.3H4.8a1.3 1.3 0 0 1-1.3-1.3z"/>'),
    engranaje: macizo('<path fill-rule="evenodd" d="M10.3 2h3.4l.6 2.6c.6.2 1.2.5 1.7.9l2.5-.9 1.7 2.9-2 1.8a7.6 7.6 0 0 1 0 1.9l2 1.8-1.7 2.9-2.5-.9c-.5.4-1.1.7-1.7.9l-.6 2.6h-3.4l-.6-2.6c-.6-.2-1.2-.5-1.7-.9l-2.5.9-1.7-2.9 2-1.8a7.6 7.6 0 0 1 0-1.9l-2-1.8 1.7-2.9 2.5.9c.5-.4 1.1-.7 1.7-.9zM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z" transform="translate(0 1)"/>'),

    /* ----- Insignias y estadísticas (macizos) ----- */
    estrella: macizo('<path d="M12 2.8c.4 0 .7.2.9.6l2.3 4.7 5.2.8c.8.1 1.1 1.1.5 1.7l-3.7 3.6.9 5.1c.1.8-.7 1.4-1.4 1l-4.7-2.4-4.6 2.4c-.7.4-1.6-.2-1.4-1l.9-5.1-3.8-3.6c-.6-.6-.2-1.6.6-1.7l5.1-.8 2.3-4.7c.2-.4.5-.6.9-.6z"/>'),
    corona: macizo('<path d="M3.2 7.4a1 1 0 0 1 1.6-.8l3.6 2.9 2.8-4.6a1 1 0 0 1 1.6 0l2.8 4.6 3.6-2.9a1 1 0 0 1 1.6.8L19.6 18a1.5 1.5 0 0 1-1.5 1.3H5.9A1.5 1.5 0 0 1 4.4 18z"/>'),
    rayo: macizo('<path d="M13.6 2.2c.5-.6 1.4-.1 1.3.6l-1 6.7h5.2c.7 0 1.1.8.7 1.4l-8.4 10.9c-.5.6-1.4.1-1.3-.6l1-6.7H5.9c-.7 0-1.1-.8-.7-1.4z"/>'),
    trofeo: macizo('<path d="M7 2.5h10a1 1 0 0 1 1 1V5h2.2a1 1 0 0 1 1 1v1.3a4.7 4.7 0 0 1-4.1 4.7A6 6 0 0 1 13 15.9V18h2.5a1.5 1.5 0 0 1 1.5 1.5v1a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-1A1.5 1.5 0 0 1 8.5 18H11v-2.1A6 6 0 0 1 6.9 12 4.7 4.7 0 0 1 2.8 7.3V6a1 1 0 0 1 1-1H6V3.5a1 1 0 0 1 1-1z"/>'),
    escudo: macizo('<path d="M11.3 2.2a1.8 1.8 0 0 1 1.4 0l6.6 2.6c.7.3 1.2 1 1.2 1.7v4.6c0 5-3.3 8.9-7.8 10.6a2 2 0 0 1-1.4 0C6.8 20 3.5 16.1 3.5 11.1V6.5c0-.7.5-1.4 1.2-1.7z"/>'),
    gema: macizo('<path d="M7.2 3h9.6c.4 0 .8.2 1 .5l3.3 4.6c.3.4.3 1-.1 1.4l-8.1 10.6a1.2 1.2 0 0 1-1.8 0L3 9.5a1.2 1.2 0 0 1-.1-1.4l3.3-4.6c.2-.3.6-.5 1-.5z"/>'),
    examen: macizo('<path d="M8.5 2h7a1 1 0 0 1 1 1v1H18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1.5V3a1 1 0 0 1 1-1zm7.7 9.2a1 1 0 0 0-1.4-1.4L11 13.6l-1.8-1.8a1 1 0 0 0-1.4 1.4l2.5 2.5a1 1 0 0 0 1.4 0z"/>'),
    sol: macizo('<circle cx="12" cy="12" r="4.6"/><path d="M12 1.5a1 1 0 0 1 1 1v1.6a1 1 0 0 1-2 0V2.5a1 1 0 0 1 1-1zm0 17.4a1 1 0 0 1 1 1v1.6a1 1 0 0 1-2 0v-1.6a1 1 0 0 1 1-1zM22.5 12a1 1 0 0 1-1 1h-1.6a1 1 0 0 1 0-2h1.6a1 1 0 0 1 1 1zM5.1 12a1 1 0 0 1-1 1H2.5a1 1 0 0 1 0-2h1.6a1 1 0 0 1 1 1zm14.3-7.4a1 1 0 0 1 0 1.4l-1.1 1.1a1 1 0 1 1-1.4-1.4L18 4.6a1 1 0 0 1 1.4 0zM7.1 16.9a1 1 0 0 1 0 1.4L6 19.4A1 1 0 1 1 4.6 18l1.1-1.1a1 1 0 0 1 1.4 0zm12.3 2.5a1 1 0 0 1-1.4 0l-1.1-1.1a1 1 0 0 1 1.4-1.4l1.1 1.1a1 1 0 0 1 0 1.4zM7.1 7.1a1 1 0 0 1-1.4 0L4.6 6A1 1 0 1 1 6 4.6l1.1 1.1a1 1 0 0 1 0 1.4z"/>'),
    luna: macizo('<path d="M20.6 14.6a8.6 8.6 0 0 1-11.2-11 .8.8 0 0 0-1-1A9.9 9.9 0 1 0 21.6 15.6a.8.8 0 0 0-1-1z"/>'),
    reloj: macizo('<path d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zm0 4a1 1 0 0 0-1 1V12c0 .3.1.5.3.7l3 3a1 1 0 0 0 1.4-1.4L13 11.6V7.5a1 1 0 0 0-1-1z"/>'),
    campana: macizo('<path d="M12 2.2a1.3 1.3 0 0 1 1.3 1.3v.6a6.3 6.3 0 0 1 5 6.2v3.6l1.6 2.6c.5.8-.1 1.8-1 1.8H5.1c-.9 0-1.5-1-1-1.8l1.6-2.6v-3.6a6.3 6.3 0 0 1 5-6.2v-.6A1.3 1.3 0 0 1 12 2.2zM9.5 19.5h5a2.5 2.5 0 0 1-5 0z"/>'),
    calendario: macizo('<path d="M8 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h1.5A2.5 2.5 0 0 1 21 6.5v12a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-12A2.5 2.5 0 0 1 5.5 4H7V3a1 1 0 0 1 1-1zM5 10v8.5c0 .3.2.5.5.5h13c.3 0 .5-.2.5-.5V10z"/>'),

    /* ----- Interfaz (línea) ----- */
    volver: linea('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    descargar: linea('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'),
    subir: linea('<path d="M12 15V3M7 8l5-5 5 5M4 20h16"/>'),
    atras: linea('<path d="M15 18l-6-6 6-6"/>'),
    cerrar: linea('<path d="M18 6 6 18M6 6l12 12"/>'),
    flecha: linea('<path d="M9 18l6-6-6-6"/>'),
    play: macizo('<path d="M8 4.8c0-.9 1-1.4 1.7-.9l9.6 6.6c.7.5.7 1.5 0 2L9.7 19.1c-.7.5-1.7 0-1.7-.9z"/>'),
    check: linea('<path d="M20 6 9 17l-5-5"/>'),
    x: linea('<path d="M18 6 6 18M6 6l12 12"/>'),
    candado: macizo('<path d="M12 2.5A4.5 4.5 0 0 1 16.5 7v3H17a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2h.5V7A4.5 4.5 0 0 1 12 2.5zm0 2A2.5 2.5 0 0 0 9.5 7v3h5V7A2.5 2.5 0 0 0 12 4.5z"/>'),
    diana: linea('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>'),
    codigo: linea('<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'),
    borrar: linea('<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM17 9l-5 6M12 9l5 6"/>'),
    lapiz: linea('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
    camara: linea('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>'),
    papelera: linea('<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>'),
    repetir: linea('<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>'),
    altavoz: linea('<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
    vibrar: linea('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M3 8v8M21 8v8"/>'),
    letra: linea('<path d="M4 19 9.5 5h1L16 19M6.2 14h7.6M17 19l2.5-6.5h.5L22.5 19"/>'),
    monitor: linea('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
    cronometro: linea('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M19 6l1.5-1.5"/>'),
    ojo: linea('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),

    /* Fuego con degradado (definido una sola vez en index.html: un degradado
     * dentro de una pantalla oculta con display:none no se pinta). */
    fuego: `<svg class="ico ico--fuego" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="url(#gFuego)" d="M12 1.8c.7 3.2 6.4 6 6.4 12.1A6.4 6.4 0 0 1 12 20.3a6.4 6.4 0 0 1-6.4-6.4c0-3 1.5-5 3.2-6.2-.1 2.1.8 3.6 2.2 4-.7-3.9.1-7.3 1-9.9z"/><path fill="#FFE29A" d="M12 20.3a2.9 2.9 0 0 1-2.9-2.9c0-1.8 1.5-2.9 2.9-4.4 1.4 1.5 2.9 2.6 2.9 4.4a2.9 2.9 0 0 1-2.9 2.9z"/>
    </svg>`
  };

  /* Hexágono del curso con su sigla, como en la guía visual. */
  function hexagono(sigla, color) {
    const id = 'hx' + Math.random().toString(36).slice(2, 7);
    return `<svg class="hex" viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#5B3CFF"/>
      </linearGradient></defs>
      <path d="M28 4.3a8 8 0 0 1 8 0l17.7 10.2a8 8 0 0 1 4 6.9v20.4a8 8 0 0 1-4 6.9L36 59a8 8 0 0 1-8 0L10.3 48.7a8 8 0 0 1-4-6.9V21.4a8 8 0 0 1 4-6.9z" fill="url(#${id})"/>
      <path d="M28 4.3a8 8 0 0 1 8 0l17.7 10.2a8 8 0 0 1 4 6.9v20.4a8 8 0 0 1-4 6.9L36 59a8 8 0 0 1-8 0L10.3 48.7a8 8 0 0 1-4-6.9V21.4a8 8 0 0 1 4-6.9z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>
      <text x="32" y="38.5" text-anchor="middle" class="hex__txt">${Resaltado.escapar(sigla)}</text>
    </svg>`;
  }

  /* Logo oficial: monograma CS cuadriculado (C azul, S morado y llama encima).
   * Los degradados #gLogoC y #gLogoS están definidos una sola vez en index.html. */
  const logo = (clase = 'monograma') =>
    `<svg class="${clase}" viewBox="1200 390 620 570" aria-hidden="true" focusable="false">
      <path fill="url(#gLogoC)" d="M1218 545 1290 475H1550L1468 557H1345L1305 600V768L1345 806H1530L1448 890H1295L1218 815Z"/>
      <path fill="url(#gLogoS)" d="M1470 612 1537 545H1800V575L1752 625H1555V700H1727L1802 775V870L1727 945H1455L1537 862H1717V785H1540L1470 715Z"/>
      <path fill="url(#gLogoS)" d="M1642 529 1757 405 1750 462 1757 512 1788 478 1802 529H1722V502L1695 529Z"/>
    </svg>`;

  return { ...I, hexagono, logo };
})();
