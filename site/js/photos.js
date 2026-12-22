// Cambio de fotos del home: cada foto se cubre con un mosaico de signos, el mosaico pasa a los colores
// de la siguiente y se deshace. Portado de "Transición fotos.html" (Rocío).
// Las fotos salen del HTML: son las que haya dentro de cada .home-slot__media, y rotan entre las piezas
// junto con su label (por ahora solo imágenes, no videos). El orden es el del HTML. Sin dependencias.

const HOLD = 4000;                      // ms que se ve cada foto antes de cambiar sola
const STEP = 60;                        // ms por cada tamaño de celda
const EXIT = 200;                       // ms en que las últimas celdas desaparecen una por una
const SIZES = [28, 20, 14, 10, 7, 5];   // px de cada celda
const FINE_MAX = 10;                    // hasta este tamaño se dibuja la pieza entera de una vez (drawFine)
const GLYPH_MIN = 7;                    // por debajo de este tamaño las celdas van sin signo
const CHARS = [...'+'.repeat(36), ...'−'.repeat(36), ...'.'.repeat(8), ...'_'.repeat(8), ...'??MMMASSSENO'];
const GLYPHS = [...new Set(CHARS)];
const CHAR_INDEX = CHARS.map((ch) => GLYPHS.indexOf(ch));

const GROW = SIZES.length * STEP;
const TOTAL = 2 * GROW + EXIT;

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const trio = document.querySelector('.home__trio');
const slots = [...(trio?.querySelectorAll('.home-slot') ?? [])].map((el, index) => ({
  index,
  media: el.querySelector('.home-slot__media'),
  label: el.querySelector('.home-slot__label'),
  photo: el.querySelector('.home-slot__media > img'),
}));

let timer = 0;
let raf = 0;
let resizeTimer = 0;
let run = null; // cambio en curso: { t0, swapped, parts: [{ slot, from, to, grid }] }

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
function sample(img, w, h) {
  const k = document.createElement('canvas');
  k.width = Math.round(w);
  k.height = Math.round(h);
  const ctx = k.getContext('2d', { willReadFrequently: true });
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * scale;
  const ih = img.naturalHeight * scale;
  ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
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

function colorsFor(grid, img) {
  if (!grid.colors.has(img)) grid.colors.set(img, sample(img, grid.w, grid.h));
  return grid.colors.get(img);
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

function draw({ slot, from, to, grid }, age, now) {
  const { ctx, dpr } = slot;
  const { w, h } = grid;
  const second = age >= GROW;
  const step = Math.min(SIZES.length - 1, Math.floor((second ? age - GROW : age) / STEP));
  const level = second ? step : SIZES.length - 1 - step; // de chicas a grandes y, con la foto nueva, de grandes a chicas
  const size = SIZES[level];
  const cells = grid.levels[slot.index][level];
  const before = colorsFor(grid, from)[level];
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
  if (run || reduced.matches) return;
  const pending = slots.flatMap(({ media }) => {
    const { clientWidth: w, clientHeight: h } = media;
    if (!w || !h) return [];
    const grid = gridFor(w, h);
    return slots.filter(({ photo }) => !grid.colors.has(photo)).map(({ photo }) => ({ grid, photo }));
  });
  if (!pending.length) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    SIZES.filter((size) => size >= GLYPH_MIN).forEach((size) => (size <= FINE_MAX ? sheetFor : atlasFor)(size, dpr));
    return;
  }
  colorsFor(pending[0].grid, pending[0].photo); // de a una foto por vez, para no trabar la página
  whenIdle(prepare);
}

// Se mueven los elementos (no el src): cada foto viaja con su alt y su label, y no se vuelve a cargar
function rotatePhotos() {
  const next = slots.map((_, i) => slots[(i + 1) % slots.length]).map(({ photo, label }) => ({ photo, text: label?.textContent }));
  slots.forEach((slot, i) => {
    slot.photo = next[i].photo;
    slot.media.prepend(slot.photo);
    if (slot.label) slot.label.textContent = next[i].text;
  });
}

function finish() {
  cancelAnimationFrame(raf);
  if (run) {
    if (!run.swapped) rotatePhotos();
    run.parts.forEach(({ slot }) => { slot.canvas.hidden = true; });
    run = null;
  }
  schedule();
}

function frame(now) {
  const age = Math.max(0, now - run.t0);
  if (age >= TOTAL) { finish(); return; }
  // A mitad de camino el mosaico tapa toda la pieza: ahí se cambia la foto de abajo
  if (!run.swapped && age >= GROW) { rotatePhotos(); run.swapped = true; }
  run.parts.forEach((part) => draw(part, age, now));
  raf = requestAnimationFrame(frame);
}

function change() {
  if (run) return;
  clearTimeout(timer);
  const parts = reduced.matches ? [] : slots.flatMap((slot, i) => {
    const { clientWidth: w, clientHeight: h } = slot.media;
    if (!w || !h) return []; // piezas ocultas: en mobile se ve una sola
    const part = { slot, from: slot.photo, to: slots[(i + 1) % slots.length].photo, grid: gridFor(w, h) };
    colorsFor(part.grid, part.from);
    colorsFor(part.grid, part.to);
    slot.dpr = Math.min(devicePixelRatio || 1, 2);
    slot.canvas.width = w * slot.dpr;
    slot.canvas.height = h * slot.dpr;
    slot.canvas.hidden = false;
    return [part];
  });
  run = { t0: performance.now(), swapped: false, parts };
  if (parts.length) frame(run.t0);
  else finish();
}

function schedule() {
  clearTimeout(timer);
  if (!document.hidden) timer = setTimeout(change, HOLD);
}

async function init() {
  // En mobile las piezas ocultas no cargarían nunca su foto con loading="lazy"
  slots.forEach(({ photo }) => { photo.loading = 'eager'; });
  await Promise.all([
    ...slots.map(({ photo }) => photo.decode()),
    document.fonts.load('600 20px "Inter Tight"').catch(() => {}),
  ]);

  slots.forEach((slot) => {
    slot.canvas = document.createElement('canvas');
    slot.canvas.className = 'home-slot__mosaic';
    slot.canvas.setAttribute('aria-hidden', 'true');
    slot.canvas.hidden = true;
    slot.media.append(slot.canvas);
    slot.ctx = slot.canvas.getContext('2d');
    // Si la pieza cambia de tamaño a mitad del cambio (se abre un panel), queda directamente la foto nueva
    new ResizeObserver(() => {
      const part = run?.parts.find((p) => p.slot === slot);
      if (part && (part.grid.w !== slot.media.clientWidth || part.grid.h !== slot.media.clientHeight)) finish();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(prepare, 200);
    }).observe(slot.media);
  });

  trio.addEventListener('click', (e) => {
    if (!e.target.closest('.home-slot')) return;
    // Con un panel abierto, ese clic es el clic afuera que lo cierra (panel.js)
    if (root.matches('[data-left-panel], [data-right-panel]')) return;
    change();
  });

  // Con la pestaña oculta no cambia
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && run) finish();
    schedule();
  });

  schedule();
}

// Si una foto no carga, el home queda quieto con las que haya
if (slots.length > 1 && slots.every(({ media, photo }) => media && photo)) init().catch(() => {});
