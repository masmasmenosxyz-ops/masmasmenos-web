# másmasmenos-web
Sitio de másmasmenos (masmasmenos.com). HTML, CSS y JS a mano, sin framework. Se publica automáticamente desde la rama `main`. La beta publicada hoy está en la raíz del repo: una landing "coming soon" de una pantalla que anuncia el lanzamiento para enero de 2027. No se toca. El sitio nuevo vive en `site/` (se levanta con `npm run dev` en localhost:3000).
## Quién decide qué

* Rocío Gómez (art director) decide diseño y alcance. Claude Code implementa.
* Si un pedido es ambiguo, preguntar antes de ejecutar. No inventar contexto.
* Idioma: español, con spanglish si ella lo usa. No corregirlo.

## Reglas de trabajo (Git)

* Nunca commitear ni pushear directo a `main`: todo cambio va en una rama y un PR.
* Un PR por bloque de diseño (nav, botones, paneles, footer…), no PRs gigantes.
* No mergear sin aprobación explícita de Rocío. Merge a `main` = publicar.
* No subir al repo páginas de prueba ni capturas de QA a la raíz. Si hace falta una página de prueba (ej. `botones.html`), avisar antes: puede quedar pública.
* No guardar contraseñas, tokens ni datos de clientes en el repo.
* Antes de dar algo por terminado: abrirlo y probarlo (desktop y mobile).
* Todo lo marcado PENDIENTE en este archivo no se implementa hasta que Rocío lo defina. Si falta una regla de comportamiento, preguntar; no inventar.

## Cuándo abrir un PR nuevo
- Antes de empezar un pedido, decir en una línea si va en el PR actual o en uno nuevo, y por qué.
- Proponer un PR nuevo cuando: se termina un bloque de diseño (nav, paneles, footer…);
  el pedido toca un componente distinto del que tiene el PR abierto; el PR actual ya
  mezcla más de un tema; o hay cambios que Rocío puede querer aprobar por separado.
- Proponer partir el PR si pasa de un bloque de diseño o se vuelve difícil de revisar.
- Los cambios al `CLAUDE.md` que no vienen con una implementación van en un PR chico aparte.
- Nunca abrir ni mergear un PR sin que Rocío lo apruebe. Solo proponer.

## Despliegue
- Vercel (proyecto masmasmenos-web, equipo masmasmenos) genera un preview por cada PR.
- masmasmenos.com no está conectado a Vercel y no se debe conectar sin aprobación de Rocío.

## Cómo se mantiene este archivo

* Este archivo es la única fuente de las reglas de comportamiento. Las decisiones se piensan en Design Companion, pero lo que vale para el código es lo que está acá.
* Cuando Rocío pase una regla nueva o cambiada, registrarla en este archivo en el mismo PR que la implementa (o en un PR chico aparte si todavía no se implementa).
* Al registrar una regla: ponerla en la sección que corresponda y, si estaba como PENDIENTE, moverla a "Definido". No dejar copias de la misma regla en dos lugares.
* Al terminar de editar el archivo, mostrar el diff a Rocío antes de commitear.

## Diseño
### Fuente de verdad

* Figma manda en medidas, colores y tipografía. Archivo `masmasmenos.com` (file key `AG4nWBB8iEYpJkiO8SQs7L`, página "WIP Web nueva"). Si el código y Figma difieren, vale Figma. `tokens.md` está desactualizado: no usarlo.
* Este archivo manda en comportamiento. No hay notas ni anotaciones dentro de los frames de Figma.
* Colores, espaciados y tipografías salen de las variables de Figma (`Primitives`, `Layout`) con sus mismos nombres en los tokens CSS. No hardcodear valores.
* Si falta algo en Figma o hay una duda de diseño, preguntar; no deducir.

### Frames cerrados

* Botones (`A/Button`, todas las variantes y estados): https://www.figma.com/design/AG4nWBB8iEYpJkiO8SQs7L/masmasmenos.com?node-id=574-361
   * Variantes: `CTA-Desktop`, `CTA-Mobile`, `Link-*`, `Icon-only`, `Icon-Label`, `Pill`.
   * Tamaños: `M` = 36 px de alto y `L` = 60 px. Tipos: `Dark` y `Clear`.
   * Estados: Default, Hover, Pressed y Disabled.
* Al implementar, leer el nodo con `get_design_context`. No reconstruir a ojo.
* Nav (Beta en desktop y mobile, Bottom con Legal): TODO link del frame.

### Reglas que no se rompen

