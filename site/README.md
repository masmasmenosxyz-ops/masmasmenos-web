# másmasmenos · sitio nuevo

HTML, CSS y JS sin dependencias. Por ahora: la nav (M/Nav/Beta y M/Nav/Bottom) y los botones (A/Button).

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
- `assets/icons.svg`: iconos exportados de Figma, con `currentColor`.

El menú está deshabilitado porque el sitio es beta.
