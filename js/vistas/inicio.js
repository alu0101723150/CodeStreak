/* vistas/inicio.js — Inicio: aviso del día, racha con meta diaria, cursos y modo examen. */
(() => {
  const { esc, $, Vistas } = UI;

  function tarjetaAviso() {
    const a = App.avisoPendiente();
    if (!a) return '';
    return `
      <section class="tarjeta aviso-dia ${a.pasada ? 'aviso-dia--urgente' : ''}" aria-live="polite">
        <span class="aviso-dia__icono">${Iconos.campana}</span>
        <div class="aviso-dia__txt">
          <p class="aviso-dia__titulo">${a.pasada ? `¡Son más de las ${esc(a.hora)}!` : 'Tu sesión de hoy está pendiente'}</p>
          <p>${a.pasada ? 'Haz una lección ahora para no perder la racha.' : `Aviso programado a las ${esc(a.hora)} · cámbialo en Ajustes.`}</p>
        </div>
      </section>`;
  }

  function tarjetaRacha() {
    const racha = Progreso.rachaActual();
    const hoy = Progreso.sesionHechaHoy();
    const meta = Ajustes.get('metaDiaria');
    const hechas = Progreso.hoyDetalle().preguntas;
    const prot = Progreso.protector;
    return `
      <a class="tarjeta racha ${hoy ? 'racha--hecha' : ''}" href="#/perfil">
        <span class="racha__fuego">${Iconos.fuego}</span>
        <span class="racha__info">
          <span class="racha__num num">${racha} ${racha === 1 ? 'día' : 'días'} de racha</span>
          <span class="racha__txt">${hoy ? '¡Sesión de hoy hecha! Sigue así.'
            : racha > 0 ? 'Haz una lección hoy para no perderla.' : 'Completa una lección para encenderla.'}</span>
          <span class="meta-dia">
            <span class="meta-dia__etq">Meta diaria <b class="num">${Math.min(hechas, meta)}/${meta}</b></span>
            ${UI.barra(hechas / meta, hechas >= meta ? 'barra--ok' : '')}
          </span>
        </span>
        <span class="racha__lado">
          <span class="racha__escudos" title="Protectores de racha: ${prot.disponibles} de ${prot.maximo}">
            ${Array.from({ length: prot.maximo }, (_, i) => `<span class="escudito ${i < prot.disponibles ? 'escudito--on' : ''}">${Iconos.escudo}</span>`).join('')}
          </span>
          <span class="racha__ir">${Iconos.flecha}</span>
        </span>
      </a>`;
  }

  function tarjetaCurso(c) {
    const total = c.lecciones.length;
    const hechas = Progreso.leccionesCompletadas(c);
    const siguiente = Progreso.leccionActual(c);
    const v = Progreso.valoracion(c);
    let accion;
    if (!total) accion = `<a class="boton boton--secundario" href="#/camino/${c.id}">Ver camino</a>`;
    else if (siguiente) accion = `<a class="boton boton--primario" href="#/leccion/${c.id}/${siguiente.id}">${Iconos.play} ${hechas ? 'Continuar' : 'Empezar'}</a>`;
    else accion = `<a class="boton boton--primario" href="#/leccion/${c.id}/repaso">${Iconos.play} Sesión de repaso</a>`;
    return `
      <article class="tarjeta curso" style="--c:${esc(c.color || '#3D8BFF')}">
        <a class="curso__cabeza" href="#/camino/${c.id}">
          ${Iconos.hexagono(c.sigla || c.nombre.slice(0, 2), c.color || '#3D8BFF')}
          <span class="curso__titulos">
            <span class="curso__nombre">${esc(c.nombre)}</span>
            <span class="curso__desc">${esc(c.descripcion || '')}</span>
          </span>
          <span class="curso__ir">${Iconos.flecha}</span>
        </a>
        <p class="etiqueta">Valoración</p>
        ${UI.barraValoracion(v)}
        <p class="curso__meta">${total ? `${hechas} de ${total} lecciones completadas` : 'Contenido en preparación'}</p>
        <div class="curso__acciones">${accion}</div>
      </article>`;
  }

  Vistas.inicio = function () {
    const ruby = Datos.curso('ruby');
    const ultimo = Progreso.examenes.at(-1);
    $('#pantalla-inicio').innerHTML = `
      ${UI.cabecera()}
      ${tarjetaAviso()}
      ${tarjetaRacha()}
      <h2 class="seccion-titulo">Tus cursos</h2>
      ${Datos.cursos().map(tarjetaCurso).join('')}
      ${ruby?.lecciones.length ? `
        <a class="tarjeta examen-cta" href="#/examen">
          <span class="examen-cta__icono">${Iconos.cronometro}</span>
          <span class="examen-cta__txt">
            <span class="examen-cta__titulo">Modo examen LPP</span>
            <span class="examen-cta__sub">Contrarreloj mezclando temas de Ruby · nota al final${ultimo ? ` · último: <b class="num">${String(ultimo.nota).replace('.', ',')}</b>` : ''}</span>
          </span>
          <span class="curso__ir">${Iconos.flecha}</span>
        </a>` : ''}`;
    App.mostrar('inicio');
  };
})();
