// Arma la grilla de botones de la página de prueba y escala los iframes de la nav.

const ICONS = 'assets/icons.svg';
const icon = (name) => `<svg class="btn__icon" aria-hidden="true"><use href="${ICONS}#${name}"></use></svg>`;

const COLUMNS = [
  { type: 'dark', size: 'm', label: 'Dark · M' },
  { type: 'clear', size: 'm', label: 'Clear · M' },
  { type: 'dark', size: 'l', label: 'Dark · L' },
  { type: 'clear', size: 'l', label: 'Clear · L' },
];

const STATES = [
  { name: 'Default', cls: '' },
  { name: 'Hover', cls: 'is-hover' },
  { name: 'Pressed', cls: 'is-pressed' },
  { name: 'Disabled', cls: 'is-disabled', disabled: true },
  { name: 'En vivo', cls: '', live: true },
];

// Icon-Label: hasta dos iconos, uno a cada lado del texto, con los mismos valores por defecto que en Figma
function iconLabel(base, dis, label, { left = 'send', right = null } = {}) {
  return `<button class="${base}" type="button"${dis}>${left ? icon(left) : ''}<span>${label}</span>${right ? icon(right) : ''}</button>`;
}

function buttons({ type, size }, state) {
  const base = `btn btn--${type} btn--${size} ${state.cls}`.trim();
  const dis = state.disabled ? ' disabled' : '';
  return `
    <div class="tp-cell">
      <button class="${base}" type="button"${dis}>start a project</button>
      ${iconLabel(base, dis, 'email')}
      ${iconLabel(base, dis, 'portfolio', { left: null, right: 'link-out' })}
      ${iconLabel(base, dis, 'email', { right: 'link-out' })}
      <button class="${base} btn--icon" type="button"${dis} aria-label="email">${icon('send')}</button>
    </div>`;
}

const grid = document.getElementById('button-grid');
grid.innerHTML = `
  <thead><tr><th></th>${COLUMNS.map((c) => `<th>${c.label}<small>texto · icono a la izquierda · a la derecha · a los dos lados · solo icono</small></th>`).join('')}</tr></thead>
  <tbody>
    ${STATES.map((s) => `
      <tr class="${s.live ? 'is-live' : ''}">
        <th scope="row">${s.name}</th>
        ${COLUMNS.map((c) => `<td>${buttons(c, s)}</td>`).join('')}
      </tr>`).join('')}
  </tbody>`;

// Iframes: se renderizan al ancho real (1440 o 390) y se escalan para entrar en la columna
document.querySelectorAll('.tp-frame').forEach((fig) => {
  const w = Number(fig.dataset.width);
  const h = Number(fig.dataset.height);
  const iframe = fig.querySelector('iframe');
  const viewport = document.createElement('div');
  viewport.className = 'tp-frame__viewport';
  fig.insertBefore(viewport, iframe);
  viewport.appendChild(iframe);
  iframe.width = w;
  iframe.height = h;
  const fit = () => {
    const scale = Math.min(1, fig.clientWidth / w);
    iframe.style.transform = `scale(${scale})`;
    viewport.style.height = `${h * scale}px`;
    viewport.style.width = `${w * scale}px`;
  };
  new ResizeObserver(fit).observe(fig);
  fit();
});
