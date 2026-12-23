// Cambio de texto de los labels del home: el texto viejo se reescribe en el nuevo, carácter por carácter.
// Lo llama photos.js cuando la foto nueva ya está puesta y su animación terminó. Sin dependencias.
//   1. el label se achica: desaparecen los primeros caracteres del texto viejo;
//   2. los que quedan se convierten en los del nuevo, casi todos a la vez, de derecha a izquierda: cada uno pasa por signos
//      y por letras de los dos textos mezcladas, y después queda el definitivo.
// El texto va siempre alineado a la derecha: el borde derecho del label no se mueve y el izquierdo acompaña el largo.

const CUT_SHARE = 1 / 3;   // parte del texto viejo que desaparece antes de empezar a mezclarse
const CUT_STEP = 25;       // ms entre un carácter que desaparece y el siguiente
const STEP = 22;           // ms entre que empieza a cambiar un carácter y el siguiente
const JITTER = 70;         // ms: hasta cuánto se atrasa cada uno, al azar, para que no salgan en fila
const SCRAMBLE = 290;      // ms que cada carácter pasa cambiando
const CHANGE = 35;         // ms que dura cada signo o letra
const LETTER_SHARE = 2 / 3; // chance de mostrar una letra de los dos textos en vez de un signo
const WIDTH_EASE = 45;     // ms: suavizado del ancho del label cuando se achica
const SYMBOLS = ['+', '−', '_', '.'];

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const running = new WeakMap(); // label → función que corta su animación

const isShown = (label) => label.getClientRects().length > 0 && getComputedStyle(label).visibility !== 'hidden';
const pick = (options) => options[Math.floor(Math.random() * options.length)];

export function changeLabel(label, text) {
  const cancel = running.get(label);
  // Si todavía se estaba reescribiendo, sigue desde lo que se ve
  const before = cancel ? cancel() : label.textContent;
  if (before === text) { label.textContent = text; return; }
  if (reduced.matches || !isShown(label)) { label.textContent = text; return; }

  const from = [...before].reverse(); // el índice 0 es el último carácter: el que está contra el borde derecho
  const to = [...text].reverse();
  const cut = Math.round(from.length * CUT_SHARE);
  const kept = from.length - cut;
  const letters = [...before + text].filter((char) => /[\p{L}\p{N}]/u.test(char));
  const count = Math.max(kept, to.length);
  const mixStart = cut * CUT_STEP;
  const delays = Array.from({ length: Math.max(count, from.length) }, (_, i) => mixStart + i * STEP + Math.random() * JITTER);
  const total = Math.max(...delays.slice(0, count)) + SCRAMBLE;
  const symbols = []; // signo que muestra cada carácter: { step, char }

  // El texto definitivo queda para los lectores de pantalla; lo que se ve cambiando, no
  const real = document.createElement('span');
  real.className = 'visually-hidden';
  real.textContent = text;
  const shown = document.createElement('span');
  shown.setAttribute('aria-hidden', 'true');
  shown.textContent = before;
  let width = label.offsetWidth;
  const padding = width - label.clientWidth + parseFloat(getComputedStyle(label).paddingLeft) + parseFloat(getComputedStyle(label).paddingRight);
  label.replaceChildren(real, shown);
  label.style.width = `${width}px`;
  label.classList.add('is-rewriting');

  function charAt(i, elapsed) {
    const local = elapsed - delays[i];
    if (local < 0) return i < from.length - Math.min(cut, Math.floor(elapsed / CUT_STEP) + 1) ? from[i] : '';
    if (i >= count || local >= SCRAMBLE || to[i] === ' ') return to[i] ?? '';
    const step = Math.floor(local / CHANGE);
    if (symbols[i]?.step !== step) {
      const last = symbols[i]?.char;
      const differs = (char) => char !== last && char !== to[i];
      const options = Math.random() < LETTER_SHARE ? letters.filter(differs) : [];
      symbols[i] = { step, char: pick(options.length ? options : SYMBOLS.filter(differs)) };
    }
    return symbols[i].char;
  }

  let raf = 0;
  let start = null;
  let last = 0;

  const clear = () => {
    cancelAnimationFrame(raf);
    running.delete(label);
    label.classList.remove('is-rewriting');
    label.style.width = '';
    const visible = shown.textContent;
    label.textContent = text;
    return visible;
  };

  const tick = (now) => {
    start ??= now;
    const elapsed = now - start;
    let line = '';
    for (let i = Math.max(count, from.length) - 1; i >= 0; i--) line += charAt(i, elapsed);
    shown.textContent = line;
    const target = shown.offsetWidth + padding;
    // Crece en el momento, para no cortar ninguna letra, y se achica de a poco
    width = Math.max(target, target + (width - target) * Math.exp(-(now - (last || now)) / WIDTH_EASE));
    last = now;
    label.style.width = `${width}px`;
    if (elapsed >= total && Math.abs(target - width) < 0.5) { clear(); return; }
    raf = requestAnimationFrame(tick);
  };

  running.set(label, clear);
  raf = requestAnimationFrame(tick);
}
