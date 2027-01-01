// Cambio de fotos del home: cada foto se cubre con un mosaico de signos, el mosaico pasa a los colores
// de la siguiente y se deshace. Portado de "Transición fotos.html" (Rocío).
// Las piezas salen del HTML: las que se ven al cargar están en cada .home-slot__media y las demás en <template data-pieces>.
// Son imágenes o videos, y cada una lleva su nombre para el label en data-label. Rotan al azar por los tres slots.
// Los videos solo corren mientras están en pantalla. Si el navegador no los deja arrancar (el iPhone en modo de bajo consumo),
// los reemplaza la misma pieza como imagen animada, que está en data-animated. Sin dependencias.
// Cada slot va por su cuenta: su foto dura un tiempo al azar (en mobile, siempre el mismo). Con un clic cambia solo esa.

import { changeWord } from './bottom-words.js';

const HOLD_MIN = 3000;                  // ms que dura cada foto: un valor al azar entre estos dos
const HOLD_MAX = 6000;
const GAP = 1000;                       // ms que se busca dejar entre el cambio de una pieza y el de otra
const FIRST = 2000;                     // ms hasta el primer cambio desde que termina la entrada de las piezas, en una pieza al azar
const HOLD_MOBILE = 4000;               // en mobile, con una sola pieza, siempre el mismo
const STEP = 60;                        // ms por cada tamaño de celda
const EXIT = 280;                       // ms en que las últimas celdas desaparecen una por una
const SIZES = [28, 20, 14, 10, 7, 5];   // px de cada celda
const FINE_MAX = 10;                    // hasta este tamaño se dibuja la pieza entera de una vez (drawFine)
const GLYPH_MIN = 7;                    // por debajo de este tamaño las celdas van sin signo
const CHARS = [...'+'.repeat(36), ...'−'.repeat(36), ...'.'.repeat(8), ...'_'.repeat(8), ...'??MMMASSSENO'];
const GLYPHS = [...new Set(CHARS)];
const CHAR_INDEX = CHARS.map((ch) => GLYPHS.indexOf(ch));

const GROW = SIZES.length * STEP;
const TOTAL = 2 * GROW + EXIT;
const RENAME = TOTAL / 2;               // ms en que cambia el nombre del label: a mitad de la animación

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 767.98px)');
const touch = matchMedia('(max-width: 1023.98px) and (hover: none)');
const trio = document.querySelector('.home__trio');
const slots = [...(trio?.querySelectorAll('.home-slot') ?? [])].map((el, index) => ({
  index,
  el,
  media: el.querySelector('.home-slot__media'),
  label: el.querySelector('.home-slot__label'),
  current: index, // número de pieza que muestra
  inView: false,  // si está en pantalla
  timer: 0,       // próximo cambio
  nextAt: 0,      // y en qué momento es
  run: null,      // cambio en curso: { to, t0, swapped, renamed, grid, before (colores de la que sale), raf }
}));
const pieces = [
  ...slots.map(({ media }) => media?.querySelector(':scope > :is(img, video)')),
  ...(trio?.querySelector('template[data-pieces]')?.content.children ?? []),
].map((el) => ({
  el,
  label: el?.dataset.label ?? '',
  isVideo: el?.tagName === 'VIDEO',
  still: null, // la imagen con la que se calcula el mosaico: la foto o el poster del video. Sin ella todavía no entra
  shown: 0,    // veces que se vio
}));

let resizeTimer = 0;

/* ---------- Colores y celdas ---------- */

// Ruido con semilla: el mismo punto da siempre el mismo valor
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let fx = x - xi;
  let fy = y - yi;
  fx *= fx * (3 - 2 * fx);
  fy *= fy * (3 - 2 * fy);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

