/* efectos.js — Sonidos (sintetizados con Web Audio, sin archivos) y vibración.
 * Ambos se pueden apagar en Ajustes. En iPhone Safari no existe la vibración web,
 * así que allí solo suena.
 */
const Efectos = (() => {
  let ctx = null;
  const puedeVibrar = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* notas: [[frecuencia Hz, inicio s, duración s], …] */
  /* Los navegadores no dejan sonar ni vibrar hasta que el usuario ha tocado la página. */
  const haInteractuado = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;

  function tocar(notas, tipo = 'sine', volumen = 0.12) {
    if (!Ajustes.get('sonido') || !haInteractuado()) return;
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + 0.01;
    for (const [f, ini, dur] of notas) {
      const osc = a.createOscillator(), g = a.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(f, t0 + ini);
      g.gain.setValueAtTime(0.0001, t0 + ini);
      g.gain.exponentialRampToValueAtTime(volumen, t0 + ini + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + ini + dur);
      osc.connect(g).connect(a.destination);
      osc.start(t0 + ini);
      osc.stop(t0 + ini + dur + 0.02);
    }
  }

  function vibrar(patron) {
    if (Ajustes.get('vibracion') && puedeVibrar && haInteractuado()) navigator.vibrate(patron);
  }

  return {
    puedeVibrar,
    acierto() { tocar([[660, 0, 0.12], [990, 0.09, 0.2]], 'triangle'); vibrar(25); },
    fallo() { tocar([[220, 0, 0.16], [175, 0.12, 0.24]], 'sawtooth', 0.06); vibrar([60, 40, 60]); },
    fin() { tocar([[523, 0, 0.14], [659, 0.1, 0.14], [784, 0.2, 0.14], [1047, 0.3, 0.35]], 'triangle'); vibrar([30, 50, 30, 50, 80]); },
    logro() { tocar([[784, 0, 0.12], [1175, 0.1, 0.3]], 'sine', 0.1); vibrar(40); },
    tic() { tocar([[1200, 0, 0.04]], 'square', 0.03); },
    probar() { this.acierto(); }
  };
})();
