// Logo de la nav: cada palabra de "MasMásMenos" puede verse como palabra o como signo (+ + −), los 8 estados de
// Logo-Desktop en Figma (621:9896).
//   Mobile: con cada cambio de foto pasa por 3 estados al azar, seguidos, y se queda en el último. Lo llama photos.js.
//   Desktop con mouse: cambia de estado mientras el cursor está encima y, al salir, vuelve a "MasMásMenos".
// De un estado a otro, un frente recorre cada palabra de izquierda a derecha: detrás va quedando lo nuevo, adelante lo viejo.
// Así el signo se dibuja mientras la palabra se borra, y al revés. Sin dependencias.

const STEPS_MOBILE = 3;
const SIGN_WIDTH = 50;
// Posición de cada parte según la anterior: medidas de los estados en Figma
const AFTER_WORD = { word: 51.742, sign: 52.5 };
const AFTER_SIGN = { word: 52, sign: 52 };
const MINUS_AFTER_SIGN = 50; // el − va pegado al + de antes

const root = document.documentElement;
const time = (token) => parseFloat(getComputedStyle(root).getPropertyValue(token));
const MOVE = time('--time-move');   // ms que dura el paso de un estado a otro
const EVERY = time('--time-enter'); // ms entre que empieza un paso y el siguiente

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileNav = matchMedia('(max-width: 1023.98px)');
const withMouse = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');

const link = document.querySelector('.nav-beta__logo');
const parts = [...(link?.querySelectorAll('.logo__part') ?? [])].map((el) => {
  const letters = [...el.querySelectorAll('.logo__word path')].map((path) => {
    const { x, width } = path.getBBox();
    return { path, center: x + width / 2, end: x + width };
  });
  const [bar, stem] = el.querySelectorAll('.logo__sign rect');
  return { el, letters, bar, stem, word: el.querySelector('.logo__word'), sign: el.querySelector('.logo__sign'), width: letters.at(-1).end };
});

// Un estado son tres valores: true si esa parte se ve como signo
const STATES = Array.from({ length: 8 }, (_, n) => [4, 2, 1].map((bit) => Boolean(n & bit)));
const same = (a, b) => a.every((sign, i) => sign === b[i]);
const rest = () => [mobileNav.matches, false, false];

let state = rest(); // el que se ve o, a mitad de un paso, al que va
let left = 0;       // pasos que faltan en mobile
let hovering = false;
let seen = [];      // estados que ya pasaron en esta tanda
let timer = 0;
let frame = 0;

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

function draw(from, to, progress) {
  const before = positions(from);
  const after = positions(to);
  parts.forEach(({ el, letters, bar, stem, word, sign, width }, i) => {
    el.style.transform = `translateX(${before[i] + (after[i] - before[i]) * progress}px)`;
    word.style.visibility = sign.style.visibility = 'visible';
    // Lo que se ve de signo va de start a end, de 0 a 1; el resto es palabra
    const [start, end] = from[i] === to[i] ? [0, Number(to[i])] : to[i] ? [0, progress] : [progress, 1];
    bar.setAttribute('x', start * SIGN_WIDTH);
    bar.setAttribute('width', (end - start) * SIGN_WIDTH);
    letters.forEach(({ path, center }) => {
      const at = center / width;
      path.style.visibility = at >= start && at < end ? 'hidden' : 'visible';
    });
    // El palo del + crece desde el centro cuando el frente ya pasó por ahí, y se va antes de que vuelva a pasar
    if (stem) {
      const grown = Math.max(0, Math.min(1, to[i] ? end * 2 - 1 : 1 - start * 2));
      const size = from[i] === to[i] ? Number(to[i]) : grown;
      stem.setAttribute('height', 21.9 * size);
      stem.setAttribute('y', 0.45 + (21.9 * (1 - size)) / 2);
    }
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
    draw(from, to, ease(share));
    frame = share < 1 ? requestAnimationFrame(tick) : 0;
    if (!frame) timer = setTimeout(next, hovering || left ? EVERY - MOVE : 0);
  };
  frame = requestAnimationFrame(tick);
}

function next() {
  timer = 0;
  if (hovering || left) {
    if (left) left--;
    const fresh = STATES.filter((option) => !same(option, state) && !seen.some((old) => same(old, option)));
    const to = fresh[Math.floor(Math.random() * fresh.length)];
    seen = [...seen, to].slice(1 - STEPS_MOBILE);
    go(to);
  } else if (withMouse.matches && !same(state, rest())) {
    go(rest());
  }
}

const isIdle = () => !timer && !frame;

export function playLogo() {
  if (!parts.length || reduced.matches || !link.getClientRects().length || getComputedStyle(link).visibility === 'hidden') return;
  left = STEPS_MOBILE;
  if (isIdle()) next();
}

function reset() {
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  frame = timer = left = 0;
  hovering = false;
  state = rest();
  draw(state, state, 1);
}

if (parts.length) {
  link.addEventListener('pointerenter', () => {
    if (!withMouse.matches || reduced.matches) return;
    hovering = true;
    if (isIdle()) next();
  });
  link.addEventListener('pointerleave', () => {
    hovering = false;
    // Si está quieto entre un paso y otro, vuelve en el momento
    if (timer && !frame) { clearTimeout(timer); next(); }
  });
  mobileNav.addEventListener('change', reset);
  reduced.addEventListener('change', reset);
}
