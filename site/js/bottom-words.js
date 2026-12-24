// Palabras en gris del texto de abajo del home ("More character, Más engagement, Less drama."): cada vez que una foto
// empieza a cambiar, una de las tres, al azar, se reescribe en otra. Lo llama photos.js. Sin dependencias.
// Las palabras salen del HTML: la original es la que está escrita y las que rotan con ella, en ese orden, van en data-words.
// Cada letra pasa por signos y letras mezcladas de la palabra nueva, como en la entrada del texto (intro.js) y con sus
// mismas proporciones, pero en menos tiempo. El ancho de cada lugar pasa de la letra vieja a la nueva con la curva base
// (home.css), así el resto de la frase se acomoda de a poco.

const DURATION = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--time-enter')); // ms
const SYMBOL_TIME = DURATION * 0.46; // ms que cada letra pasa como símbolo
const FIRST_CHANGES = 8;             // signos por los que pasa la primera letra
const LAST_CHANGES = 1;              // y la última
const LETTER_SHARE = 1 / 3;          // chance de mostrar una letra de la palabra nueva en vez de un signo
const SYMBOLS = ['+', '−', '_', '.'];

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const texts = [...document.querySelectorAll('.nav-bottom__text, .home__text--bottom')];

// Cada palabra está dos veces en el HTML, en la versión de desktop y en la de tablet y mobile: cambian juntas
const words = [...document.querySelectorAll('.nav-bottom__text [data-words]')].map((main, i) => ({
  list: [main.textContent, ...main.dataset.words.split('|').map((word) => word.trim()).filter(Boolean)],
  current: 0,
  running: 0, // versiones que se están reescribiendo
  spots: texts.map((text) => text.querySelectorAll('[data-word]')[i]),
}));
let last = null; // la última que cambió

const pick = (options) => options[Math.floor(Math.random() * options.length)];
const isShown = (element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
const isEntering = () => root.classList.contains('intro-pending') || texts.some((text) => text.classList.contains('is-entering'));

export function changeWord() {
  if (isEntering()) return; // el texto todavía se está escribiendo
  const free = words.filter((word) => !word.running && word.list.length > 1);
  const others = free.filter((word) => word !== last);
  const word = pick(others.length ? others : free);
  if (!word) return;
  last = word;
  const before = word.list[word.current];
  word.current = (word.current + 1) % word.list.length;
  const after = word.list[word.current];
  word.spots.forEach((spot) => {
    if (reduced.matches || !isShown(spot)) { spot.textContent = after; return; }
    word.running++;
    rewrite(spot, before, after, () => { word.running--; });
  });
}

// Cuánto ocupa cada letra dentro de la palabra, con su kerning
function widths(spot, text) {
  spot.textContent = text;
  const range = document.createRange();
  range.setStart(spot.firstChild, 0);
  let total = 0;
  return [...text].map((_, i) => {
    range.setEnd(spot.firstChild, i + 1);
    const { width } = range.getBoundingClientRect();
    const own = width - total;
    total = width;
    return own;
  });
}

function rewrite(spot, before, after, done) {
  const to = widths(spot, after);
  const from = widths(spot, before);
  const count = Math.max(before.length, after.length);

  const cells = Array.from({ length: count }, (_, i) => {
    const share = count > 1 ? i / (count - 1) : 0;
    const cell = document.createElement('span');
    cell.className = 'word-cell';
    const glyph = document.createElement('span');
    glyph.textContent = before[i] ?? '';
    cell.append(glyph);
    cell.style.width = `${from[i] ?? 0}px`;
    const delay = (DURATION - SYMBOL_TIME) * share;
    cell.style.transition = `width ${SYMBOL_TIME}ms var(--ease-base) ${delay}ms`;
    return { cell, glyph, delay, step: -1, symbolTime: SYMBOL_TIME / Math.round(FIRST_CHANGES + (LAST_CHANGES - FIRST_CHANGES) * share) };
  });

  // La palabra nueva queda para los lectores de pantalla; las letras que cambian, no
  const real = document.createElement('span');
  real.className = 'visually-hidden';
  real.textContent = after;
  const shown = document.createElement('span');
  shown.setAttribute('aria-hidden', 'true');
  shown.append(...cells.map(({ cell }) => cell));
  spot.replaceChildren(real, shown);
  shown.getBoundingClientRect(); // fija los anchos de partida: sin esto no hay transición
  cells.forEach(({ cell }, i) => { cell.style.width = `${to[i] ?? 0}px`; });

  function symbolFor(i) {
    const room = Math.max(from[i] ?? 0, to[i] ?? 0) * 1.25; // las letras mucho más anchas pisarían a la de al lado
    const differs = (char) => char !== cells[i].glyph.textContent && char !== after[i];
    const letters = [...after].filter((char, n) => to[n] <= room && differs(char));
    return pick(letters.length && Math.random() < LETTER_SHARE ? letters : SYMBOLS.filter(differs));
  }

  let start = null;
  requestAnimationFrame(function tick(now) {
    start ??= now;
    const elapsed = now - start;
    if (elapsed >= DURATION) {
      spot.textContent = after;
      done();
      return;
    }
    cells.forEach((item, i) => {
      const local = elapsed - item.delay;
      if (local < 0) return;
      // Una letra que sobra se va antes de que su lugar termine de cerrarse
      if (local >= SYMBOL_TIME || (i >= after.length && local >= SYMBOL_TIME * 0.4)) { item.glyph.textContent = after[i] ?? ''; return; }
      const step = Math.floor(local / item.symbolTime);
      if (step === item.step) return;
      item.step = step;
      item.glyph.textContent = symbolFor(i);
    });
    requestAnimationFrame(tick);
  });
}