// Un color por celda y por tamaño: el promedio de 5x5 puntos de la foto, encuadrada como object-fit: cover
function sample(source, w, h) {
  const k = document.createElement('canvas');
  k.width = Math.round(w);
  k.height = Math.round(h);
  const ctx = k.getContext('2d', { willReadFrequently: true });
  const sw = source.videoWidth || source.naturalWidth;
  const sh = source.videoHeight || source.naturalHeight;
  const scale = Math.max(w / sw, h / sh);
  const iw = sw * scale;
  const ih = sh * scale;
  ctx.drawImage(source, (w - iw) / 2, (h - ih) / 2, iw, ih);
  const data = ctx.getImageData(0, 0, k.width, k.height).data;

  return SIZES.map((size) => {
    const out = [];
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        let r = 0;
        let g = 0;
        let b = 0;
        for (let j = 1; j < 6; j++) {
          for (let i = 1; i < 6; i++) {
            const px = Math.min(k.width - 1, Math.round(x + (i * size) / 6));
            const py = Math.min(k.height - 1, Math.round(y + (j * size) / 6));
            const n = (py * k.width + px) * 4;
            r += data[n];
            g += data[n + 1];
            b += data[n + 2];
          }
        }
        r /= 25;
        g /= 25;
        b /= 25;
        out.push({ bg: `rgb(${r | 0},${g | 0},${b | 0})`, rgb: [r, g, b], dark: (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5 });
      }
    }
    return out;
  });
}

// Cada pieza tiene su propio sorteo, para que las tres no se deshagan igual
function buildCells(w, h, index) {
  return SIZES.map((size) => {
    const cells = [];
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        const cx = x + size / 2;
        const cy = y + size / 2;
        cells.push({
          cx,
          cy,
          leave: Math.random(),       // cuándo desaparece al final
          phase: Math.random() * 100, // para que los signos no cambien todos juntos
          // cuándo pasa al color de la foto nueva: barrido irregular desde arriba a la izquierda
          turn: 0.75 * hash(Math.floor(cx / 20) + index * 97, Math.floor(cy / 20)) + (0.25 * (cx / w + cy / h)) / 2,
        });
      }
    }
    return cells;
  });
}

// Se calcula una vez por tamaño de pieza y se reutiliza mientras no cambie
const grids = new Map();

function gridFor(w, h) {
  const key = `${w}x${h}`;
  let grid = grids.get(key);
  if (!grid) {
    if (grids.size > 3) grids.clear();
    grid = { w, h, levels: slots.map(({ index }) => buildCells(w, h, index)), colors: new Map() };
    grids.set(key, grid);
  }
  return grid;
}

function colorsFor(grid, piece) {
  if (!grid.colors.has(piece)) grid.colors.set(piece, sample(pieces[piece].still, grid.w, grid.h));
  return grid.colors.get(piece);
}

// Un video se tapa con los colores del cuadro en el que quedó, no con los del poster
function colorsNow(grid, piece) {
  const { el, isVideo } = pieces[piece];
  return isVideo && el.readyState >= 2 ? sample(el, grid.w, grid.h) : colorsFor(grid, piece);
}

// Los signos se dibujan una vez por tamaño y después se copian. El tono es el de la celda, 20% más claro
// en las oscuras (blanco al 20%) y 20% más oscuro en las claras (negro al 20%).
const atlases = new Map();

