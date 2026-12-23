// "Coming soon" que sigue al cursor sobre las piezas del home, solo en desktop con mouse. Sin dependencias.
// Sale de annnimate.com/animations/custom-cursor, con los tiempos y la curva del sitio (css/tokens.css):
//   - va centrado arriba del cursor y lo sigue con retraso;
//   - se inclina según lo atrasado que viene, hacia el lado del movimiento;
//   - al entrar en las piezas crece desde cero; al salir se achica.
// Mientras el cursor está fuera de las piezas, "Coming soon" queda fijo en la del medio (home.css).

const root = document.documentElement;
const token = (name) => getComputedStyle(root).getPropertyValue(name);

const FOLLOW = parseFloat(token('--time-enter')); // ms que tarda en alcanzar al cursor quieto
const ENTER = parseFloat(token('--time-move'));   // ms de la entrada
const EXIT = parseFloat(token('--time-touch'));   // ms de la salida
const TILT = 0.1;        // grados por cada px de retraso horizontal
const TILT_MAX = 12;     // grados: tope para los movimientos muy bruscos
const GAP = 3;           // px entre la punta del cursor y el texto

// El seguimiento no usa la curva base: se reinicia con cada movimiento del mouse y, si arrancara suave, quedaría atrás.
const easeFollow = (p) => 1 - (1 - p) ** 5;

// La curva base del CSS, evaluada acá: busca por bisección el punto de la curva que cae en el tiempo p
const [x1, y1, x2, y2] = token('--ease-base').match(/-?[\d.]+/g).map(Number);
const bezier = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
function easeBase(p) {
  if (p <= 0 || p >= 1) return p;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i++) {
    const t = (low + high) / 2;
    if (bezier(x1, x2, t) < p) low = t; else high = t;
  }
  return bezier(y1, y2, (low + high) / 2);
}

const desktop = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const trio = document.querySelector('.home__trio');
const fixed = trio?.querySelector('.home-slot__soon');

const soon = document.createElement('span');
soon.className = 'cursor-soon';
soon.setAttribute('aria-hidden', 'true'); // el texto real es el de la pieza
soon.hidden = true;

let active = false;      // el cursor está sobre las piezas
let raf = 0;             // 0 = quieto
let last = 0;            // momento del último cuadro dibujado
let size = { w: 0, h: 0 };
let follow = null;       // { x, y, from, to, t0 }: x e y son la posición actual
let scale = { value: 0, from: 0, to: 0, t0: 0 };

const progress = (now, t0, ms) => (reduced.matches ? 1 : Math.min(1, Math.max(0, (now - t0) / ms)));

function render(now) {
  raf = 0;
  last = now;
  const f = progress(now, follow.t0, FOLLOW);
  const e = easeFollow(f);
  follow.x = follow.from.x + (follow.to.x - follow.from.x) * e;
  follow.y = follow.from.y + (follow.to.y - follow.from.y) * e;

  const s = progress(now, scale.t0, scale.to ? ENTER : EXIT);
  scale.value = scale.from + (scale.to - scale.from) * easeBase(s);

  const tilt = Math.max(-TILT_MAX, Math.min(TILT_MAX, (follow.to.x - follow.x) * TILT));
  // Medio ancho redondeado: quieto, el texto cae en píxeles enteros y queda nítido
  const x = follow.x - Math.round(size.w / 2);
  const y = follow.y - GAP - size.h;
  soon.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${Math.max(0, scale.value)})`;

  if (f < 1 || s < 1) raf = requestAnimationFrame(render);
  else if (!scale.to) soon.hidden = true;
}

function play() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(render);
}

function moveTo(x, y) {
  // La primera vez aparece directamente en el cursor
  if (!follow) follow = { x, y, from: { x, y }, to: { x, y }, t0: 0 };
  if (x === follow.to.x && y === follow.to.y) return;
  play();
  follow.from = { x: follow.x, y: follow.y };
  follow.to = { x, y };
  // Desde el último cuadro y no desde ahora: el evento llega justo antes de dibujar y se perdería casi todo el avance
  follow.t0 = last;
}

function setActive(next) {
  if (next === active) return;
  active = next;
  if (active) {
    soon.hidden = false;
    size = { w: soon.offsetWidth, h: soon.offsetHeight };
  }
  root.toggleAttribute('data-cursor-soon', active); // home.css esconde el fijo
  scale = { value: scale.value, from: scale.value, to: active ? 1 : 0, t0: performance.now() };
  play();
}

// Con los dos paneles abiertos no hay "Coming soon"
const bothPanels = () => root.matches('[data-left-panel][data-right-panel]');

function onPointer(e) {
  if (!desktop.matches || e.pointerType !== 'mouse') return;
  moveTo(e.clientX, e.clientY); // también fuera de las piezas: así al entrar ya viene siguiendo
  const over = e.type === 'pointerout' ? e.relatedTarget : e.target;
  // Cuenta el trío entero, con sus separaciones: al pasar de una pieza a otra no se corta
  setActive(trio.contains(over) && !bothPanels());
}

if (fixed) {
  soon.textContent = fixed.textContent;
  document.body.append(soon);
  desktop.addEventListener('change', () => { if (!desktop.matches) setActive(false); });
  ['pointermove', 'pointerover', 'pointerout'].forEach((type) => document.addEventListener(type, onPointer, { passive: true }));
  // Los paneles también se abren sin mover el cursor
  new MutationObserver(() => { if (bothPanels()) setActive(false); })
    .observe(root, { attributeFilter: ['data-left-panel', 'data-right-panel'] });
}
