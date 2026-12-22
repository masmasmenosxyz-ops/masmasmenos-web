// Paneles de texto del slot izquierdo: legal notice, privacy policy y cookies. Sin dependencias.
// Cualquier elemento con data-panel-open="<id del panel>" abre ese panel.

const root = document.documentElement;
const panels = [...document.querySelectorAll('[data-panel]')];
const openers = [...document.querySelectorAll('[data-panel-open]')];

let closeTimer = 0; // cierre del panel de cookies después de "Saved."

/* ---------- Abrir, reemplazar y cerrar ---------- */

// Hay un solo panel por slot: abrir uno reemplaza al que estaba. Con null se cierra.
// Al cerrarse avisa con el evento "panel:close", para que la nav de abajo colapse la lista de legales.
function showPanel(panel, { keepNav = false } = {}) {
  const wasOpen = panels.some((p) => !p.hidden);
  clearTimeout(closeTimer);
  panels.forEach((p) => { p.hidden = p !== panel; });
  openers.forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.panelOpen === panel?.id)));
  root.toggleAttribute('data-left-panel', Boolean(panel));
  if (!panel) {
    if (wasOpen && !keepNav) document.dispatchEvent(new CustomEvent('panel:close'));
    return;
  }
  panel.querySelectorAll('[data-panel-scroll]').forEach((s) => { s.scrollTop = 0; updateFades(s); });
}

document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-panel-open]');
  if (opener) {
    showPanel(document.getElementById(opener.dataset.panelOpen));
    return;
  }
  // Con la ✕ o con un clic fuera del panel
  if (e.target.closest('[data-panel-close]') || !e.target.closest('[data-panel]')) {
    // El ⋮ ya abre o cierra la lista por su cuenta
    showPanel(null, { keepNav: Boolean(e.target.closest('[data-legal-toggle]')) });
  }
});

/* ---------- Degradados: solo si queda texto por scrollear hacia ese lado ---------- */

const FADE_MAX = 80; // px del degradado, sin pasar de un cuarto del área

function updateFades(scroll) {
  const max = Math.min(FADE_MAX, scroll.clientHeight / 4);
  const above = Math.max(0, scroll.scrollTop);
  const below = Math.max(0, scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop);
  // Crece rápido con el scroll: no aparece de golpe y es suave aunque quede poco por scrollear
  const size = (left) => `${left > 1 ? Math.min(left * 3, max) : 0}px`;
  scroll.parentElement.style.setProperty('--fade-top', size(above));
  scroll.parentElement.style.setProperty('--fade-bottom', size(below));
}

const resize = new ResizeObserver((entries) => entries.forEach((en) => updateFades(en.target)));
document.querySelectorAll('[data-panel-scroll]').forEach((s) => {
  s.addEventListener('scroll', () => updateFades(s), { passive: true });
  resize.observe(s);
});

/* ---------- Cookies ---------- */

// Misma clave que la beta, para respetar lo que cada visitante ya eligió.
const CONSENT_KEY = 'masmasmenos.analytics-consent.v1';
const SAVED = { granted: '“Yes” Saved.', denied: '“No, thanks” Saved.' };
const SAVED_CLOSE_MS = 2000;  // cuánto se ve "Saved." antes de que el panel se cierre solo
const FIRST_VISIT_MS = 5000;  // cuánto tarda en abrirse solo si todavía no hay respuesta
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

  cookies.querySelectorAll('[data-consent-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.consentChoice;
      const changed = consent !== null && consent !== value;
      consent = value;
      try { localStorage.setItem(CONSENT_KEY, value); } catch { /* sin storage, vale para esta visita */ }
      renderConsent(value);
      if (!changed) { showPanel(null); return; }
      // Al cambiar la respuesta se llega a leer "Saved." antes de cerrar
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => showPanel(null), SAVED_CLOSE_MS);
    });
  });

  // Primera visita: se abre solo. Si hay otro panel abierto espera, para no reemplazar lo que se está leyendo.
  // En los iframes de botones.html no se abre.
  let seen = false;
  new MutationObserver(() => { seen ||= !cookies.hidden; }).observe(cookies, { attributeFilter: ['hidden'] });
  const askOnFirstVisit = () => {
    if (consent !== null || seen) return;
    if (panels.some((p) => !p.hidden)) { setTimeout(askOnFirstVisit, FIRST_VISIT_MS); return; }
    showPanel(cookies);
  };
  if (window === window.top) setTimeout(askOnFirstVisit, FIRST_VISIT_MS);
}
