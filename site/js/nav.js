// Nav de másmasmenos: hora de la pill y Legal (⋮) del nav de abajo. Sin dependencias.

// Hora en la pill: <span data-clock data-tz="Europe/Madrid" data-suffix="SP">
function startClocks() {
  const clocks = document.querySelectorAll('[data-clock]');
  if (!clocks.length) return;
  const render = () => {
    clocks.forEach((el) => {
      const tz = el.dataset.tz || 'Europe/Madrid';
      const time = new Intl.DateTimeFormat('es-ES', {
        hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz,
      }).format(new Date());
      el.textContent = el.dataset.suffix ? `${time} ${el.dataset.suffix}` : time;
    });
  };
  render();
  // Re-sincroniza con el cambio de minuto
  const msToNextMinute = 60000 - (Date.now() % 60000);
  setTimeout(() => { render(); setInterval(render, 60000); }, msToNextMinute);
}

// Legal (+ de la nav de abajo).
// Desktop con mouse (desde 1024 px): la lista aparece con el hover sobre el + y se va al salir; el + queda como +.
// Con un panel de texto abierto (legal notice, privacy, cookies) la lista queda a la vista y el + pasa a cruz:
// un clic en la cruz cierra ese panel. Tablet, mobile y pantallas táctiles: el + abre y cierra la lista con un clic
// y gira a cruz mientras está abierta. Esc o un clic afuera la cierran.
function initNavBottom(nav) {
  const toggle = nav.querySelector('[data-legal-toggle]');
  const list = nav.querySelector('.legal');
  const inner = nav.querySelector('.nav-bottom__inner') || nav;
  if (!toggle || !list) return;

  const root = document.documentElement;
  const hoverMode = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
  const leftOpen = () => root.hasAttribute('data-left-panel');
  let clicked = false;   // estado del clic (tablet, mobile, táctil)
  let hovering = false;  // hover o foco dentro del + y la lista (desktop)

  const render = ({ focus = false } = {}) => {
    const desk = hoverMode.matches;
    const open = desk ? hovering || leftOpen() : clicked;
    const cross = desk ? leftOpen() : clicked;
    nav.toggleAttribute('data-open', open);
    nav.toggleAttribute('data-cross', cross);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', desk && cross ? 'Cerrar panel' : open ? 'Cerrar legales' : 'Abrir legales');
    if (!open && focus) toggle.focus();
  };
  const setOpen = (open, opts) => { clicked = open; render(opts); };

  // Estado inicial: del HTML o de ?legal=open (lo usa la página de prueba)
  const params = new URLSearchParams(location.search);
  clicked = nav.hasAttribute('data-open') || params.get('legal') === 'open';
  hovering = params.get('legal') === 'open';
  render();

  toggle.addEventListener('click', async () => {
    if (!hoverMode.matches) return setOpen(!clicked);
    if (!leftOpen()) return;
    const pill = list.querySelector('[data-panel-open][aria-expanded="true"]');
    const panel = pill && document.getElementById(pill.dataset.panelOpen);
    if (panel) (await import('./panel.js')).closePanel(panel);
  });

  // Desktop: aparece al pasar por el + (o al llegar con el teclado) y se va al salir del + y la lista
  toggle.addEventListener('pointerenter', () => { hovering = true; render(); });
  inner.addEventListener('pointerleave', () => { hovering = false; render(); });
  inner.addEventListener('focusin', () => { hovering = true; render(); });
  inner.addEventListener('focusout', (e) => { if (!inner.contains(e.relatedTarget)) { hovering = false; render(); } });

  nav.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.hasAttribute('data-open') && !hoverMode.matches) setOpen(false, { focus: true });
  });

  // Cuando se cierra un panel, la lista se colapsa con él
  document.addEventListener('panel:close', () => { clicked = false; render(); });
  new MutationObserver(() => render()).observe(root, { attributeFilter: ['data-left-panel'] });
  hoverMode.addEventListener('change', () => { hovering = false; render(); });

  document.addEventListener('pointerdown', (e) => {
    // Leer un panel no cierra la lista: en Figma sigue abierta al lado del panel.
    if (e.target.closest('[data-panel]')) return;
    if (clicked && !nav.contains(e.target)) setOpen(false);
  });
}

startClocks();
document.querySelectorAll('[data-nav-bottom]').forEach(initNavBottom);

// TEMPORAL, solo para el preview: panel para ajustar la entrada de la lista de legales (?ajustar). Se saca antes del PR.
if (new URLSearchParams(location.search).has('ajustar')) import('./legal-tuner.js');
