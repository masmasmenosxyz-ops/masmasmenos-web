// Logo de la nav: cada palabra de "MasMásMenos" puede verse como palabra o como signo (+ + −), los 8 estados de
// Logo-Desktop en Figma (621:9896).
//   Mobile: cambia todo el tiempo, por su cuenta y sin relación con las fotos. Queda fijo 3 s y pasa por entre 1 y 3 estados
//   al azar, seguidos. El primer cambio llega apenas termina la entrada del home (js/intro.js).
//   Con un panel abierto en mobile queda quieto, como estaba. Entre 768 y 1023px, con los dos paneles, pasa a "MasMásMenos".
//   Desktop con mouse: cambia de estado mientras el cursor está encima y, al salir, queda en el último.
// De un estado a otro, cada letra pasa por signos y otras letras del logo antes de quedar, de izquierda a derecha.
// Las líneas del signo entran cuando las letras ya se fueron, y salen antes de que lleguen. Sin dependencias.

const STEPS_MAX = 3;        // mobile: cada cambio pasa por entre 1 y 3 estados
const WAIT = 3000;          // ms que queda fijo en mobile entre un cambio y el siguiente
const SPIN = 0.6;           // parte del paso que cada letra pasa cambiando; el resto es el desfase entre la primera y la última
const CHANGE = 40;          // ms que dura cada signo o letra
const LETTER_SHARE = 1 / 3; // chance de mostrar otra letra del logo en vez de un signo
const LETTER_MAX = 18;      // ancho máximo de esas letras: la M pisaría a la de al lado

// Medidas de los estados en Figma: cuánto ocupa cada parte según lo que viene después
const SIGN_WIDTH = 50;
const STEM = { y: 0.45, height: 21.9 };
const AFTER_WORD = { word: 51.742, sign: 52.5 };
const AFTER_SIGN = { word: 52, sign: 52 };
const MINUS_AFTER_SIGN = 50; // el − va pegado al + de antes

// + − _ . con el grosor del logo, en una caja de 9 de ancho
const SYMBOLS = [
  'M0 12.5h9v2.4h-9zM3.3 9.2h2.4v9h-2.4z',
  'M0 12.5h9v2.4h-9z',
  'M0 19.3h9v2.4h-9z',
  'M3 18.7h3v3h-3z',
].map((d) => ({ d, center: 4.5 }));

const root = document.documentElement;
const time = (token) => parseFloat(getComputedStyle(root).getPropertyValue(token));
const MOVE = time('--time-move');          // ms que dura el paso de un estado a otro
const HOLD_DESKTOP = time('--time-enter'); // ms que cada estado queda quieto, para que se llegue a leer
const HOLD_MOBILE = time('--time-touch');  // y en mobile, donde pasan seguidos

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 767.98px)');
const mobileNav = matchMedia('(max-width: 1023.98px)');
const withMouse = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');

const link = document.querySelector('.nav-beta__logo');
const parts = [...(link?.querySelectorAll('.logo__part') ?? [])].map((el) => {
  const letters = [...el.querySelectorAll('.logo__word path')].map((path) => {
    const { x, width } = path.getBBox();
    const glyph = document.createElementNS('http://www.w3.org/2000/svg', 'path'); // lo que se ve mientras cambia
    glyph.style.visibility = 'hidden';
    el.append(glyph);
    return { path, glyph, d: path.getAttribute('d'), center: x + width / 2, width, step: -1 };
  });
  const [bar, stem] = el.querySelectorAll('.logo__sign rect');
  return { el, letters, bar, stem, word: el.querySelector('.logo__word'), sign: el.querySelector('.logo__sign') };
});
const pool = parts.flatMap(({ letters }) => letters.filter(({ width }) => width < LETTER_MAX));

// Un estado son tres valores: true si esa parte se ve como signo
const STATES = Array.from({ length: 8 }, (_, n) => [4, 2, 1].map((bit) => Boolean(n & bit)));
const same = (a, b) => a.every((sign, i) => sign === b[i]);
const pick = (options) => options[Math.floor(Math.random() * options.length)];
const bothPanels = () => root.matches('[data-left-panel][data-right-panel]');
const rest = () => [mobile.matches || (mobileNav.matches && !bothPanels()), false, false];

let state = rest(); // el que se ve o, a mitad de un paso, al que va
let left = 0;       // pasos que faltan en mobile
let hovering = false;
let seen = [];      // los últimos que pasaron, para no repetir enseguida
let timer = 0;
let frame = 0;
let wait = 0;       // próximo cambio en mobile
let ready = false;  // en mobile no se anima hasta que termina la entrada del home

/* ---------- Dibujo ---------- */

// La curva base, resuelta para x con bisección
const [x1, y1, x2, y2] = getComputedStyle(root).getPropertyValue('--ease-base').match(/-?[\d.]+/g).map(Number);
const bezier = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
function ease(x) {
  if (x <= 0 || x >= 1) return Math.min(1, Math.max(0, x));
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    if (bezier(x1, x2, mid) < x) low = mid; else high = mid;
  }
  return bezier(y1, y2, (low + high) / 2);
}

