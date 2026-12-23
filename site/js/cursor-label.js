// Label de las piezas del home que sigue al cursor, solo en desktop con mouse. Sin dependencias.
// Reproduce el movimiento de annnimate.com/animations/custom-cursor; los valores están medidos
// cuadro por cuadro sobre el video de referencia que pasó Rocío:
//   - va centrada arriba del cursor y lo sigue con retraso;
//   - se inclina según lo atrasada que viene, hacia el lado del movimiento;
//   - al entrar en una pieza crece desde cero y se pasa un poco del tamaño final; al salir se achica;
//   - al pasar de una pieza a otra arranca otra vez desde cero, con el texto nuevo.
// El texto sale del .home-slot__label de cada pieza (photos.js lo cambia junto con la foto).

const FOLLOW = 530;      // ms que tarda en alcanzar al cursor quieto
const ENTER = 350;       // ms de la entrada
const EXIT = 180;        // ms de la salida
const TILT = 0.1;        // grados por cada px de retraso horizontal
const TILT_MAX = 12;     // grados: tope para los movimientos muy bruscos
const GAP = 3;           // px entre la punta del cursor y la label

const easeFollow = (p) => 1 - (1 - p) ** 5;
const easeEnter = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
const easeExit = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2);

const root = document.documentElement;
const desktop = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const labels = new Map([...document.querySelectorAll('.home-slot')].map((slot) => [slot, slot.querySelector('.home-slot__label')]));

const pill = document.createElement('span');
pill.className = 'pill cursor-label';
pill.setAttribute('aria-hidden', 'true'); // el texto real es el de la pieza
pill.hidden = true;

let slot = null;         // pieza que está debajo del cursor
let raf = 0;             // 0 = quieta
let last = 0;            // momento del último cuadro dibujado
let size = { w: 0, h: 0 };
let follow = null;       // { x, y, from, to, t0 }: x e y son la posición actual
let scale = { value: 0, from: 0, to: 0, t0: 0 };

const progress = (now, t0, ms) => (reduced.matches ? 1 : Math.min(1, Math.max(0, (now - t0) / ms)));

function setText(text) {
  if (pill.textContent === text) return;
  pill.textContent = text;
  size = { w: pill.offsetWidth, h: pill.offsetHeight };
}

function render(now) {
  raf = 0;
  last = now;
  const f = progress(now, follow.t0, FOLLOW);
  const e = easeFollow(f);
  follow.x = follow.from.x + (follow.to.x - follow.from.x) * e;
  follow.y = follow.from.y + (follow.to.y - follow.from.y) * e;

  const s = progress(now, scale.t0, scale.to ? ENTER : EXIT);
  scale.value = scale.from + (scale.to - scale.from) * (scale.to ? easeEnter(s) : easeExit(s));

  const tilt = Math.max(-TILT_MAX, Math.min(TILT_MAX, (follow.to.x - follow.x) * TILT));
  // Medio ancho redondeado: quieta, la label cae en píxeles enteros y el texto queda nítido
  const x = follow.x - Math.round(size.w / 2);
  const y = follow.y - GAP - size.h;
  pill.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${Math.max(0, scale.value)})`;

  if (f < 1 || s < 1) raf = requestAnimationFrame(render);
  else if (!scale.to) pill.hidden = true;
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

function setSlot(next) {
  if (next === slot) return;
  slot = next;
  if (slot) {
    pill.hidden = false;
    setText(labels.get(slot).textContent);
    scale = { value: 0, from: 0, to: 1, t0: performance.now() };
  } else {
    scale = { value: scale.value, from: scale.value, to: 0, t0: performance.now() };
  }
  play();
}

function onPointer(e) {
  if (!desktop.matches || e.pointerType !== 'mouse') return;
  moveTo(e.clientX, e.clientY); // también fuera de las piezas: así al entrar ya viene siguiendo
  const over = e.type === 'pointerout' ? e.relatedTarget : e.target;
  const next = over?.closest?.('.home-slot') ?? null;
  // Con los dos paneles abiertos no hay label
  setSlot(labels.get(next) && !root.matches('[data-left-panel][data-right-panel]') ? next : null);
}

if (labels.size) {
  document.body.append(pill);
  const sync = () => {
    root.toggleAttribute('data-cursor-label', desktop.matches); // home.css oculta la label fija
    if (!desktop.matches && follow) setSlot(null);
  };
  desktop.addEventListener('change', sync);
  sync();
  ['pointermove', 'pointerover', 'pointerout'].forEach((type) => document.addEventListener(type, onPointer, { passive: true }));
  // La foto puede cambiar con el cursor quieto: la label cambia con ella
  const texts = new MutationObserver(() => { if (slot) { setText(labels.get(slot).textContent); play(); } });
  labels.forEach((label) => label && texts.observe(label, { childList: true, characterData: true, subtree: true }));
  // Los paneles también se abren y se cierran sin mover el cursor
  new MutationObserver(() => {
    if (root.matches('[data-left-panel][data-right-panel]')) setSlot(null);
  }).observe(root, { attributeFilter: ['data-left-panel', 'data-right-panel'] });
}
