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

  /* ---------- Copia de seguridad ----------
   * Archivo JSON con todo: { app, formato, exportado, progreso, ajustes }. */
  const FORMATO_COPIA = 1;
  function crearCopia() {
    return { app: 'CodeStreak', formato: FORMATO_COPIA, exportado: new Date().toISOString(),
             progreso: Progreso.exportar(), ajustes: Ajustes.todos };
  }
  /* Lee y valida el texto de un archivo; lanza un Error con un mensaje claro si no vale. */
  function leerCopia(texto) {
    let c;
    try { c = JSON.parse(texto); } catch { throw new Error('El archivo no es un JSON válido.'); }
    if (!c || typeof c !== 'object' || c.app !== 'CodeStreak') throw new Error('El archivo no es una copia de CodeStreak.');
    if (!Number.isInteger(c.formato) || c.formato > FORMATO_COPIA) throw new Error('La copia es de una versión más nueva de la app. Actualiza CodeStreak e inténtalo otra vez.');
    const errores = Progreso.validarCopia(c.progreso);
    if (errores.length) throw new Error(errores.join(' '));
    if (c.exportado && Number.isNaN(Date.parse(c.exportado))) c.exportado = null;
    return c;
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
          <button type="button" class="avatares__op" role="radio" data-avatar="logo"
            aria-checked="${aj.avatar.tipo === 'logo'}" aria-label="Avatar con el logo de CodeStreak">
            ${UI.avatar('s', { ...aj, avatar: { tipo: 'logo' } })}</button>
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
        ${fila(Iconos.monitor, 'Dónde se guarda', 'Todo se guarda en este navegador. Para pasar tu progreso al móvil o al ordenador, expórtalo aquí e impórtalo allí.', '')}
        <div class="copia">
          <button type="button" class="boton boton--secundario" id="exportar">${Iconos.descargar} Exportar progreso</button>
          <label class="boton boton--secundario" id="importar-etq">${Iconos.subir} Importar progreso
            <input type="file" accept="application/json,.json" id="importar" class="sr"></label>
        </div>
        <div id="importar-confirmar" hidden></div>
        <button type="button" class="boton boton--peligro" id="reiniciar">${Iconos.papelera} Borrar todo el progreso</button>
      </section>
      <p class="pie-version">CodeStreak · Fase 4</p>`;

    const p = $('#pantalla-ajustes');
    const avatarDe = b => b.dataset.avatar === 'logo' ? { tipo: 'logo' } : { tipo: 'color', valor: +b.dataset.avatar };
    const refrescarAvatar = () => {
      $('#avatar-actual').innerHTML = UI.avatar('l');
      p.querySelectorAll('[data-avatar]').forEach(b => {
        const av = avatarDe(b), act = Ajustes.get('avatar');
        b.innerHTML = UI.avatar('s', { ...Ajustes.todos, avatar: av });
        b.setAttribute('aria-checked', act.tipo === av.tipo && (av.tipo === 'logo' || act.valor === av.valor));
      });
    };
    $('#nombre').addEventListener('input', e => { Ajustes.poner('nombre', e.target.value.trim()); refrescarAvatar(); });
    p.querySelectorAll('[data-avatar]').forEach(b => b.onclick = () => {
      Ajustes.poner('avatar', avatarDe(b));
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
    $('#exportar').onclick = () => {
      const copia = crearCopia();
      const blob = new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `codestreak-progreso-${Progreso.claveDia()}.json`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      UI.toast({ titulo: 'Progreso exportado', texto: `Guardado como ${a.download}`, icono: Iconos.descargar });
    };
    $('#importar').onchange = async e => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      const caja = $('#importar-confirmar');
      let copia;
      try {
        if (f.size > 5 * 1024 * 1024) throw new Error('El archivo es demasiado grande para ser una copia de CodeStreak.');
        copia = leerCopia(await f.text());
      } catch (err) {
        caja.hidden = false;
        caja.innerHTML = `<div class="aviso-copia aviso-copia--mal" role="alert"><b>No se puede importar este archivo</b><p>${esc(err.message)}</p><p>Tu progreso actual no se ha tocado.</p></div>`;
        Efectos.fallo();
        return;
      }
      const pr = copia.progreso;
      const lecciones = Object.values(pr.cursos).reduce((n, c) => n + Object.values(c.lecciones).filter(r => r.completada).length, 0);
      caja.hidden = false;
      caja.innerHTML = `
        <div class="aviso-copia" role="alertdialog" aria-labelledby="copia-titulo">
          <b id="copia-titulo">¿Sustituir tu progreso por el de este archivo?</b>
          <p>Copia del ${copia.exportado ? esc(UI.fechaLarga(Progreso.claveDia(new Date(copia.exportado)))) : 'día desconocido'}:
            ${pr.racha.actual} días de racha, ${pr.xpTotal} XP, ${lecciones} lecciones completadas.</p>
          <p>Se sobrescribirán tu progreso y tus ajustes actuales. Si quieres conservarlos, exporta antes una copia.</p>
          <div class="aviso-copia__botones">
            <button type="button" class="boton boton--primario" id="importar-si">Sí, restaurar</button>
            <button type="button" class="boton boton--texto" id="importar-no">Cancelar</button>
          </div>
        </div>`;
      $('#importar-no').focus();
      $('#importar-no').onclick = () => { caja.hidden = true; caja.innerHTML = ''; };
      $('#importar-si').onclick = () => {
        try {
          Progreso.importar(pr);
          if (copia.ajustes) Ajustes.importar(copia.ajustes);
        } catch (err) {
          caja.innerHTML = `<div class="aviso-copia aviso-copia--mal" role="alert"><b>No se pudo restaurar</b><p>${esc(err.message)}</p></div>`;
          return;
        }
        UI.toast({ titulo: 'Progreso restaurado', texto: 'Ya tienes tu racha, tu XP y tus lecciones.', icono: Iconos.check });
        App.ir('#/inicio');
      };
    };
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