* Tipografía: Inter Tight. Usar solo los estilos `Typography/*` de Figma (H1, H2, body). No crear estilos de texto nuevos ni tamaños sueltos.
* Una sola pill, la de `A/Button`. Están descartados para siempre los botones unidos (Joined) y los conectores (Union); no reintroducirlos. Tampoco las pills viejas.
* Breakpoints: 390 / 768 / 1440. Desktop usa 12 columnas, tablet 12 y mobile 10 (a propósito).
* Módulos de proyecto: solo margen lateral, sin padding vertical. El espacio entre módulos lo pone un spacer en código.
* Superficies flotantes (modales, cookies, lightbox): oscuras, con `ink`, nunca blancas. El blur sale del estilo `Surface/Blur 20`.
* Primera grid del hero: siempre centrada en la altura del viewport.
* Wordmark: "MasMásMenos", con acento en la segunda más. Hay un único logo animado en la nav.
* No agregar componentes ni variantes que no existan en Figma.

## Paneles laterales (cookies, privacy, terms, contacto)
Figma manda en medidas, colores y tipografía. Esta sección manda en comportamiento.

* Desktop: cookies `1477:8038` · contacto `1453:16773` · ambos abiertos `1491:10504`
* Mobile: contacto `1453:16732` · cookies `1483:2574` · ambos abiertos `1491:10754`

### Estructura

* Hay dos slots. El izquierdo es informativo (cookies, privacy policy, terms; más adelante project info). El derecho es contacto.
* Cada panel se abre y se cierra por separado. Pueden estar abiertos los dos a la vez.

### Layout

* El panel empuja el contenido, no lo tapa. El área de contenido es el viewport menos los paneles abiertos.
* Las imágenes no se escalan: se recortan. El contenedor se achica como una máscara y la imagen mantiene su tamaño y queda centrada.
* La nav vive dentro del área de contenido y sigue sus bordes (a confirmar con Rocío).
* Desktop con los dos paneles abiertos: se ocultan la tagline y el reloj. Umbral de ancho: PENDIENTE.

### Cierre

* Con un solo panel abierto: se cierra con su ✕ o con un clic fuera del panel.
* Con dos paneles abiertos: un clic fuera cierra el último que se abrió y, con otro clic fuera, se cierra el otro. Es una pila: el último en abrir es el primero en cerrar. Cada ✕ cierra su propio panel.

### Mobile

* Los paneles ocupan casi todo el ancho. El contenido queda como una franja angosta con el logo girado en vertical.
* Con los dos abiertos, el de adelante tapa al otro y deja asomar un borde.
* Un clic fuera del panel cierra el de adelante. Con dos abiertos, se va pasando de panel en panel hasta cerrar. PENDIENTE: confirmar si lo que se toca es el borde asomado.

### Pendientes de los paneles

* Transición: duración y easing, sin definir. No inventar valores.
* Escape, foco y roles aria, sin definir. El lightbox ya usa `role="dialog"`, cierra con Escape y devuelve el foco; decidir si estos paneles hacen lo mismo.
* Si se abre un panel del slot izquierdo con otro del mismo slot abierto (por ejemplo cookies y después privacy): sin definir.
* Medidas: ancho de cada panel y de la franja mobile, leerlas de Figma.

## Definido

* Pill de la hora (`Pill`): "SP" = Spain. Es el país de la hora que muestra.
* La pill no cambia con el idioma: es siempre la hora de España.
* Menú: queda deshabilitado en la beta hasta nuevo aviso.
* Formulario de contacto en mobile: el diseño está hecho. Leerlo de Figma (panel de contacto mobile `1453:16732`).

## Pendiente de decidir (no implementar hasta que Rocío lo defina)

* Pill de la hora: formato exacto de la hora (24 h o 12 h, con o sin segundos).
* Transiciones entre fotos: comportamiento sin explicar todavía. No inventar.
* Hover y tiempos de la nav; padding vertical de los botones. Claude Code propuso en el PR 1: hover 140 ms entrada / 260 ms salida con ease-out, pressed 60 ms, disabled sin transición, padding 4 px arriba y 6 px abajo. Son propuestas sin aprobar, no reglas.
* Links reales de Legal: los pasa Rocío. No inventar URLs.

## Pendientes conocidos del repo

* Falta la política de privacidad.
* README desactualizado.
* Capturas de QA publicadas en la raíz (sacarlas).
* El texto dice ".xyz" donde debería decir ".com".
* Pendiente de Rocío: revisar y mergear el PR 1 (nav y botones) y decidir qué se lanza en enero.
