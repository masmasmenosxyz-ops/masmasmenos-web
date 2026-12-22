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

// Legal: el botón ⋮ abre y cierra la lista. Esc o un clic afuera la cierran.
function initNavBottom(nav) {
  const toggle = nav.querySelector('[data-legal-toggle]');
  const list = nav.querySelector('.legal');
  if (!toggle || !list) return;

  const setOpen = (open, { focus = false } = {}) => {
    nav.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar legales' : 'Abrir legales');
    if (!open && focus) toggle.focus();
  };

  // Estado inicial: del HTML o de ?legal=open (lo usa la página de prueba)
  const params = new URLSearchParams(location.search);
  setOpen(nav.hasAttribute('data-open') || params.get('legal') === 'open');

  toggle.addEventListener('click', () => setOpen(!nav.hasAttribute('data-open')));

  nav.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.hasAttribute('data-open')) setOpen(false, { focus: true });
  });

  // Cuando se cierra un panel, la lista se colapsa con él
  document.addEventListener('panel:close', () => setOpen(false));

  document.addEventListener('pointerdown', (e) => {
    // Leer un panel no cierra la lista: en Figma sigue abierta al lado del panel.
    if (e.target.closest('[data-panel]')) return;
    if (nav.hasAttribute('data-open') && !nav.contains(e.target)) setOpen(false);
  });
}

startClocks();
document.querySelectorAll('[data-nav-bottom]').forEach(initNavBottom);
