/* vistas/logros.js — Insignias conseguidas y por conseguir. */
(() => {
  const { esc, $, Vistas } = UI;

  Vistas.logros = function () {
    const lista = Logros.estado();
    const hechos = lista.filter(l => l.conseguido).length;
    const orden = [...lista.filter(l => l.conseguido), ...lista.filter(l => !l.conseguido).sort((a, b) => b.hecho / b.meta - a.hecho / a.meta)];
    $('#pantalla-logros').innerHTML = `
      ${UI.cabecera({ titulo: 'Logros' })}
      <section class="tarjeta logros-resumen">
        ${UI.anillo(Math.round((100 * hechos) / lista.length), '#FFC53D', { tam: 88, texto: `${hechos}/${lista.length}`, etiqueta: 'logros' })}
        <div>
          <p class="logros-resumen__titulo">${hechos ? `¡Llevas ${hechos} ${hechos === 1 ? 'logro' : 'logros'}!` : 'Tu vitrina está vacía'}</p>
          <p class="curso__meta">Completa lecciones, mantén la racha y aprueba el examen para desbloquear el resto.</p>
        </div>
      </section>
      <ul class="logros">
        ${orden.map(l => `
          <li class="logro ${l.conseguido ? 'logro--hecho' : ''}" style="--k:${esc(l.color)}">
            <span class="logro__insignia">${Iconos[l.icono] || Iconos.trofeo}${l.conseguido ? '' : `<span class="logro__candado">${Iconos.candado}</span>`}</span>
            <p class="logro__nombre">${esc(l.nombre)}</p>
            <p class="logro__desc">${esc(l.desc)}</p>
            ${l.conseguido
              ? `<p class="logro__fecha">${l.fecha ? esc(UI.fechaLarga(l.fecha)) : 'Conseguido'}</p>`
              : l.meta > 1 ? `<div class="logro__prog">${UI.barra(l.hecho / l.meta)}<span class="num">${l.hecho}/${l.meta}</span></div>` : ''}
          </li>`).join('')}
      </ul>`;
    App.mostrar('logros');
  };
})();
