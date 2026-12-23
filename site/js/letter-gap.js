// Hover de los botones con texto: el botón queda quieto y las letras se abren alrededor del mouse, dejando un espacio
// entre las dos más cercanas (Figma 1596:11921). Solo con mouse y solo en los botones grandes, con el texto centrado:
// Send, Instagram, Behance, Yes y No, thanks. Los de la nav, los de solo ícono y los deshabilitados no entran.
// El ancho del espacio sale de --letter-gap y el tiempo y la curva de css/tokens.css (letter-gap.css).

const mouse = matchMedia('(hover: hover) and (pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const textNode = (btn) => {
  const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) if (walker.currentNode.data.trim()) return walker.currentNode;
  return null;
};

// Cada letra pasa a ser un span. Se mide antes de partir para que en reposo ninguna se mueva (el interletrado fino se pierde al separar).
function split(btn) {
  const node = textNode(btn);
  if (!node) return null;
  const text = node.data.trim();
  const offset = node.data.indexOf(text);
  const range = document.createRange();
  const lefts = [...text].map((_, i) => {
    range.setStart(node, offset + i);
    range.setEnd(node, offset + i + 1);
    return range.getBoundingClientRect().left;
  });
  const word = document.createElement('span');
  word.className = 'letter-gap';
  const real = document.createElement('span'); // lo que leen los lectores de pantalla
  real.className = 'visually-hidden';
  real.textContent = text;
  const letters = [...text].map((char) => {
    const el = document.createElement('span');
    el.className = 'letter-gap__letter';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = char;
    return el;
  });
  word.append(real, ...letters);
  node.replaceWith(word);
  letters.forEach((el, i) => {
    if (!i) return;
    const now = el.getBoundingClientRect().left - letters[0].getBoundingClientRect().left;
    el.style.marginLeft = `${lefts[i] - lefts[0] - now}px`;
  });
  return { btn, text, word, letters, at: null };
}

// Entre qué letras está el mouse: 0 = antes de la primera, letters.length = después de la última, null = lejos del texto
function boundary({ word, letters }, x) {
  const { left } = word.getBoundingClientRect();
  const reach = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--button-px-m'));
  const edges = [0, ...letters.map((el) => el.offsetLeft + el.offsetWidth)];
  const local = x - left;
  if (local < -reach || local > edges.at(-1) + reach) return null;
  return edges.reduce((best, edge, i) => (Math.abs(edge - local) < Math.abs(edges[best] - local) ? i : best), 0);
}

function open(state, at) {
  if (at === state.at) return;
  state.at = at;
  state.letters.forEach((el, i) => {
    if (at === null) el.removeAttribute('data-side');
    else el.dataset.side = i < at ? 'left' : 'right';
  });
}

let current = null;

function follow(x) {
  if (!current) return;
  if (!current.word.isConnected) current = split(current.btn); // el botón cambió su texto (Send)
  if (current) open(current, reduced.matches || current.btn.disabled ? null : boundary(current, x));
}

function leave() {
  const state = current;
  current = null;
  if (!state) return;
  open(state, null);
  // Al terminar de cerrarse, vuelve a ser texto común (si no volvió a entrar antes)
  Promise.allSettled(state.letters.flatMap((el) => el.getAnimations().map((a) => a.finished))).then(() => {
    if (state.at === null && state.word.isConnected && current?.word !== state.word) state.word.replaceWith(state.text);
  });
}

function enter(btn) {
  const word = btn.querySelector('.letter-gap');
  current = word ? { btn, text: word.firstChild.textContent, word, letters: [...word.children].slice(1), at: undefined } : split(btn);
}

document.addEventListener('pointermove', (e) => follow(e.clientX), { passive: true });
document.addEventListener('pointerover', (e) => {
  if (!mouse.matches || e.pointerType !== 'mouse') return;
  const btn = e.target.closest?.('.btn--l:not(.btn--icon, :disabled)') ?? null;
  if (btn === (current?.btn ?? null)) return;
  leave();
  if (btn) enter(btn);
  follow(e.clientX);
});
document.documentElement.addEventListener('pointerleave', leave);
