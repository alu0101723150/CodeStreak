/* vistas/ajustes.js — Ajustes: perfil, apariencia, práctica diaria, sonido y datos.
 * Cada cambio se guarda al momento (sin botón Guardar). */
(() => {
  const { esc, $, Vistas } = UI;

  function fila(icono, titulo, sub, control) {
    return `
      <div class="ajuste">
        <span class="ajuste__icono">${icono}</span>
        <div class="ajuste__txt"><p class="ajuste__titulo">${titulo}</p>${sub ? `<p class="ajuste__sub">${sub}</p>` : ''}</div>
        ${control ? `<div class="ajuste__control">${control}</div>` : ''}
      </div>`;
  }

  /* Reduce la foto a 160×160 px (recorte cuadrado) para que quepa en localStorage. */
  function leerFoto(archivo) {
    return new Promise((ok, mal) => {
      const img = new Image();
      img.onload = () => {
        const lado = Math.min(img.width, img.height), t = 160;
        const cv = document.createElement('canvas');
        cv.width = cv.height = t;
        cv.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, t, t);
        URL.revokeObjectURL(img.src);
        ok(cv.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = mal;
      img.src = URL.createObjectURL(archivo);
    });
  }

  Vistas.ajustes = function () {
    const aj = Ajustes.todos;
    const O = Ajustes.OPCIONES;
    $('#pantalla-ajustes').innerHTML = `
      <header class="cabecera">
        <a class="boton-icono" href="#/perfil" aria-label="Volver al perfil">${Iconos.volver}</a>
        <h1 class="cabecera__titulo">Ajustes</h1>
      </header>

      <h2 class="seccion-titulo">Perfil</h2>
      <section class="tarjeta ajustes-perfil">
        <div class="ajustes-perfil__fila">
          <span id="avatar-actual">${UI.avatar('l')}</span>
          <label class="campo">
            <span class="campo__etq">Nombre</span>
            <input class="campo__input" id="nombre" type="text" maxlength="24" autocomplete="nickname" placeholder="¿Cómo te llamas?" value="${esc(aj.nombre)}">
          </label>
        </div>
        <p class="campo__etq">Avatar</p>
        <div class="avatares" role="radiogroup" aria-label="Avatar">
          ${UI.AVATARES.map((_, i) => `
            <button type="button" class="avatares__op" role="radio" data-avatar="${i}"
              aria-checked="${aj.avatar.tipo === 'color' && aj.avatar.valor === i}" aria-label="Avatar de color ${i + 1}">
              ${UI.avatar('s', { ...aj, avatar: { tipo: 'color', valor: i } })}</button>`).join('')}
          <label class="avatares__op avatares__foto ${aj.avatar.tipo === 'foto' ? 'avatares__foto--on' : ''}" title="Subir una foto">
            ${aj.avatar.tipo === 'foto' ? UI.avatar('s') : `<span class="avatar avatar--s avatar--vacio">${Iconos.camara}</span>`}
            <input type="file" accept="image/*" id="foto" class="sr"><span class="sr">Subir una foto</span>
          </label>
        </div>
      </section>

      <h2 class="seccion-titulo">Apariencia</h2>
      <section class="tarjeta lista-ajustes">
        ${fila(Iconos.luna, 'Tema', 'Oscuro por defecto; «Automático» sigue al sistema.', '')}
        ${UI.segmentado('tema', O.tema, aj.tema, 'Tema')}
        ${fila(Iconos.letra, 'Tamaño de letra', 'Afecta a toda la app, también al código.', '')}
        ${UI.segmentado('letra', O.letra, aj.letra, 'Tamaño de letra')}
        <p class="vista-previa">Vista previa: <code class="en-linea">puts "Hola, #{nombre}"</code></p>
      </section>

      <h2 class="seccion-titulo">Práctica diaria</h2>
      <section class="tarjeta lista-ajustes">
        ${fila(Iconos.diana, 'Meta diaria', 'Preguntas que quieres responder cada día.', '')}
        ${UI.segmentado('metaDiaria', O.metaDiaria.map(n => [n, String(n)]), aj.metaDiaria, 'Meta diaria')}
        ${fila(Iconos.campana, 'Hora del aviso', 'Si a esta hora no has hecho la sesión, la app te avisa.',
          `<input class="campo__input campo__input--hora" type="time" id="horaAviso" value="${esc(aj.horaAviso)}" aria-label="Hora del aviso diario">`)}
      </section>

      <h2 class="seccion-titulo">Sonido y vibración</h2>
      <section class="tarjeta lista-ajustes">
        ${fila(Iconos.altavoz, 'Sonido', 'Al acertar, fallar y terminar.', UI.interruptor('sonido', aj.sonido, 'Sonido'))}
        ${fila(Iconos.vibrar, 'Vibración', Efectos.puedeVibrar ? 'Pequeña vibración al responder.' : 'Este navegador no permite vibrar (iPhone no lo admite).',
          UI.interruptor('vibracion', aj.vibracion, 'Vibración', !Efectos.puedeVibrar))}
      </section>

      <h2 class="seccion-titulo">Datos</h2>
      <section class="tarjeta lista-ajustes">
        ${fila(Iconos.monitor, 'Dónde se guarda', 'Todo se guarda en este navegador. El móvil y el ordenador llevan progresos separados.', '')}
        <button type="button" class="boton boton--peligro" id="reiniciar">${Iconos.papelera} Borrar todo el progreso</button>
      </section>
      <p class="pie-version">CodeStreak · Fase 3</p>`;

    const p = $('#pantalla-ajustes');
    const refrescarAvatar = () => {
      $('#avatar-actual').innerHTML = UI.avatar('l');
      p.querySelectorAll('[data-avatar]').forEach(b => {
        b.innerHTML = UI.avatar('s', { ...Ajustes.todos, avatar: { tipo: 'color', valor: +b.dataset.avatar } });
        b.setAttribute('aria-checked', Ajustes.get('avatar').tipo === 'color' && Ajustes.get('avatar').valor === +b.dataset.avatar);
      });
    };
    $('#nombre').addEventListener('input', e => { Ajustes.poner('nombre', e.target.value.trim()); refrescarAvatar(); });
    p.querySelectorAll('[data-avatar]').forEach(b => b.onclick = () => {
      Ajustes.poner('avatar', { tipo: 'color', valor: +b.dataset.avatar });
      Vistas.ajustes();
    });
    $('#foto').onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      try { Ajustes.poner('avatar', { tipo: 'foto', datos: await leerFoto(f) }); Vistas.ajustes(); }
      catch { UI.toast({ titulo: 'No se pudo leer la imagen', tipo: 'mal', icono: Iconos.x }); }
    };
    p.querySelectorAll('.segmentado input').forEach(r => r.onchange = () => {
      const v = r.name === 'metaDiaria' ? Number(r.value) : r.value;
      Ajustes.poner(r.name, v);
    });
    $('#horaAviso').onchange = e => { if (e.target.value) Ajustes.poner('horaAviso', e.target.value); };
    p.querySelectorAll('.interruptor input').forEach(c => c.onchange = () => {
      Ajustes.poner(c.name, c.checked);
      if (c.checked && c.name === 'sonido') Efectos.probar();
      if (c.checked && c.name === 'vibracion') navigator.vibrate?.(40);
    });
    $('#reiniciar').onclick = () => {
      if (confirm('¿Seguro que quieres borrar todo tu progreso (racha, XP, lecciones, exámenes y logros)? Tu perfil y tus ajustes se mantienen. No se puede deshacer.')) {
        Progreso.reiniciar();
        UI.toast({ titulo: 'Progreso borrado', tipo: 'info', icono: Iconos.papelera });
        App.ir('#/inicio');
      }
    };
    App.mostrar('ajustes');
  };
})();