function positions([first, second, third]) {
  const kind = (sign) => (sign ? 'sign' : 'word');
  const b = (first ? AFTER_SIGN : AFTER_WORD)[kind(second)];
  const c = second && third ? MINUS_AFTER_SIGN : (second ? AFTER_SIGN : AFTER_WORD)[kind(third)];
  return [0, b, b + c];
}

const show = (element, visible) => { element.style.visibility = visible ? 'inherit' : 'hidden'; };

// El signo se ve de start a end, de 0 a 1. El palo del + crece desde el centro cuando la línea ya pasó por ahí.
function drawSign({ bar, stem }, start, end) {
  bar.setAttribute('x', start * SIGN_WIDTH);
  bar.setAttribute('width', (end - start) * SIGN_WIDTH);
  if (!stem) return;
  const size = Math.max(0, Math.min(1, end * 2 - 1, 1 - start * 2));
  stem.setAttribute('height', STEM.height * size);
  stem.setAttribute('y', STEM.y + (STEM.height * (1 - size)) / 2);
}

function draw(from, to, share, now) {
  const before = positions(from);
  const after = positions(to);
  const moved = ease(share);
  parts.forEach((part, i) => {
    part.el.style.transform = `translateX(${before[i] + (after[i] - before[i]) * moved}px)`;
    // Pisan los valores en reposo de nav.css: desde acá, lo que se ve lo decide cada letra y cada línea
    show(part.word, true);
    show(part.sign, true);
    const changing = from[i] !== to[i] && share < 1;
    const leaving = changing && from[i] ? Math.min(1, share / (1 - SPIN)) : 0; // hasta dónde se borró el signo viejo
    if (!changing) drawSign(part, 0, Number(to[i]));
    else if (to[i]) drawSign(part, 0, Math.max(0, (share - SPIN) / (1 - SPIN)));
    else drawSign(part, leaving, 1);

    part.letters.forEach((letter, n) => {
      if (!changing) {
        show(letter.glyph, false);
        show(letter.path, !to[i]);
        return;
      }
      const start = (n / part.letters.length) * (1 - SPIN);
      const done = share >= start + SPIN;
      const free = !from[i] || letter.center > SIGN_WIDTH || letter.center <= leaving * SIGN_WIDTH;
      const spinning = share >= start && !done && free;
      show(letter.glyph, spinning);
      show(letter.path, !spinning && (done ? !to[i] : !from[i]));
      const step = Math.floor(now / CHANGE);
      if (!spinning || letter.step === step) return;
      letter.step = step;
      const { d, center } = pick(Math.random() < LETTER_SHARE ? pool : SYMBOLS);
      letter.glyph.setAttribute('d', d);
      letter.glyph.setAttribute('transform', `translate(${letter.center - center} 0)`);
    });
  });
}

/* ---------- Pasos ---------- */

function go(to) {
  const from = state;
  state = to;
  let start = null;
  const tick = (now) => {
    start ??= now;
    const share = Math.min(1, (now - start) / MOVE);
    draw(from, to, share, now);
    if (share < 1) { frame = requestAnimationFrame(tick); return; }
    frame = 0;
    const hold = hovering ? HOLD_DESKTOP : left ? HOLD_MOBILE : 0;
    timer = setTimeout(next, hold);
  };
  frame = requestAnimationFrame(tick);
}

function next() {
  timer = 0;
  if (hovering || left) {
    if (left) left--;
    const to = pick(STATES.filter((option) => !same(option, state) && !seen.some((old) => same(old, option))));
    seen = [...seen, to].slice(-2);
    go(to);
  } else {
    schedule();
  }
}

const isIdle = () => !timer && !frame;

// En mobile, con un panel abierto el logo está girado (css/push.css): ese cambio se saltea
const isTurned = () => root.matches('[data-left-panel], [data-right-panel]');

function schedule(delay = WAIT) {
  clearTimeout(wait);
  if (!ready || !mobile.matches || reduced.matches || document.hidden) return;
  wait = setTimeout(() => {
    if (isTurned()) { schedule(); return; }
    left = 1 + Math.floor(Math.random() * STEPS_MAX);
    next();
  }, delay);
}

function reset() {
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  frame = timer = left = 0;
  hovering = false;
  state = rest();
  draw(state, state, 1, 0);
  schedule();
}

if (parts.length) {
  link.addEventListener('pointerenter', () => {
    if (!withMouse.matches || reduced.matches) return;
    hovering = true;
    if (isIdle()) next();
  });
  // Si está a mitad de un paso, lo termina y queda ahí
  link.addEventListener('pointerleave', () => { hovering = false; });
  [mobile, mobileNav, reduced].forEach((query) => query.addEventListener('change', reset));
  // Entre 768 y 1023px el logo en reposo depende de los paneles
  new MutationObserver(() => {
    if (mobile.matches || !mobileNav.matches || same(state, rest())) return;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = timer = 0;
    if (reduced.matches) reset(); else go(rest());
  }).observe(root, { attributeFilter: ['data-left-panel', 'data-right-panel'] });
  // Con la pestaña oculta no se anima; si estaba a mitad de un cambio, al volver lo termina
  document.addEventListener('visibilitychange', () => { if (isIdle()) schedule(); });
  Promise.resolve(window.introDone).then(() => {
    ready = true;
    if (isIdle()) schedule(0);
  });
}