function atlasFor(size, dpr) {
  const key = `${size}@${dpr}`;
  if (atlases.has(key)) return atlases.get(key);
  const cell = Math.ceil(size * 1.2 * dpr);
  const canvas = document.createElement('canvas');
  canvas.width = cell * GLYPHS.length;
  canvas.height = cell * 2;
  const ctx = canvas.getContext('2d');
  ctx.font = `600 ${size * 0.8 * dpr}px ${getComputedStyle(root).getPropertyValue('--font-sans')}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['rgba(255,255,255,.2)', 'rgba(0,0,0,.2)'].forEach((color, row) => {
    ctx.fillStyle = color;
    GLYPHS.forEach((ch, i) => ctx.fillText(ch, (i + 0.5) * cell, (row + 0.5) * cell));
  });
  const atlas = { canvas, cell };
  atlases.set(key, atlas);
  return atlas;
}

function glyphAt(cell, now) {
  const t = Math.floor((now + cell.phase * 40) / 55);
  const n = Math.floor(Math.abs(Math.sin(t * 12.9898 + cell.phase * 78.233) * 43758.5453));
  return CHAR_INDEX[n % CHAR_INDEX.length];
}

// Hoja de signos ya sorteados para las celdas chicas, una por tono
const SHEET = 48; // celdas por lado
const sheets = new Map();

function sheetFor(size, dpr) {
  const key = `${size}@${dpr}`;
  if (sheets.has(key)) return sheets.get(key);
  const { canvas, cell } = atlasFor(size, dpr);
  const chars = Array.from({ length: SHEET * SHEET }, () => CHAR_INDEX[Math.floor(Math.random() * CHAR_INDEX.length)]);
  const pair = [0, 1].map((tone) => {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = SHEET * size * dpr;
    const ctx = sheet.getContext('2d');
    chars.forEach((ch, i) => {
      const x = ((i % SHEET) + 0.5) * size * dpr - cell / 2;
      const y = (Math.floor(i / SHEET) + 0.5) * size * dpr - cell / 2;
      ctx.drawImage(canvas, ch * cell, tone * cell, cell, cell, x, y, cell, cell);
    });
    return sheet;
  });
  sheets.set(key, pair);
  return pair;
}

/* ---------- Dibujo ---------- */

const fineColor = document.createElement('canvas'); // un píxel por celda
const fineTone = document.createElement('canvas');
const fineSigns = document.createElement('canvas');

// Celdas chicas: son miles, así que van en una imagen de un píxel por celda, ampliada, con los signos encima.
// No llevan el corrimiento de las grandes, que a este tamaño no llega a un píxel.
function drawFine({ ctx, dpr, index }, { w, h }, cells, size, gone, colorOf, now) {
  const cols = Math.ceil(w / size);
  const rows = Math.ceil(h / size);
  const color = new ImageData(cols, rows);
  const tones = [new ImageData(cols, rows), new ImageData(cols, rows)];
  cells.forEach((cell, i) => {
    if (cell.leave < gone) return;
    const { rgb, dark } = colorOf(cell, i);
    color.data.set(rgb, i * 4);
    color.data[i * 4 + 3] = 255;
    tones[dark ? 0 : 1].data[i * 4 + 3] = 255;
  });

  const blowUp = (target, canvas, data) => {
    canvas.width = cols;
    canvas.height = rows;
    canvas.getContext('2d').putImageData(data, 0, 0);
    target.imageSmoothingEnabled = false;
    target.drawImage(canvas, 0, 0, cols * size, rows * size);
  };
  blowUp(ctx, fineColor, color);
  if (size < GLYPH_MIN) return;

  // Los signos cambian cada 55 ms: la hoja se corre una cantidad de celdas al azar
  const t = Math.floor(now / 55) + index * 97;
  const side = SHEET * size;
  const dx = Math.floor(hash(t, 1) * SHEET) * size;
  const dy = Math.floor(hash(t, 2) * SHEET) * size;
  sheetFor(size, dpr).forEach((sheet, tone) => {
    fineSigns.width = w * dpr;
    fineSigns.height = h * dpr;
    const layer = fineSigns.getContext('2d');
    layer.scale(dpr, dpr);
    for (let y = -dy; y < h; y += side) {
      for (let x = -dx; x < w; x += side) layer.drawImage(sheet, x, y, side, side);
    }
    layer.globalCompositeOperation = 'destination-in';
    blowUp(layer, fineTone, tones[tone]);
    ctx.drawImage(fineSigns, 0, 0, fineSigns.width / dpr, fineSigns.height / dpr);
  });
}

function draw(slot, age, now) {
  const { ctx, dpr } = slot;
  const { before: old, to, grid } = slot.run;
  const { w, h } = grid;
  const second = age >= GROW;
  const step = Math.min(SIZES.length - 1, Math.floor((second ? age - GROW : age) / STEP));
  const level = second ? step : SIZES.length - 1 - step; // de chicas a grandes y, con la foto nueva, de grandes a chicas
  const size = SIZES[level];
  const cells = grid.levels[slot.index][level];
  const before = old[level];
  const after = colorsFor(grid, to)[level];

  const gone = Math.max(0, (age - 2 * GROW) / EXIT);
  const turned = Math.min(1, Math.max(0, (age - GROW * 0.35) / (GROW * 1.3)));
  const amp = Math.sin(Math.PI * Math.min(1, age / (2 * GROW)));
  const drift = now * 0.0005;
  const side = size * 1.2 + 0.5;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const colorOf = (cell, i) => (turned > cell.turn ? after : before)[i];
  if (size <= FINE_MAX) { drawFine(slot, grid, cells, size, gone, colorOf, now); return; }

  const signs = [];
  cells.forEach((cell, i) => {
    if (cell.leave < gone) return;
    const color = colorOf(cell, i);
    const x = cell.cx + (noise(cell.cx * 0.011 + drift, cell.cy * 0.011) - 0.5) * size * 0.2 * amp;
    const y = cell.cy + (noise(cell.cx * 0.011 + 9.3, cell.cy * 0.011 + drift) - 0.5) * size * 0.2 * amp;
    ctx.fillStyle = color.bg;
    ctx.fillRect(x - side / 2, y - side / 2, side, side);
    signs.push(x, y, glyphAt(cell, now), color.dark ? 0 : 1);
  });

  const { canvas, cell: tile } = atlasFor(size, dpr);
  const box = tile / dpr;
  for (let i = 0; i < signs.length; i += 4) {
    ctx.drawImage(canvas, signs[i + 2] * tile, signs[i + 3] * tile, tile, tile, signs[i] - box / 2, signs[i + 1] - box / 2, box, box);
  }
}

/* ---------- Cambio ---------- */

// Los cálculos se adelantan mientras no pasa nada, para que el clic responda en el momento
const whenIdle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 50));

function prepare() {
  if (reduced.matches || slots.some(({ run }) => run)) return; // finish() la vuelve a llamar
  const pending = slots.filter(isVisible).flatMap(({ media }) => {
    const grid = gridFor(media.clientWidth, media.clientHeight);
    return pieces.map((_, piece) => ({ grid, piece })).filter(({ piece }) => pieces[piece].still && !grid.colors.has(piece));
  });
  if (!pending.length) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    SIZES.filter((size) => size >= GLYPH_MIN).forEach((size) => (size <= FINE_MAX ? sheetFor : atlasFor)(size, dpr));
    return;
  }
  colorsFor(pending[0].grid, pending[0].piece); // de a una pieza por vez, para no trabar la página
  whenIdle(prepare);
}

// En mobile se ve una sola pieza, y con los dos paneles ninguna
function isVisible({ media }) {
  return media.clientWidth > 0 && media.clientHeight > 0;
}

// Cada pieza es un solo elemento, que pasa de un slot a otro. El label cambia un poco después, en rename()
function swap(slot) {
  const { to } = slot.run;
  const old = pieces[slot.current].el;
  const next = pieces[to].el;
  // En mobile la que entra puede estar en un slot oculto: ese se queda con la que sale
  const other = slots.find((s) => s !== slot && s.current === to);
  if (other) {
    const spot = document.createComment('');
    next.replaceWith(spot);
    old.replaceWith(next);
    spot.replaceWith(old);
    other.current = slot.current;
    if (other.label) other.label.textContent = pieces[other.current].label;
  } else old.replaceWith(next);
  if (pieces[slot.current].isVideo) old.load(); // vuelve al poster y la próxima vez arranca de nuevo
  slot.current = to;
  pieces[to].shown += 1;
  slot.run.swapped = true;
}

function rename(slot) {
  slot.run.renamed = true;
  if (slot.label) crossfade(slot.label, pieces[slot.current].label);
}

// El nombre viejo se va mientras entra el nuevo, y el pill acompaña el largo sin mover el borde derecho.
// Los tiempos están en home.css.
function crossfade(label, name) {
  const before = label.textContent;
  const from = label.getBoundingClientRect().width;
  const next = document.createElement('span');
  next.textContent = name;
  label.replaceChildren(next);
  if (reduced.matches || !from || before === name) return; // oculto o sin animación: cambia directo

  const to = label.getBoundingClientRect().width;
  const old = document.createElement('span');
  old.textContent = before;
  old.className = 'name-out';
  old.setAttribute('aria-hidden', 'true');
  next.className = 'name-in';
  label.append(old);
  label.style.width = `${from}px`;
  label.getBoundingClientRect(); // para que el ancho arranque desde el anterior
  label.style.width = `${to}px`;
  const end = () => {
    old.remove();
    next.className = '';
    label.style.width = '';
  };
  old.addEventListener('animationend', end);
  old.addEventListener('animationcancel', end); // si se oculta a mitad de camino
}

function finish(slot) {
  cancelAnimationFrame(slot.run.raf);
  if (!slot.run.swapped) swap(slot);
  if (!slot.run.renamed) rename(slot);
  slot.canvas.hidden = true;
  slot.run = null;
  slots.forEach(playback);
  schedule(slot);
  whenIdle(prepare);
}

function frame(slot, now) {
  const { run } = slot;
  const age = Math.max(0, now - run.t0);
  if (age >= TOTAL) { finish(slot); return; }
  // A mitad de camino el mosaico tapa toda la pieza: ahí se cambia la foto de abajo
  if (!run.swapped && age >= GROW) swap(slot);
  if (!run.renamed && age >= RENAME) rename(slot);
  draw(slot, age, now);
  run.raf = requestAnimationFrame((t) => frame(slot, t));
}

function change(slot) {
  clearTimeout(slot.timer);
  const to = isVisible(slot) ? nextFor(slot) : null;
  if (to === null) { schedule(slot); return; }
  const { media, canvas } = slot;
  slot.run = { to, t0: performance.now(), swapped: false, renamed: false };
  changeWord(); // una palabra del texto de abajo cambia con la foto
  if (reduced.matches) { finish(slot); return; } // cambia sin animación
  const { clientWidth: w, clientHeight: h } = media;
  playback(slot); // si es un video, queda quieto mientras se tapa
  slot.run.grid = gridFor(w, h);
  slot.run.before = colorsNow(slot.run.grid, slot.current);
  slot.dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * slot.dpr;
  canvas.height = h * slot.dpr;
  canvas.hidden = false;
  frame(slot, slot.run.t0);
}

/* ---------- Cuándo ---------- */

// Al azar entre las que menos se vieron, así pasan todas antes de repetir. No entra una que ya se ve en otro slot ni,
// mientras se pueda, otra del mismo proyecto. Con un solo slot a la vista, no se repite el proyecto que sale.
function nextFor(slot) {
  const others = slots.filter((other) => other !== slot && isVisible(other)).map(({ run, current }) => run?.to ?? current);
  const free = pieces.map((_, i) => i).filter((i) => pieces[i].still && i !== slot.current && !others.includes(i));
  const labels = (others.length ? others : [slot.current]).map((i) => pieces[i].label);
  const fresh = free.filter((i) => !labels.includes(pieces[i].label));
  const options = fresh.length ? fresh : free;
  const least = Math.min(...options.map((i) => pieces[i].shown));
  const pool = options.filter((i) => pieces[i].shown === least);
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}

// NotAllowedError es que el navegador no deja arrancar videos sin un toque: les va a pasar a todos. Los demás errores
// (un play() que se cortó porque la pieza salió) no cuentan.
function blocked({ name }) {
  if (name === 'NotAllowedError') pieces.filter(({ isVideo }) => isVideo).forEach(useAnimated);
}

async function useAnimated(piece) {
  const video = piece.el;
  const img = new Image(video.width, video.height);
  img.alt = '';
  img.src = video.dataset.animated;
  await img.decode().catch(() => {}); // hasta entonces sigue el poster
  if (!img.naturalWidth || piece.el !== video) return;
  video.replaceWith(img);
  piece.el = img;
  piece.isVideo = false; // el mosaico sigue saliendo del poster
}

// El video corre solo en pantalla, con la pestaña a la vista y sin el mosaico encima
function playback(slot) {
  const { el, isVideo } = pieces[slot.current];
  if (!isVideo) return;
  if (slot.inView && !slot.run && !document.hidden && !reduced.matches) el.play().catch(blocked);
  else el.pause();
}

// Al azar, pero que se note: salen más seguido los tiempos cortos y los largos que los del medio,
// y se busca uno que no coincida con el cambio de otra pieza.
function randomHold(slot) {
  const now = performance.now();
  const others = slots.filter((other) => other !== slot && isVisible(other)).map(({ nextAt }) => nextAt);
  let best = { gap: -1 };
  for (let i = 0; i < 20 && best.gap < GAP; i++) {
    const hold = HOLD_MIN + ((1 - Math.cos(Math.PI * Math.random())) / 2) * (HOLD_MAX - HOLD_MIN);
    const gap = Math.min(...others.map((at) => Math.abs(now + hold - at)));
    if (gap > best.gap) best = { hold, gap };
  }
  return best.hold;
}

function schedule(slot, hold = mobile.matches ? HOLD_MOBILE : randomHold(slot)) {
  clearTimeout(slot.timer);
  if (document.hidden) return;
  slot.nextAt = performance.now() + hold;
  slot.timer = setTimeout(change, hold, slot);
}

// Trae la foto, o el poster si es un video. El video en sí se baja recién cuando le toca.
async function load(piece) {
  if (piece.isVideo) {
    piece.el.muted = true;     // al salir de un <template> no toma el atributo
    piece.el.autoplay = false; // lo arranca playback(), cuando el mosaico ya se fue
  }
  const still = piece.isVideo ? new Image() : piece.el;
  if (piece.isVideo) still.src = piece.el.poster;
  still.loading = 'eager'; // fuera de la página, con "lazy" no cargaría nunca
  await still.decode();
  piece.still = still;
}

// Las que no se ven al cargar, de a una y sin apuro. Si una falla, no entra en la rotación.
async function loadRest() {
  for (const piece of pieces.slice(slots.length)) {
    piece.el = document.importNode(piece.el, true);
    await load(piece).catch(() => {});
  }
  whenIdle(prepare);
}

async function init() {
  slots.forEach((slot) => { if (isVisible(slot)) pieces[slot.current].shown = 1; });
  await Promise.all([
    ...slots.map(({ current }) => load(pieces[current])),
    document.fonts.load('600 20px "Inter Tight"').catch(() => {}),
  ]);

  await window.homeIntro; // js/intro.js: hasta que las piezas están completas no cambian, ni con un clic

  slots.forEach((slot) => {
    slot.canvas = document.createElement('canvas');
    slot.canvas.className = 'home-slot__mosaic';
    slot.canvas.setAttribute('aria-hidden', 'true');
    slot.canvas.hidden = true;
    slot.media.append(slot.canvas);
    slot.ctx = slot.canvas.getContext('2d');
    // Si la pieza cambia de tamaño a mitad del cambio (se abre un panel), queda directamente la foto nueva.
    // Salvo que sean las barras del navegador del celular (css/home.css): ahí la proporción no cambia y el mosaico se estira con la pieza
    new ResizeObserver(() => {
      const grid = slot.run?.grid;
      const { clientWidth: w, clientHeight: h } = slot.media;
      const sameShape = grid && touch.matches && Math.abs(w / h - grid.w / grid.h) < 0.01;
      if (grid && !sameShape && (grid.w !== w || grid.h !== h)) finish(slot);
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(prepare, 200);
    }).observe(slot.media);
    new IntersectionObserver(([entry]) => {
      slot.inView = entry.isIntersecting;
      playback(slot);
    }).observe(slot.media);
    slot.el.addEventListener('click', () => {
      // Con un panel abierto, ese clic es el clic afuera que lo cierra (panel.js)
      if (slot.run || root.matches('[data-left-panel], [data-right-panel]')) return;
      change(slot);
    });
  });

  // Con la pestaña oculta no cambia
  document.addEventListener('visibilitychange', () => {
    slots.forEach((slot) => (slot.run ? finish(slot) : schedule(slot)));
    slots.forEach(playback);
  });
  reduced.addEventListener('change', () => slots.forEach(playback));

  // Desde 768px, al cargar una pieza cambia enseguida y las otras arrancan con su propio tiempo
  const first = mobile.matches ? null : slots[Math.floor(Math.random() * slots.length)];
  if (first) schedule(first, FIRST);
  slots.filter((slot) => slot !== first).forEach((slot) => schedule(slot));
  loadRest();
}

// Si una de las tres primeras no carga, el home queda quieto
if (pieces.length > 1 && pieces.every(({ el }) => el)) init().catch(() => {});
