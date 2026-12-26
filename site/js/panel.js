// Paneles laterales. Hay dos slots: el izquierdo es informativo (legal notice, privacy policy, cookies)
// y el derecho es contacto. Pueden estar abiertos los dos a la vez. Sin dependencias.
// Cualquier elemento con data-panel-open="<id del panel>" abre ese panel; el slot sale de data-panel="left|right".
import { applyConsent } from './analytics.js';

const root = document.documentElement;
const panels = [...document.querySelectorAll('[data-panel]')];
const openers = [...document.querySelectorAll('[data-panel-open]')];
const mobile = matchMedia('(max-width: 767.98px)');

let closeTimer = 0; // cierre del panel de cookies después de "Saved."
let stack = [];     // paneles abiertos, en orden: el último es el de adelante

/* ---------- Lo que entra escalonado al abrir (push.css) ---------- */

panels.forEach((panel) => {
  const mark = (selector, enter) => {
    let n = 0;
    let body = null;
    panel.querySelectorAll(selector).forEach((el) => {
      // Cada idioma cuenta desde cero: se ve uno solo. Lo que viene después de los dos sigue la cuenta.
      const own = el.closest('.panel__body');
      if (own && own !== body) { body = own; n = 0; }
      // Los tres títulos de cookies comparten lugar: también se ve uno solo
      if (el.matches('.panel__state .panel__title')) n = 0;
      el.dataset.enter = enter;
      el.style.setProperty('--n', n++);
    });
  };
  mark('.panel__title, .panel__subtitle, .contact__title, .contact__subtitle', 'side');
  mark('.panel__block, .panel__item, .contact__privacy, .contact__or', 'up');
});

/* ---------- Abrir, reemplazar y cerrar ---------- */

function render() {
  const front = stack.at(-1);
  panels.forEach((p) => {
    p.hidden = !stack.includes(p);
    p.toggleAttribute('data-back', stack.length > 1 && stack.includes(p) && p !== front);
  });
  openers.forEach((b) => b.setAttribute('aria-expanded', String(stack.some((p) => p.id === b.dataset.panelOpen))));
  ['left', 'right'].forEach((slot) => {
    root.toggleAttribute(`data-${slot}-panel`, stack.some((p) => p.dataset.panel === slot));
  });
  // Mobile: hacia qué lado queda corrido el contenido. Con los dos abiertos, el del panel de atrás (push.css).
  root.dataset.pushed = stack[0]?.dataset.panel ?? '';
}

// Sin transición, para que el panel reemplazado no quede a la vista debajo del nuevo
function endSwap(panel) {
  panel.style.transition = 'none';
  delete panel.dataset.swap;
  panel.getBoundingClientRect();
  panel.style.transition = '';
}

// Reemplazo en el mismo lado: el panel queda quieto y el nuevo aparece encima con un fundido (push.css)
function swap(from, to) {
  from.dataset.swap = 'out';
  to.dataset.swap = 'in';
  Promise.allSettled(to.getAnimations().map((a) => a.finished)).then(() => {
    // Si mientras tanto hubo otro reemplazo, lo termina ese
    if (from.dataset.swap === 'out') endSwap(from);
    if (to.dataset.swap === 'in') endSwap(to);
  });
}

// Abre un panel adelante de todo. Si su slot ya está ocupado, reemplaza al que estaba.
export function openPanel(panel) {
  const wasOpen = stack.includes(panel);
  const replaced = stack.find((p) => p !== panel && p.dataset.panel === panel.dataset.panel);
  if (panel.dataset.panel === 'left') clearTimeout(closeTimer);
  stack = [...stack.filter((p) => p.dataset.panel !== panel.dataset.panel), panel];
  panels.filter((p) => p.dataset.swap).forEach(endSwap);
  render();
  if (replaced) swap(replaced, panel);
  if (!wasOpen) panel.querySelectorAll('[data-panel-scroll]').forEach((s) => { s.scrollTop = 0; updateFades(s); });
}

// Al cerrarse un panel avisa con el evento "panel:close", para que la nav de abajo colapse la lista de legales.
export function closePanel(panel) {
  if (!stack.includes(panel)) return;
  if (panel.dataset.panel === 'left') clearTimeout(closeTimer);
  stack = stack.filter((p) => p !== panel);
  panels.filter((p) => p.dataset.swap).forEach(endSwap);
  render();
  document.dispatchEvent(new CustomEvent('panel:close'));
}

// Seleccionar texto dentro de un panel y soltar afuera no cuenta como clic afuera
let pressedInPanel = false;
document.addEventListener('pointerdown', (e) => { pressedInPanel = Boolean(e.target.closest('[data-panel]')); });

