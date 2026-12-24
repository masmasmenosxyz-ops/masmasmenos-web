// Entrada del home. Corre una vez por carga:
//   1. Las piezas: tres signos negros que se abren hasta llenarlas y muestran las fotos. La animación está en css/signs.css.
//   2. Mientras se completa la última, las navs, "Coming soon" y el label (también en css/signs.css).
//   3. El título, apenas empiezan a entrar las navs, y cuando está por terminar, "More character…". Cada uno en su versión de desktop (en las navs)
//      y la de tablet y mobile (en .home).
// Va en el <head> y sin defer: oculta todo antes del primer pintado. Si este archivo no carga, se ve igual.
// window.homeIntro es una promesa que se cumple cuando terminan las piezas y las navs: photos.js y panel.js la esperan.
// window.introDone se cumple cuando termina todo, también los textos: la espera logo.js.
//
// En los textos, el texto real no se toca ni se parte: queda transparente en su lugar (y lo leen los lectores de pantalla)
// mientras una capa aria-hidden dibuja cada letra encima, en la posición exacta que tiene en el original.
// Así no cambian el kerning ni los cortes de línea. Al terminar, la capa se borra.
(() => {
  const TEXTS = '.nav-beta__tagline, .nav-bottom__text, .home__text';
  const BOTTOM_TEXT = '.nav-bottom__text, .home__text--bottom';
  const SYMBOLS = ['+', '−', '_', '.'];
  const LETTER_SHARE = 1 / 3;        // chance de mostrar una letra de la misma palabra en vez de un signo, si hay alguna que entre (da cerca de 1 de cada 4)
  const DURATION = 2000;             // ms que dura la entrada de cada texto, sea largo o corto
  const BOTTOM_DELAY = 1700;         // ms: el texto de abajo arranca esto después que el título, 0,3 s antes de que termine
  const FIRST_CHANGES = 8;           // signos por los que pasa la primera letra
  const LAST_CHANGES = 1;            // y la última: entre una y otra, la cantidad baja de a poco
  const SYMBOL_TIME = 460;           // ms que cada letra pasa como símbolo
  const FONT_TIMEOUT = 3000;         // ms: si las fuentes no llegan, los textos se muestran sin animación
  const TITLE_LEAD = 400;            // ms: el título arranca esto antes de que las navs terminen de entrar (0,2 s después de que empiezan)
  const PHOTO_TIMEOUT = 3000;        // ms: lo máximo que las piezas esperan a sus fotos

  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  root.classList.add('intro-pending');
  // Sin propiedades registradas la máscara no se puede animar: en esos navegadores las piezas se ven directo
  const hasSigns = 'registerProperty' in (window.CSS ?? {});
  root.classList.toggle('signs', hasSigns);
  const showAll = () => root.classList.remove('intro-pending');
  const isVisible = (element) => element.getClientRects().length > 0;

  // Una entrada por letra visible. El índice cuenta también espacios y <br>, como en la beta.
  function readLetters(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    const letters = [];
    let index = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeName === 'BR') index++;
      if (node.nodeType !== Node.TEXT_NODE) continue;
      let offset = 0;
      let word = [];
      for (const char of node.data) {
        if (!char.trim()) {
          word = [];
        } else {
          const isLetter = /[\p{L}\p{N}]/u.test(char);
          const range = document.createRange();
          range.setStart(node, offset);
          range.setEnd(node, offset + char.length);
          const span = document.createElement('span');
          span.className = 'intro-letter';
          span.style.color = getComputedStyle(node.parentElement).color;
          const letter = { char, range, span, index, step: -1, width: 0, word: isLetter ? word : [] };
          if (isLetter) word.push(letter);
          letters.push(letter);
        }
        offset += char.length;
        index++;
      }
    }
    // Las letras salen a ritmo parejo. Lo que frena es el cambio de signos: todas pasan el mismo tiempo como símbolo,
    // pero las primeras cambian muchas veces, muy rápido, y las últimas pocas.
    const last = letters.at(-1).index;
    for (const letter of letters) {
      letter.delay = (DURATION - SYMBOL_TIME) * (letter.index / last);
      const changes = Math.round(FIRST_CHANGES + (LAST_CHANGES - FIRST_CHANGES) * (letter.index / last));
      letter.symbolTime = SYMBOL_TIME / changes;
    }
    return letters;
  }

  // Un signo o, cada tanto, otra letra de la misma palabra (nunca la que va en ese lugar).
  // Tampoco repite lo que ya se ve, así cada cambio se nota, ni usa letras mucho más anchas que el lugar, que pisarían a la de al lado.
  function pickSymbol({ char, word, span, width }) {
    const differs = (option) => option !== span.textContent && option !== char;
    const shuffled = word.filter((other) => other.width <= width * 1.25).map((other) => other.char).filter(differs);
    const options = shuffled.length && Math.random() < LETTER_SHARE ? shuffled : SYMBOLS.filter(differs);
    return options[Math.floor(Math.random() * options.length)];
  }

  // Devuelve una promesa que se cumple cuando el texto terminó de entrar
  function animate(element) {
    const offset = element.matches(BOTTOM_TEXT) ? BOTTOM_DELAY : 0;
    const letters = readLetters(element);
    const layer = document.createElement('span');
    layer.className = 'intro-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.append(...letters.map((letter) => letter.span));
    element.append(layer);
    element.classList.add('is-entering');

    let start = null;
    let frame = 0;
    let done;
    const finished = new Promise((resolve) => { done = resolve; });

    const place = () => {
      const origin = layer.getBoundingClientRect();
      const boxes = letters.map((letter) => letter.range.getBoundingClientRect());
      letters.forEach((letter, i) => {
        const { span } = letter;
        const box = boxes[i];
        letter.width = box.width;
        span.style.left = `${box.left - origin.left}px`;
        span.style.top = `${box.top - origin.top}px`;
        span.style.width = `${box.width}px`;
        span.style.lineHeight = `${box.height}px`;
      });
    };

    const finish = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reducedMotion.removeEventListener('change', finish);
      layer.remove();
      element.classList.remove('is-entering');
      done();
    };

    const tick = (time) => {
      start ??= time;
      const elapsed = time - start - offset;
      if (elapsed >= DURATION) return finish();
      for (const letter of letters) {
        const local = elapsed - letter.delay;
        if (local < 0) continue;
        if (local >= SYMBOL_TIME) {
          if (letter.span.textContent !== letter.char) letter.span.textContent = letter.char;
        } else {
          const step = Math.floor(local / letter.symbolTime);
          if (step === letter.step) continue;
          letter.step = step;
          letter.span.textContent = pickSymbol(letter);
        }
      }
      frame = requestAnimationFrame(tick);
    };

    // Si el texto cambia de tamaño a mitad de camino, las letras lo siguen; si se oculta, su entrada termina.
    const observer = new ResizeObserver(() => (isVisible(element) ? place() : finish()));
    observer.observe(element);
    reducedMotion.addEventListener('change', finish);
    place();
    frame = requestAnimationFrame(tick);
    return finished;
  }

  const wait = (ms, value) => new Promise((resolve) => setTimeout(resolve, ms, value));

  // Las piezas y las navs: termina cuando ya se ve todo eso. Avisa antes, con startTexts, cuando le toca al título
  async function openPieces(startTexts) {
    try {
      const trio = document.querySelector('.home__trio');
      if (!hasSigns || !trio) return;
      // Solo las fotos que se ven: en mobile las otras no cargan
      const photos = [...trio.querySelectorAll('img')].filter(isVisible);
      await Promise.race([Promise.allSettled(photos.map((img) => img.decode())), wait(PHOTO_TIMEOUT)]);
      if (reducedMotion.matches) return;
      root.classList.add('signs-run');
      // Alcanza con las del trío: el fade de "Coming soon" va junto con el de las navs
      const animations = trio.getAnimations({ subtree: true });
      const end = Math.max(...animations.map(({ effect }) => effect.getComputedTiming().endTime));
      wait(end - TITLE_LEAD).then(startTexts);
      await Promise.allSettled(animations.map(({ finished }) => finished));
    } finally {
      startTexts();
      root.classList.remove('signs', 'signs-run');
    }
  }

  async function openTexts(cue) {
    try {
      const texts = [...document.querySelectorAll(TEXTS)];
      const first = texts.find(isVisible);
      if (!first) return;
      const ready = await Promise.race([
        document.fonts.load(getComputedStyle(first).font).then(() => document.fonts.ready).then(() => true),
        wait(FONT_TIMEOUT, false),
      ]);
      if (!ready) return;
      await cue;
      if (reducedMotion.matches) return;
      // Solo los que se ven ahora: la otra versión de cada texto, o la que tape un panel, no se anima después
      const entering = texts.filter(isVisible).map(animate);
      showAll();
      await Promise.all(entering);
    } finally {
      showAll();
    }
  }

  let textsDone;
  const texts = new Promise((resolve) => { textsDone = resolve; });
  window.homeIntro = new Promise((resolve) => {
    document.addEventListener('DOMContentLoaded', () => {
      openTexts(new Promise((startTexts) => {
        openPieces(startTexts).catch(() => {}).then(resolve);
      })).catch(() => {}).then(textsDone);
    });
  });
  window.introDone = Promise.all([window.homeIntro, texts]);
})();
