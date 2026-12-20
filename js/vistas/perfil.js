/* vistas/perfil.js — Perfil: avatar y nombre, racha y protector, y calendario mensual de actividad. */
(() => {
  const { esc, $, Vistas } = UI;
  let mesVisto = null;          // 'AAAA-MM'
  let diaElegido = null;        // 'AAAA-MM-DD'
  const NOMBRE_TIPO = { leccion: 'Lección', repaso: 'Repaso', tema: 'Repaso de tema', falladas: 'Repasar falladas', examen: 'Examen LPP' };

  function calendario() {
    const hoy = Progreso.claveDia();
    if (!mesVisto) mesVisto = hoy.slice(0, 7);
    const [a, m] = mesVisto.split('-').map(Number);
    const primero = new Date(a, m - 1, 1);
    const diasMes = new Date(a, m, 0).getDate();
    const hueco = (primero.getDay() + 6) % 7;     // semana de lunes a domingo
    const activos = new Set(Progreso.diasActivos);
    const protegidos = new Set(Progreso.protector.usados);
    const celdas = [];
    for (let i = 0; i < hueco; i++) celdas.push('<span class="cal__vacio"></span>');
    let sesionesMes = 0;
    for (let d = 1; d <= diasMes; d++) {
      const clave = `${mesVisto}-${String(d).padStart(2, '0')}`;
      const activo = activos.has(clave), protegido = protegidos.has(clave);
      if (activo) sesionesMes++;
      const clases = ['cal__dia', activo && 'cal__dia--activo', protegido && 'cal__dia--protegido',
        clave === hoy && 'cal__dia--hoy', clave === diaElegido && 'cal__dia--elegido', clave > hoy && 'cal__dia--futuro'].filter(Boolean).join(' ');
      // Une visualmente días seguidos de racha
      const prev = Progreso.sumarDias(clave, -1), sig = Progreso.sumarDias(clave, 1);
      const enRacha = d => activos.has(d) || protegidos.has(d);
      const union = (activo || protegido) ? `${enRacha(prev) && d > 1 && (hueco + d - 1) % 7 ? ' cal__dia--une-izq' : ''}${enRacha(sig) && d < diasMes && (hueco + d) % 7 ? ' cal__dia--une-der' : ''}` : '';
      celdas.push(`<button type="button" class="${clases}${union}" data-dia="${clave}" ${clave > hoy ? 'disabled' : ''}
        aria-label="${esc(UI.fechaLarga(clave))}${activo ? ', con sesión' : protegido ? ', salvado por un protector' : ''}"
        aria-pressed="${clave === diaElegido}">${protegido ? Iconos.escudo : ''}<span>${d}</span></button>`);
    }
    const puedeSiguiente = mesVisto < hoy.slice(0, 7);
    return `
      <section class="tarjeta cal">
        <header class="cal__cabeza">
          <button type="button" class="boton-icono boton-icono--peq" data-mes="-1" aria-label="Mes anterior">${Iconos.atras}</button>
          <h2 class="cal__titulo">${UI.MESES[m - 1]} ${a}</h2>
          <button type="button" class="boton-icono boton-icono--peq" data-mes="1" aria-label="Mes siguiente" ${puedeSiguiente ? '' : 'disabled'}>${Iconos.flecha}</button>
        </header>
        <div class="cal__semana" aria-hidden="true">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
        <div class="cal__rejilla">${celdas.join('')}</div>
        <p class="cal__leyenda">
          <span><i class="cal__muestra cal__muestra--activo"></i>Sesión hecha</span>
          <span><i class="cal__muestra cal__muestra--protegido"></i>Protector</span>
          <span class="num">${sesionesMes} ${sesionesMes === 1 ? 'día' : 'días'} este mes</span>
        </p>
        <div class="cal__detalle" aria-live="polite">${detalleDia()}</div>
      </section>`;
  }

  function detalleDia() {
    if (!diaElegido) return '<p class="cal__pista">Toca un día para ver qué hiciste.</p>';
    const d = Progreso.dias[diaElegido];
    const titulo = `<p class="cal__detalle-titulo">${esc(UI.fechaLarga(diaElegido))}</p>`;
    if (Progreso.protector.usados.includes(diaElegido)) return `${titulo}<p>${Iconos.escudo} No hubo sesión, pero un protector salvó tu racha.</p>`;
    if (!d) {
      return Progreso.diasActivos.includes(diaElegido)
        ? `${titulo}<p>Sesión hecha (de antes de la Fase 3, sin detalle guardado).</p>`
        : `${titulo}<p class="cal__pista">Sin sesión este día.</p>`;
    }
    return `${titulo}
      <div class="mini-stats">
        <div><b class="num">${d.preguntas}</b><span>preguntas</span></div>
        <div><b class="num">${d.preguntas ? Math.round(100 * d.aciertos / d.preguntas) : 0} %</b><span>aciertos</span></div>
        <div><b class="num">+${d.xp}</b><span>XP</span></div>
      </div>
      <ul class="historial">
        ${d.sesiones.map(s => {
          const c = Datos.curso(s.curso);
          return `<li><span><b>${esc(s.hora)}</b> · ${esc(NOMBRE_TIPO[s.tipo] || 'Sesión')}${s.titulo && s.titulo !== NOMBRE_TIPO[s.tipo] ? `: ${esc(s.titulo)}` : ''}${c ? ` <small>(${esc(c.nombre)})</small>` : ''}</span>
            <span class="num">${s.aciertos}/${s.total}</span></li>`;
        }).join('')}
      </ul>`;
  }

  Vistas.perfil = function () {
    const aj = Ajustes.todos;
    const prot = Progreso.protector;
    const desde = Progreso.creado;
    $('#pantalla-perfil').innerHTML = `
      <header class="cabecera">
        <h1 class="cabecera__titulo">Perfil</h1>
        <a class="boton-icono" href="#/ajustes" aria-label="Ajustes">${Iconos.engranaje}</a>
      </header>
      <section class="tarjeta perfil">
        ${UI.avatar('l')}
        <div class="perfil__datos">
          <p class="perfil__nombre">${esc(aj.nombre || 'Sin nombre')}</p>
          <p class="curso__meta">Programando desde el ${esc(UI.fechaLarga(desde))}</p>
          <a class="boton boton--secundario boton--peq" href="#/ajustes">${Iconos.lapiz} Editar perfil</a>
        </div>
      </section>

      <div class="baldosas baldosas--3">
        <div class="baldosa baldosa--racha"><span class="baldosa__icono">${Iconos.fuego}</span><b class="num">${Progreso.rachaActual()}</b><span>racha actual</span></div>
        <div class="baldosa baldosa--xp"><span class="baldosa__icono">${Iconos.trofeo}</span><b class="num">${Progreso.mejorRacha}</b><span>mejor racha</span></div>
        <div class="baldosa baldosa--violeta"><span class="baldosa__icono">${Iconos.calendario}</span><b class="num">${Progreso.diasActivos.length}</b><span>días activos</span></div>
      </div>

      <section class="tarjeta protector">
        <div class="protector__escudos">
          ${Array.from({ length: prot.maximo }, (_, i) => `<span class="escudo-grande ${i < prot.disponibles ? 'escudo-grande--on' : ''}">${Iconos.escudo}</span>`).join('')}
        </div>
        <div>
          <p class="protector__titulo">Protector de racha · <span class="num">${prot.disponibles}/${prot.maximo}</span></p>
          <p class="curso__meta">Si un día no haces sesión, se gasta uno solo y la racha sigue. Ganas uno cada ${prot.cadaDias} días seguidos
          ${prot.disponibles < prot.maximo ? `(el próximo en <b>${Progreso.diasParaProtector()} ${Progreso.diasParaProtector() === 1 ? 'día' : 'días'}</b>)` : '(tienes el máximo)'}.</p>
        </div>
      </section>

      ${calendario()}`;
    const pantalla = $('#pantalla-perfil');
    pantalla.onclick = e => {
      const dia = e.target.closest('[data-dia]')?.dataset.dia;
      const mes = e.target.closest('[data-mes]')?.dataset.mes;
      if (dia) { diaElegido = diaElegido === dia ? null : dia; refrescarCal(); }
      if (mes) {
        const [a, m] = mesVisto.split('-').map(Number);
        const f = new Date(a, m - 1 + Number(mes), 1);
        mesVisto = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}`;
        refrescarCal();
      }
    };
    App.mostrar('perfil');
  };

  function refrescarCal() {
    const viejo = $('#pantalla-perfil .cal');
    const foco = document.activeElement?.dataset;
    viejo.outerHTML = calendario();
    const sel = foco?.dia ? `[data-dia="${foco.dia}"]` : foco?.mes ? `[data-mes="${foco.mes}"]` : null;
    if (sel) $(`#pantalla-perfil ${sel}`)?.focus();
  }
})();
