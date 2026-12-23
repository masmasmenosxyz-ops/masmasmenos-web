// Lo que se mueve al enviar el formulario de contacto. Tiempos y curva en css/tokens.css.

// El anillo de Sending. Una vuelta va de 0 a 100 %. Sent aparece recién con una vuelta completa;
// si el envío tarda más, el anillo se vacía en el mismo sentido y se vuelve a llenar.
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const ms = (name) => { const v = css(name); return parseFloat(v) * (v.endsWith('ms') ? 1 : 1000); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function fillRing(rings, sending) {
  let settled = false;
  let stopped = false;
  const mark = () => { settled = true; };
  sending.then(mark, () => { mark(); stopped = true; stop(); }); // un error corta en el momento
  const stop = () => rings.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  const go = (from, to, duration) => Promise.allSettled(rings.map((el) => el.animate(
    { strokeDashoffset: [from, to] },
    { duration, easing: css('--ease-base'), fill: 'forwards' },
  ).finished));
  const lap = async () => {
    await go(100, 0, ms('--time-fill'));
    if (settled || stopped) return;
    await go(0, -100, ms('--time-move'));
    if (!stopped) await lap();
  };
  return { full: reduced.matches ? sending : lap(), stop };
}

// Lo escrito en el email se transforma en "Success!" mientras su campo baja: no se mueve ni cambia de tipografía.
// De izquierda a derecha, cada letra pasa por signos y letras de la palabra, como en la tagline y el logo.
const SIGNS = ['+', '−', '_', '.'];
const STEP = 60; // ms entre un cambio y otro
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function toSuccess(field, el) {
  if (reduced.matches) return;
  const word = el.textContent;
  const from = field.value.trim();
  el.animate({ opacity: [0.5, 1] }, { duration: ms('--time-touch'), easing: css('--ease-base') });

  el.textContent = from;
  const steps = Math.round(ms('--time-enter') / STEP);
  let step = 0;
  const timer = setInterval(() => {
    step += 1;
    const t = step / steps;
    if (t >= 1 || !el.isConnected) { clearInterval(timer); el.textContent = word; return; }
    // Las letras que sobran se van desde el final
    const size = Math.round(from.length + (word.length - from.length) * Math.min(1, t / 0.6));
    el.textContent = Array.from({ length: size }, (_, i) => {
      if (t < (i / size) * 0.35) return from[i] ?? pick(SIGNS);
      if (i < word.length && t >= 0.5 + (i / word.length) * 0.4) return word[i];
      return Math.random() < 0.3 ? pick([...'sucess']) : pick(SIGNS);
    }).join('');
  }, STEP);
}