document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-panel-open]');
  if (opener) {
    openPanel(document.getElementById(opener.dataset.panelOpen));
    return;
  }
  const panel = e.target.closest('[data-panel]');
  if (panel) {
    if (e.target.closest('[data-panel-close]')) closePanel(panel);
    // Mobile, con los dos abiertos: tocar el borde que asoma pasa ese panel adelante
    else if (mobile.matches && panel.hasAttribute('data-back')) openPanel(panel);
    return;
  }
  // El ⋮ solo abre o cierra la lista de legales: no cuenta como clic afuera
  if (e.target.closest('[data-legal-toggle]')) return;
  // Un clic afuera cierra el último que se abrió
  if (stack.length && !(pressedInPanel && e.detail > 0)) closePanel(stack.at(-1));
});

/* ---------- Degradados: solo si queda texto por scrollear hacia ese lado ---------- */

const FADE_MAX = 80; // px del degradado, sin pasar de un cuarto del área

function updateFades(scroll) {
  const max = Math.min(FADE_MAX, scroll.clientHeight / 4);
  const above = Math.max(0, scroll.scrollTop);
  // Hasta dónde llega el contenido, sin contar lo que está corrido mientras entra (push.css), que sí suma en scrollHeight
  const last = scroll.lastElementChild;
  const height = last.offsetTop + last.offsetHeight + parseFloat(getComputedStyle(scroll).paddingBottom);
  const below = Math.max(0, height - scroll.clientHeight - scroll.scrollTop);
  // Crece rápido con el scroll: no aparece de golpe y es suave aunque quede poco por scrollear
  const size = (left) => `${left > 1 ? Math.min(left * 3, max) : 0}px`;
  scroll.parentElement.style.setProperty('--fade-top', size(above));
  scroll.parentElement.style.setProperty('--fade-bottom', size(below));
}

const resize = new ResizeObserver((entries) => entries.forEach((en) => updateFades(en.target)));
document.querySelectorAll('[data-panel-scroll]').forEach((s) => {
  s.addEventListener('scroll', () => updateFades(s), { passive: true });
  resize.observe(s);
  // El contenido puede cambiar de alto sin que cambie el área (mensajes del formulario)
  new MutationObserver(() => updateFades(s)).observe(s, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'data-state'] });
});

/* ---------- Cookies ---------- */

// Misma clave que la beta, para respetar lo que cada visitante ya eligió.
const CONSENT_KEY = 'masmasmenos.analytics-consent.v1';
const SAVED = { granted: '“Yes” Saved.', denied: '“No, thanks” Saved.' };
const SAVED_CLOSE_MS = 2000;  // cuánto se ve "Saved." antes de que el panel se cierre solo
const FIRST_VISIT_MS = 5000;  // cuánto tarda en abrirse solo si todavía no hay respuesta, desde que termina la entrada del home (js/intro.js)
const cookies = document.getElementById('cookie-policy');

function readConsent() {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value in SAVED ? value : null;
  } catch {
    return null;
  }
}

function renderConsent(value) {
  cookies.dataset.consent = value ?? 'new';
  cookies.querySelector('[data-consent-saved]').textContent = SAVED[value] ?? '';
  cookies.querySelectorAll('[data-consent-choice]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.consentChoice === value));
  });
}

if (cookies) {
  let consent = readConsent();
  renderConsent(consent);
  applyConsent(consent);

  cookies.querySelectorAll('[data-consent-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.consentChoice;
      const changed = consent !== null && consent !== value;
      consent = value;
      try { localStorage.setItem(CONSENT_KEY, value); } catch { /* sin storage, vale para esta visita */ }
      renderConsent(value);
      applyConsent(value);
      if (!changed) { closePanel(cookies); return; }
      // Al cambiar la respuesta se llega a leer "Saved." antes de cerrar
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => closePanel(cookies), SAVED_CLOSE_MS);
    });
  });

  // Primera visita: se abre solo. Si hay otro panel abierto espera, para no reemplazar lo que se está leyendo.
  // En los iframes de botones.html no se abre.
  let seen = false;
  new MutationObserver(() => { seen ||= !cookies.hidden; }).observe(cookies, { attributeFilter: ['hidden'] });
  const askOnFirstVisit = () => {
    if (consent !== null || seen) return;
    if (stack.length) { setTimeout(askOnFirstVisit, FIRST_VISIT_MS); return; }
    openPanel(cookies);
  };
  if (window === window.top) Promise.resolve(window.homeIntro).then(() => setTimeout(askOnFirstVisit, FIRST_VISIT_MS));
}
