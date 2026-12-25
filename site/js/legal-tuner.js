// TEMPORAL, solo para el preview (?ajustar): panel para que Rocío ajuste la entrada de la lista de legales.
// Se saca antes de abrir el PR; los valores elegidos pasan a nav.css.
const list = document.querySelector('.legal');
const nav = list && list.closest('[data-nav-bottom]');
if (list && nav) init();

function init() {
  const KEY = 'legal-tuner';
  const curves = {
    'Paneles (0.16, 1, 0.3, 1)': [0.16, 1, 0.3, 1],
    'Signos de la entrada (0.05, 0.9, 0.1, 1)': [0.05, 0.9, 0.1, 1],
    'Base (0.42, 0, 0, 1)': [0.42, 0, 0, 1],
    'Ease-out (0, 0, 0.58, 1)': [0, 0, 0.58, 1],
    'Ease-out fuerte (0.22, 1, 0.36, 1)': [0.22, 1, 0.36, 1],
  };
  const defaults = { time: 950, stagger: 80, from: 48, edge: false, fade: false, order: 'up', curve: [0.16, 1, 0.3, 1] };
  let v = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };

  const box = document.createElement('div');
  box.setAttribute('data-tuner', '');
  box.innerHTML = `
    <style>
      [data-tuner]{position:fixed;top:16px;right:16px;z-index:9999;width:300px;padding:16px;border-radius:8px;
        background:#fff;color:#1e1e1e;font:13px/1.35 "Inter Tight",system-ui,sans-serif;box-shadow:0 4px 24px rgba(0,0,0,.15)}
      [data-tuner] h3{margin:0 0 12px;font-size:14px;font-weight:600}
      [data-tuner] label{display:block;margin:0 0 10px}
      [data-tuner] .row{display:flex;justify-content:space-between}
      [data-tuner] input[type=range]{width:100%;margin:4px 0 0}
      [data-tuner] select{width:100%;margin-top:4px;font:inherit}
      [data-tuner] .bz{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:4px}
      [data-tuner] .bz input{width:100%;font:inherit;padding:2px}
      [data-tuner] canvas{display:block;margin:6px 0 10px;border:1px solid #ddd;border-radius:4px}
      [data-tuner] .chk{display:flex;gap:6px;align-items:center}
      [data-tuner] .btns{display:flex;gap:6px;margin-top:6px}
      [data-tuner] button{flex:1;font:inherit;padding:6px;border-radius:4px;border:1px solid #1e1e1e;background:#fff;cursor:pointer}
      [data-tuner] button.main{background:#1e1e1e;color:#fff}
      [data-tuner] pre{margin:10px 0 0;padding:8px;background:#f2f2f2;border-radius:4px;white-space:pre-wrap;font-size:12px}
      [data-tuner][data-min] > :not(h3){display:none}
    </style>
    <h3 class="row"><span>Entrada de legales</span><a href="#" data-k="min" style="color:inherit">ocultar</a></h3>
    <label><span class="row"><span>Duración</span><b data-o="time"></b></span><input type="range" min="100" max="2000" step="50" data-k="time"></label>
    <label><span class="row"><span>Escalonado</span><b data-o="stagger"></b></span><input type="range" min="0" max="400" step="10" data-k="stagger"></label>
    <label><span class="row"><span>Distancia</span><b data-o="from"></b></span><input type="range" min="0" max="400" step="2" data-k="from"></label>
    <label class="chk"><input type="checkbox" data-k="edge">Desde el borde de la pantalla (ignora la distancia)</label>
    <label class="chk"><input type="checkbox" data-k="fade">Con fade de opacidad</label>
    <label>Orden<select data-k="order"><option value="up">Desde el + hacia arriba</option><option value="down">De arriba hacia abajo</option></select></label>
    <label>Curva<select data-k="preset"></select>
      <span class="bz"><input type="number" step="0.01" data-b="0"><input type="number" step="0.01" data-b="1"><input type="number" step="0.01" data-b="2"><input type="number" step="0.01" data-b="3"></span></label>
    <canvas width="268" height="90"></canvas>
    <div class="btns"><button class="main" data-k="play">Repetir</button><button data-k="reset">Valores iniciales</button></div>
    <div class="btns"><button data-k="copy">Copiar valores</button></div>
    <pre data-o="summary"></pre>`;
  document.body.append(box);

  const $ = (s) => box.querySelector(s);
  const preset = $('[data-k=preset]');
  preset.innerHTML = Object.keys(curves).map((n) => `<option>${n}</option>`).join('') + '<option value="custom">A mano</option>';

  const edgeDistance = () => list.getBoundingClientRect().left;
  const curveText = () => `cubic-bezier(${v.curve.join(', ')})`;
  const summary = () =>
    `Duración: ${v.time} ms\nEscalonado: ${v.stagger} ms\nDistancia: ${v.edge ? 'desde el borde de la pantalla' : v.from + ' px'}\n` +
    `Fade: ${v.fade ? 'sí' : 'no'}\nOrden: ${v.order === 'up' ? 'desde el + hacia arriba' : 'de arriba hacia abajo'}\nCurva: ${curveText()}`;

  function apply() {
    list.style.setProperty('--legal-in-time', v.time + 'ms');
    list.style.setProperty('--legal-in-stagger', v.stagger + 'ms');
    list.style.setProperty('--legal-in-from', -v.from + 'px');
    list.style.setProperty('--legal-in-ease', curveText());
    const [a, b, c, d] = v.curve;
    list.style.setProperty('--legal-out-ease', `cubic-bezier(${+(1 - c).toFixed(3)}, ${+(1 - d).toFixed(3)}, ${+(1 - a).toFixed(3)}, ${+(1 - b).toFixed(3)})`);
    list.style.setProperty('--legal-in-fade', v.fade ? v.time + 'ms' : '0ms');
    list.style.setProperty('--legal-edge', edgeDistance() + 'px');
    list.toggleAttribute('data-from', v.edge);
    if (v.edge) list.dataset.from = 'edge';
    list.dataset.order = v.order;
    localStorage.setItem(KEY, JSON.stringify(v));
    // controles
    $('[data-k=time]').value = v.time; $('[data-o=time]').textContent = v.time + ' ms';
    $('[data-k=stagger]').value = v.stagger; $('[data-o=stagger]').textContent = v.stagger + ' ms';
    $('[data-k=from]').value = v.from; $('[data-o=from]').textContent = v.edge ? '—' : v.from + ' px';
    $('[data-k=edge]').checked = v.edge; $('[data-k=fade]').checked = v.fade;
    $('[data-k=order]').value = v.order;
    const name = Object.keys(curves).find((n) => curves[n].join() === v.curve.join());
    preset.value = name || 'custom';
    box.querySelectorAll('[data-b]').forEach((i) => { if (document.activeElement !== i) i.value = v.curve[i.dataset.b]; });
    $('[data-o=summary]').textContent = summary();
    draw();
  }

  function draw() {
    const c = $('canvas'), x = c.getContext('2d'), w = c.width, h = c.height, p = 8;
    const [x1, y1, x2, y2] = v.curve;
    x.clearRect(0, 0, w, h);
    x.strokeStyle = '#ddd'; x.beginPath(); x.moveTo(p, h - p); x.lineTo(w - p, p); x.stroke();
    x.strokeStyle = '#1e1e1e'; x.lineWidth = 2; x.beginPath(); x.moveTo(p, h - p);
    x.bezierCurveTo(p + x1 * (w - 2 * p), h - p - y1 * (h - 2 * p), p + x2 * (w - 2 * p), h - p - y2 * (h - 2 * p), w - p, p);
    x.stroke(); x.lineWidth = 1;
  }

  let timer;
  function play() {
    clearTimeout(timer);
    list.style.setProperty('--legal-edge', edgeDistance() + 'px');
    nav.removeAttribute('data-open');
    void list.offsetWidth;
    setTimeout(() => {
      nav.setAttribute('data-open', '');
      const total = v.time + 2 * v.stagger + 1500;
      timer = setTimeout(() => {
        if (!nav.matches(':hover') && !document.documentElement.hasAttribute('data-left-panel')) nav.removeAttribute('data-open');
      }, total);
    }, 250);
  }

  box.addEventListener('input', (e) => {
    const k = e.target.dataset.k, b = e.target.dataset.b;
    if (k === 'time' || k === 'stagger' || k === 'from') v[k] = +e.target.value;
    else if (k === 'edge' || k === 'fade') v[k] = e.target.checked;
    else if (k === 'order') v.order = e.target.value;
    else if (k === 'preset' && curves[e.target.value]) v.curve = [...curves[e.target.value]];
    else if (b != null && e.target.value !== '') v.curve[b] = +e.target.value;
    apply();
  });
  box.addEventListener('change', (e) => { if (['time', 'stagger', 'from', 'edge', 'fade', 'order', 'preset'].includes(e.target.dataset.k) || e.target.dataset.b != null) play(); });
  box.addEventListener('click', async (e) => {
    const k = e.target.dataset.k;
    if (k === 'play') play();
    if (k === 'reset') { v = { ...defaults, curve: [...defaults.curve] }; apply(); play(); }
    if (k === 'copy') { try { await navigator.clipboard.writeText(summary()); e.target.textContent = 'Copiado'; } catch { e.target.textContent = 'Copialo del recuadro'; } setTimeout(() => (e.target.textContent = 'Copiar valores'), 1500); }
    if (k === 'min') { e.preventDefault(); box.toggleAttribute('data-min'); e.target.textContent = box.hasAttribute('data-min') ? 'mostrar' : 'ocultar'; }
  });
  addEventListener('resize', apply);
  apply();
}
