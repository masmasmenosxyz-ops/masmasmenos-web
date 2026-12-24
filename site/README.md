# másmasmenos · sitio nuevo

HTML, CSS y JS sin dependencias. Por ahora: la nav (M/Nav/Beta y M/Nav/Bottom), los botones (A/Button), los paneles de texto (M/Panel/Legal), el panel de contacto (M/Panel/Contact) y las piezas del home (M/Home/Slot).

```
npm run dev          # http://localhost:3000
```

- `index.html`: la página con la nav real.
- `botones.html`: página de prueba con todos los botones y estados, y la nav en desktop y mobile con Legal cerrado y abierto.

## Archivos

- `css/tokens.css`: colores, tipo y medidas. Todavía no hay tiempos ni curvas: las animaciones van en un PR aparte. Sale de `tokens.md` y de las variables de Figma; donde no coinciden manda Figma (está anotado arriba del archivo).
- `css/button.css`: `.btn` + `.btn--dark|--clear` + `.btn--m|--l` (+ `.btn--icon` para el cuadrado). Estados reales con `:hover`, `:active` y `disabled`; las clases `.is-hover`, `.is-pressed` e `.is-disabled` los fuerzan para la página de prueba.
- `css/nav.css`: nav de arriba y de abajo. Por debajo de 1024px usa el layout mobile.
- `js/nav.js`: hora de la pill y apertura de Legal. `?legal=open` lo abre al cargar.
- `css/home.css`: las piezas de imagen del home, en 4:5. La imagen o el video de cada una se cambia en `index.html`, dentro de `.home-slot__media`. Los archivos están en `assets/home/proyectos/`. También ubica la tagline y el texto de abajo por debajo de 1024px; desde 1024px los dos están en la nav (`nav.css`). El copy está repetido en `index.html`: si cambia, cambiarlo en los dos lugares.
- `css/intro.css` y `js/intro.js`: entrada animada de los dos textos del home (el título y "More character…"), una vez por carga. El script va en el `<head>`, sin `defer`, para que los textos no se vean antes de empezar.
- `css/signs.css`: entrada de las piezas del home (+ + − en negro que se abren y muestran las fotos). También la maneja `js/intro.js`.
- `css/form.css`: átomos del formulario de contacto (`.field`, `.checkbox`, `.form-message`, `.form-privacy`). Los estados están en `botones.html`.
- `js/photos.js`: cambio de fotos de las piezas del home. Cada foto dura un tiempo al azar entre 3 y 6 segundos, y en mobile siempre 4; al cargar, una cambia a los 2 segundos; con un clic cambia solo esa pieza. Las piezas (imágenes o videos) salen de `index.html`: las tres primeras están en los slots y las demás en `<template data-pieces>`. Cada una lleva su nombre para el label en `data-label`. Pasan al azar: para cambiarlas no hay que tocar el script. Los videos corren solo en pantalla. Cada uno tiene además una versión en WebP animado (`data-animated`), que lo reemplaza si el navegador no deja arrancar videos, como el iPhone en modo de bajo consumo. Con `prefers-reduced-motion` cambian sin animación y los videos quedan en su poster.
- `js/bottom-words.js`: palabras en gris del texto de abajo del home. Con cada cambio de foto, una de las tres se reescribe en otra. Las palabras salen de `data-words`, en `.nav-bottom__text` de `index.html`. Si cambia una de las originales, cambiarla también en `.home__text--bottom`.
- `js/cursor-text.js`: en desktop con mouse, los textos que siguen al cursor: "Coming soon" sobre las piezas del home (sale del `.home-slot__soon` de `index.html`) e "In a bit!" sobre el menú deshabilitado (sale del `title` del botón). Los tiempos están arriba del archivo.
- `css/panel.css` y `js/panel.js`: paneles de legal notice, privacy policy y cookies. Cualquier elemento con `data-panel-open="privacy-policy"` abre ese panel.
- `css/push.css`: cómo se mueve todo cuando se abre o se cierra un panel: el panel que entra, el contenido empujado y el logo que gira. Todo sale de unas pocas variables animadas en `<html>`.
- `css/contact.css` y `js/contact.js`: panel de contacto y formulario. `js/contact-transport.js` envía a Formspree, al mismo formulario que la beta: los envíos desde localhost y los previews son reales.
- `js/analytics.js`: Google Analytics. Carga solo con Yes en el panel de cookies y solo en masmasmenos.com; en los previews y en localhost no mide.
- Los textos legales están en `index.html`, en inglés y en español; se ve el idioma que indique el `lang` de `<html>`. Las marcas [PENDING] / [PENDIENTE] no pueden salir publicadas.
- `assets/icons.svg`: iconos exportados de Figma, con `currentColor`.

El menú está deshabilitado porque el sitio es beta.

## Publicación

`.github/workflows/publicar-sitio.yml` publica el contenido de esta carpeta en GitHub Pages, sin `botones.html`, sus archivos ni este README. Se lanza a mano, desde Actions, sobre `main`. Solo funciona si en Settings > Pages la opción Source está en "GitHub Actions"; mientras diga "Deploy from a branch", masmasmenos.com sigue mostrando la landing de la raíz. Para volver a la landing: Source en "Deploy from a branch", `main`, `/ (root)`.
