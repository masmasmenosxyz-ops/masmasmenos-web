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
- masmasmenos.com se publica con GitHub Pages. Hasta el lanzamiento, Pages publica la raíz de `main` (la landing) con cada merge.
- El sitio nuevo se publica con `.github/workflows/publicar-sitio.yml`: solo `site/`, sin `botones.html`, y solo a mano, con el OK de Rocío. Necesita Settings > Pages > Source en "GitHub Actions". Desde ese cambio, un merge a `main` no publica nada por sí solo.
- Volver a la landing: Source en "Deploy from a branch", `main`, `/ (root)`. Por eso la landing no se borra de la raíz.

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
* Panel de contacto (`M/Panel/Contact`, 8 estados en mobile y desktop): https://www.figma.com/design/AG4nWBB8iEYpJkiO8SQs7L/masmasmenos.com?node-id=1548-2783
* Paneles de texto (`M/Panel/Legal`, privacy, legal y 3 estados de cookies, mobile y desktop): https://www.figma.com/design/AG4nWBB8iEYpJkiO8SQs7L/masmasmenos.com?node-id=1553-3260
* Nav de abajo (`M/Nav/Bottom`): propiedades "Show tagline" y "Show portfolio" para ocultar el texto y el botón portfolio: https://www.figma.com/design/AG4nWBB8iEYpJkiO8SQs7L/masmasmenos.com?node-id=1190-2502
* Nav de arriba (Beta en desktop y mobile): TODO link del frame.

### Reglas que no se rompen

* Tipografía: Inter Tight. Usar solo los estilos `Typography/*` de Figma (H1, H2, body). No crear estilos de texto nuevos ni tamaños sueltos.
* H2: 20 px con 21 de interlineado; en mobile (menos de 768 px), 18 px con 20. Se cambia en el estilo (`--size-h2` y `--line-h2`), no texto por texto.
* Una sola pill, la de `A/Button`. Están descartados para siempre los botones unidos (Joined) y los conectores (Union); no reintroducirlos. Tampoco las pills viejas.
* Breakpoints: 390 / 768 / 1440. Desktop usa 12 columnas, tablet 12 y mobile 10 (a propósito).
* Módulos de proyecto: solo margen lateral, sin padding vertical. El espacio entre módulos lo pone un spacer en código.
* Superficies flotantes: el panel de contacto y el lightbox, oscuros, con `ink`, nunca blancos. Los paneles de texto (legal notice, privacy policy, cookies) son claros. El blur sale del estilo `Surface/Blur 20`.
* Primera grid del hero: siempre centrada en la altura del viewport, sea cual sea la proporción de las piezas, en todos los tamaños y con los paneles cerrados o abiertos.
* Wordmark: "MasMásMenos", con acento en la segunda más. Hay un único logo animado en la nav.
* No agregar componentes ni variantes que no existan en Figma.

## Paneles laterales (cookies, privacy policy, legal notice, contacto)
Figma manda en medidas, colores y tipografía. Esta sección manda en comportamiento.

* Componentes: `M/Panel/Contact` (`1548:2783`), `M/Panel/Legal` (`1553:3260`), `M/Nav/Bottom` (`1190:2502`).
* Desktop: cookies `1477:8038` · contacto `1453:16773` · legal notice `1483:2446` · privacy policy `1483:2501` · privacy + contacto abiertos `1491:10504`
* Mobile: contacto `1453:16732` · cookies sin responder `1483:2574`, con Yes `1491:10114`, con No `1491:10157` · legal notice `1483:2605` · privacy policy `1483:2636` · privacy + contacto abiertos `1491:10754`

### Estructura

* Hay dos slots. El izquierdo es informativo (cookies, privacy policy, legal notice; más adelante project info). El derecho es contacto.
* Cada panel se abre y se cierra por separado. Pueden estar abiertos los dos a la vez.
* El contenido de "terms" vive dentro de legal notice. No hay panel de terms aparte.

### Layout

* El panel empuja el contenido, no lo tapa. El área de contenido es el viewport menos los paneles abiertos.
* Las imágenes se escalan para entrar en el espacio que queda. No se recortan. Excepciones: la tira de mobile (ver "Mobile") y las tres tiras de tablet.
* Entre 768 y 1023 px con los dos paneles abiertos, las tres piezas del home quedan como tiras verticales recortadas, de 471 px de alto (`1571:3261`). En ventanas bajas se acortan igual arriba y abajo, para no tocar el logo vertical.
* La nav vive dentro del área de contenido que se empuja.
* Padding de arriba, igual en todos los paneles: 100 px en desktop. En mobile, el de Figma (66 px en legal notice y privacy policy, 60 px en cookies y contacto).
* El título y la bajada quedan fijos en todos los paneles, en mobile y desktop. Si el contenido no entra, scrollea lo de abajo.
* Desktop con los dos paneles abiertos: se ocultan la tagline, el reloj y el texto "More character, Más engagement, Less drama." de la nav de abajo.
* Entre 768 y 1160 px con los dos paneles abiertos, el logo vertical reemplaza a la nav de arriba y a la de abajo, en la columna del medio (`1581:3423`). No se ven los botones de menú, de enviar ni ⋮. Es el mismo logo de la nav, que gira y baja a su lugar; de 768 a 1023 px, además, el + pasa a "Mas". Al cerrar un panel vuelve la nav normal. Con uno solo, la nav no cambia.

### Apertura y cierre, animación

* El panel entra desde su borde y empuja todo el contenido: los de texto, desde la izquierda; contacto, desde la derecha. Al cerrar, todo vuelve por el mismo camino.
* Abre en 1 s y cierra en 0,6 s, con `cubic-bezier(0.625, 0.05, 0, 1)` (la lógica sale del menú de fourstripes.com.au). El panel y el contenido se mueven siempre pegados.
* Al abrir, desde 768 px, lo de adentro entra escalonado. El título y la bajada, desde el costado por el que entra el panel (12 % de su ancho), en 1 s, con 45 ms entre uno y otro. Los campos, botones y bloques de texto suben (30 % de su alto, hasta 20 px) en 0,6 s, desde los 0,2 s, con 35 ms entre uno y otro. Todo con fade y la curva de los paneles. En mobile no se anima nada de adentro, en ningún panel: entra pegado al panel.
* Al cerrar, lo de adentro no se anima: va pegado al panel hasta que sale. Los botones de la lista de legales son lo último en irse.
* Lo que no entra con el panel abierto (textos, reloj, botones) se va en 0,2 s y vuelve en 0,4 s, 0,2 s después de que empieza el cierre.

### Cierre y reemplazo

* Con un solo panel abierto: se cierra con su ✕ o con un clic fuera del panel.
* Con dos paneles abiertos: un clic fuera cierra el último que se abrió y, con otro clic fuera, se cierra el otro. Cada ✕ cierra su propio panel.
* Si se abre un panel en un slot ya ocupado (por ejemplo cookies y después privacy), el nuevo reemplaza al abierto: el panel queda quieto y cambia el contenido con un fundido de 0,4 s.
* El botón ⋮ no cuenta como clic fuera: abre o cierra la lista de legales y los paneles abiertos quedan como están.
* Al cerrarse un panel, la lista de legales de la nav de abajo se colapsa.

### Mobile

* Los paneles ocupan casi todo el ancho. El contenido queda como una franja angosta con el logo girado en vertical.
* Con un panel abierto, la pieza del home queda como una tira recortada pegada al borde, junto al logo vertical, sin label.
* Con cualquier panel abierto, la nav de abajo (botón ⋮ incluido) se oculta.
* El logo girado es el mismo de la nav: baja por el margen mientras gira y, al cerrar, vuelve por el mismo camino. Con un panel abierto no cambia de palabra a signo: queda como estaba.
* La pieza se corre con el contenido: con un panel de texto la tira muestra el borde izquierdo de la foto y con contacto, el derecho.
* Con los dos abiertos, el de adelante tapa al otro y deja asomar un borde. El toque en ese borde pasa de un panel al otro.
* Un clic fuera del panel cierra el de adelante. Con dos abiertos, se va pasando de panel en panel hasta cerrar.

### Paneles de texto (legal notice, privacy policy, cookies)

* Legal notice y privacy policy son un solo template (`M/Panel/Legal`). Solo cambia el texto.
* Los degradados con blur arriba y abajo del área que scrollea aparecen solo si el texto necesita scrollear, en mobile y desktop.
* Los tres pills del footer, en este orden: legal notice, privacy policy, cookie policy. Cada uno abre su panel. El link "privacy policy" del formulario abre el mismo panel de privacy.
* Los textos legales viven en el repo, no en Figma. Fuente: `textos-legales-masmasmenos.md`. Hay versión en inglés y en español.

### Cookies

* El título depende de la respuesta. Sin responder (primera visita): "Cookies: are you ok?". Con Yes: "You're ok with cookies!". Con No, thanks: "You preferred not to use cookies.".
* Al reabrirlo desde el pill se muestra la respuesta guardada.
* Los botones Yes y No, thanks: el elegido en Pressed y el otro en Default. No se usa Disabled, para que se pueda cambiar la respuesta.
* Yes o No, thanks cierra el panel sin pedir confirmación.
* Al cambiar la respuesta aparece "Saved." y el panel se cierra a los 2 segundos.
* En la primera visita, sin respuesta guardada, el panel se abre solo 5 segundos después de que terminan de entrar los elementos de UI del home.
* Google Analytics carga solo con Yes. Con No, thanks se corta en el momento y se borran sus cookies. Mide solo en masmasmenos.com, no en los previews ni en localhost.

### Formulario de contacto

* El botón Send arranca apagado y se prende solo con email válido, mensaje escrito y la privacidad tildada.
* Solo hay error inline en el email inválido, y aparece al salir del campo. Con el campo vacío o sin tildar la privacidad no se muestra error: Send queda apagado.
* Botón Send: `Clear` L, no `Dark`. Send prendido y "Try again" van en Clear Default.
* Hover de los campos y del checkbox (solo con mouse): la línea aparece con fade en 0,4 s y se va en 0,2 s, con la curva base. El placeholder se aclara al mismo ritmo. Foco y error son inmediatos.
* Sending: los campos y el checkbox quedan deshabilitados, con lo que la persona escribió a la vista y atenuado.
* Sending, ícono: el anillo se llena de 0 a 100 % en 2 s, desde arriba y en sentido horario, con la curva base. "Sent" espera a que se complete la vuelta. Si el envío tarda más, el anillo se vacía en 0,4 s y se vuelve a llenar. Un error lo corta en el momento.
* Sent: la caja del campo de arriba baja y se mete en la de abajo, en 0,4 s con la curva base; queda una sola caja del alto de la de abajo (156 px; en Figma todavía tiene 221). El texto del email no baja: queda quieto, con la misma tipografía, y se transforma en "Success!" en 0,6 s, pasando por signos y letras. "Message sent. Thanks." y la bajada entran en la caja, subiendo. A los 3 segundos el panel se cierra solo.
* Mensajes de enviado y de error (también el de email inválido): entran subiendo 10 px y de opacidad 0 a 100 %, en 0,6 s con la curva base. El de enviado espera 0,2 s.
* Error: los campos vuelven a estar habilitados y conservan lo escrito. "Try again" vuelve a intentar el envío.
* Al reabrir el panel: después de Sent aparece vacío; después de Error conserva lo escrito.
* El envío va a Formspree, al mismo formulario que la beta. Anti-spam: el filtro de Formspree. No sumar campos extra (honeypot) sin aprobación de Rocío.
* El panel se abre con el botón del ícono de enviar de la nav.
* Hit us up: https://www.instagram.com/masmasmenos.xyz/ y https://www.behance.net/RocioGomez
* El panel de desktop es el mismo que el de mobile.

### Pendientes de los paneles

* Escape, foco y roles aria, sin definir. El lightbox ya usa `role="dialog"`, cierra con Escape y devuelve el foco; decidir si estos paneles hacen lo mismo.
* Medidas: ancho de cada panel y de la franja mobile, leerlas de Figma.

## Animaciones

* Curva base para todo lo que se mueve, entra o se va: `cubic-bezier(0.42, 0, 0, 1)`. Sale del "Coming soon" animado en Figma (`1590:11895`). Hay cuatro excepciones: los textos que siguen al cursor ("Coming soon" e "In a bit!"), que usan un ease-out, porque la curva se reinicia con cada movimiento del mouse; los paneles que empujan y el giro del + a la cruz, con `cubic-bezier(0.625, 0.05, 0, 1)`; la lista de legales, con `cubic-bezier(0.16, 1, 0.3, 1)` (la salida usa esa curva invertida); y las opacidades del crossfade del label, que son lineales, para que los dos nombres sumen siempre 100 %.
* Tiempos: 0,2 s para respuestas chicas y lo que se va; 0,4 s para lo que se corre o aparece en el lugar; 0,6 s para lo que entra con calma; 1 s para el cambio de foto y los paneles; 2 s para la entrada de los textos y para llenar el anillo de Sending. Los cambios de signos y letras van por pasos, sin curva.
* Delay de la nav de abajo: 0,2 s de espera antes de que un botón de la lista de legales vuelva a su lugar al salir del hover.
* En el código son los tokens `--ease-base`, `--time-touch`, `--time-move`, `--time-enter`, `--time-fill` y `--delay-nav`; para los paneles, `--time-panel`, `--time-panel-out`, `--ease-panel`, `--stagger-title` y `--stagger-item`; para la lista de legales, `--time-legal`, `--stagger-legal` y `--ease-legal`; para el giro del +, `--time-cross`; y para los signos de la entrada, `--time-signs`, `--delay-signs` y `--ease-signs`. No usar otras curvas, tiempos ni delays sin que Rocío los apruebe.
* Con `prefers-reduced-motion` no se anima nada.

## Definido

* Pill de la hora (`Pill`): "SP" = Spain. Es el país de la hora que muestra.
* La pill no cambia con el idioma: es siempre la hora de España.
* Idioma de los textos legales: inglés por ahora, sin selector. El español queda guardado en la página.
* Los textos legales van con "Barcelona" como dirección y sin NIE.
* Menú: queda deshabilitado en la beta hasta nuevo aviso.
* Menú deshabilitado, hover (desde 1024 px y solo con mouse; `1592:11904`): aparece "In a bit!" abajo del cursor y lo sigue solo mientras está sobre el botón. Va centrado, a 26 px de la punta: con el cursor en el centro del botón queda en el lugar de Figma. Se mueve igual que "Coming soon": mismo retraso, inclinación, entrada, salida y comportamiento con `prefers-reduced-motion`. En tablet y mobile no aparece.
* Botones: padding vertical de 4 px arriba y 4 px abajo.
* Botones `Icon-Label`: texto y hasta dos iconos, uno a cada lado. Se prenden por separado: el izquierdo viene prendido y el derecho, apagado.
* Nav de abajo, botón portfolio: `Icon-Label`, `M`, `Dark`, solo con el icono derecho (Link-out). Abre el prototipo del portfolio en Figma, en una pestaña nueva (el link está en `site/index.html`). Va abajo a la derecha, en desktop, tablet y mobile, con el mismo margen que el +. Se ve también con la lista de legales abierta y con un panel de texto abierto en desktop y tablet. Entra con los elementos de UI y se oculta con los paneles igual que el botón ⋮. Se puede apagar en una pantalla puntual (`data-show-portfolio="false"`).
* Botones `Dark`, estado Disabled: fondo `ink` y texto `gray-04`, en todas las variantes.
* Home beta (`M/Home/Slot`, `1534:2654`): desde 768 px, tres piezas lado a lado; por debajo, una sola. Son imágenes o videos, en 4:5 (1080 × 1350 y 640 × 800), igual que en Figma. Los assets se hacen en esa medida, así no se recortan.
* Home beta, "Coming soon": en desktop con mouse no hay texto fijo, solo aparece con el hover, siguiendo al cursor. En tablet va fijo y centrado en la pieza del medio (también en pantallas táctiles de 1024 px o más); en mobile no va (en Figma, `1453:17078` todavía lo tiene).
* Home beta, "Coming soon" que sigue al cursor (desde 1024 px y solo con mouse; referencia: https://annnimate.com/animations/custom-cursor): con el cursor fuera de las piezas no se ve. Al entrar en cualquiera de las tres aparece centrado arriba del cursor, a 3 px de la punta, y lo sigue con retraso (0,6 s hasta alcanzarlo, frenando al final). Se inclina hacia el lado del movimiento según cuánto viene atrasado (1° cada 10 px, hasta 12°). Crece desde cero en 0,4 s, sin rebote, y al salir se achica en 0,2 s, con la curva base. Entre una pieza y otra no se corta. El cursor del sistema se sigue viendo. Va por debajo de las navs y los paneles. Con `prefers-reduced-motion` acompaña al cursor sin retraso, inclinación ni crecimiento.
* Home beta, label del proyecto: en desktop aparece al hacer hover; en mobile está siempre visible. Va abajo a la derecha de la pieza.
* Home beta, entrada del label: sube 10 px y pasa de opacidad 0 a 100 % en 0,6 s, con la curva base. En desktop, cada vez que aparece con el hover; en mobile, una vez al cargar.
* Home beta, cambio de texto del label: el nombre cambia junto con la foto, a mitad (50 %) de su animación, con un crossfade de 0,2 s: el viejo se va mientras entra el nuevo. El pill acompaña el largo del texto y su borde derecho no se mueve. Con `prefers-reduced-motion` cambia directo.
* Home beta, nombres de los labels: adiosadios, mem, pisopared, nexia, estudioestudio, en minúscula. Cada pieza lleva el suyo: es la primera parte del nombre del archivo, antes del "_".
* Home beta, desktop con los dos paneles abiertos: no se ven ni el label ni "Coming soon". Con uno solo se mantienen.
* Home beta, entrada (Figma `1605:12525`): una vez por carga, con las fotos listas. Suben tres barras negras desde abajo, a las dos primeras les crece el brazo y queda + + − (el −, vertical). Después cada signo se abre desde el centro hasta llenar su pieza, y la foto aparece con fade (0,6 s). Siempre de izquierda a derecha, con 0,2 s entre una pieza y otra. La subida y la apertura duran 1 s cada una; la primera pieza se empieza a abrir a los 1,4 s. En mobile, la única pieza es un + y se abre a 1 s.
* Entrada del home, curva de los signos: `cubic-bezier(0.05, 0.9, 0.1, 1)`, que arranca fuerte y frena largo, solo para esta animación. Las esquinas del + arrancan rectas y se redondean mientras se abre, hasta 40 px, sin pasar de la mitad del escalón.
* Entrada del home, orden: imágenes, elementos de UI (navs, "Coming soon" y label), tagline de arriba y texto de abajo. Cada paso empieza un poco antes de que termine el anterior: los elementos de UI, 0,3 s antes de que se complete la última pieza; la tagline, 0,2 s después de que empiezan los elementos de UI; y el texto de abajo, 0,3 s antes de que termine la tagline. En desktop y tablet: imágenes de 0 a 2,8 s, UI de 2,5 a 3,1 s, tagline de 2,7 a 4,7 s y texto de abajo de 4,4 a 6,4 s. En mobile, desde la UI todo va 0,8 s antes.
* Entrada del home, elementos de UI: con fade de 0,6 s y la curva base; además, lo de la nav de arriba baja 20 px hasta su lugar y lo de la de abajo sube 20 px. Hasta que terminan, las fotos no cambian con un clic ni aparece el "Coming soon" del cursor. Con `prefers-reduced-motion`, o si el JS falla, se ve todo directo.
* Home beta, cambio de fotos: cada pieza cambia por su cuenta, a destiempo. Desde 768 px, cada foto dura un tiempo al azar, entre 3 y 6 segundos, con más tiempos cortos y largos que intermedios para que se note la diferencia, y se busca que haya al menos 1 segundo entre el cambio de una pieza y el de otra. La primera, una pieza al azar, cambia 2 segundos después de que terminan de entrar los elementos de UI. En mobile, siempre 4 segundos. Con un clic cambia solo esa pieza. No cambian con hover. Son 13, entre imágenes y videos, y pasan al azar por todas las piezas; no hay dos del mismo proyecto a la vista. Al cargar se ven siempre las tres primeras.
* Home beta, animación del cambio de fotos (sale de `Transición fotos.html`, de Rocío): un mosaico de celdas con signos (+ − . _) y letras de "MÁS MÁS MENOS" cubre la foto, de celdas chicas a grandes (5 a 28 px). A mitad pasa a los colores de la foto nueva con un barrido irregular, vuelve a celdas chicas y se deshace. Dura 1 s. Los colores de las celdas salen de las fotos. Con `prefers-reduced-motion` la foto cambia sin animación.
* Home beta, cambio de fotos con paneles: siguen cambiando solas. Un clic en una pieza con un panel abierto solo cierra el panel.
* Home beta: las piezas no llevan link ni cursor de link. El clic solo cambia la foto: va con el cursor normal, sin foco de teclado ni aviso al lector de pantalla.
* Nav: versión mobile hasta 1023 px y versión desktop desde 1024 px.
* Nav de arriba en mobile y tablet vertical (menos de 1024 px): 8 px más pegada al borde de arriba que en Figma (botones a 13,8 px, hora a 17,8 px, logo a 22,8 px).
* Home beta, tablet vertical (768 a 1023 px, `1575:3347`): tres piezas, con la nav mobile arriba y, abajo, el texto rotante apilado a la izquierda y el botón ⋮. El texto rotante todavía no está implementado.
* Reloj de la nav de arriba: el ícono marca la hora real.
* Fade de las navs: en todo el alto, blur de 0 a 20 px y blanco de 0 a 100 % hacia el borde de la pantalla, invertido entre la nav de arriba y la de abajo. Con la lista de legales abierta, el fade de la nav de abajo arranca a la mitad del alto.
* Home beta, tagline y texto de abajo: desde 1024 px, la tagline va en la nav de arriba y el texto de abajo centrado en la nav de abajo. Por debajo de 1024 px van a la izquierda, arriba y abajo de las piezas: a 100 px en tablet (`1575:3347`), a 24 y 20 px en mobile (`1453:17078`).
* Home beta, mobile: la imagen va centrada en el alto del viewport, con la tagline y el texto de abajo pegados arriba y abajo. La página del home no scrollea.
* Home beta, tagline en mobile: "2-3 Week deliveries." va siempre junto, en un solo renglón.
* Home beta, celulares bajos: si la imagen no entra junto con los dos textos, se achica en proporción, sin recortar, y queda marginada a la izquierda.
* Home beta, barras del navegador (menos de 1024 px, pantallas táctiles): cuando el navegador muestra o esconde sus barras (por ejemplo, el de Instagram), la pieza y los textos pasan al tamaño nuevo en 1 s con la curva base, sin salto (`--time-resize`). Si justo está cambiando la foto, el cambio sigue. Con `prefers-reduced-motion` cambia directo.
* Tagline y texto de abajo con paneles: por debajo de 768 px se ocultan con cualquier panel abierto; desde 768 px, solo con los dos. Excepción: entre 1024 y 1381 px la tagline de la nav también se oculta con uno solo, porque no entra.
* Home beta, entrada de los textos (la tagline y el texto de abajo, en todas sus versiones): al cargar aparecen letra por letra, a ritmo parejo. La tagline arranca 0,2 s después de que empiezan a entrar los elementos de UI, y el texto de abajo, 0,3 s antes de que termine la tagline. Cada uno dura 2 segundos. Cada letra pasa 460 ms como símbolo y después queda la letra real, siempre en su color. Lo que desacelera es el cambio de símbolos: la primera letra cambia 8 veces, muy rápido, y la cantidad baja de a poco hasta 1 en la última. Los símbolos son + − _ . y, más o menos en uno de cada cuatro cambios, letras de la misma palabra desordenadas (en "focused", una c, una u, una d…), nunca la que va en ese lugar. Nunca se repite el mismo dos veces seguidas.
* Entrada de los textos, cuándo corre: una sola vez por carga, con las fuentes listas; no se repite al redimensionar ni al abrir paneles, y no tiene hover. Con `prefers-reduced-motion`, o si el JS falla, los textos se ven directo. No se mueven ni cambian sus cortes de línea, y los lectores de pantalla los leen enteros desde el inicio.
* Texto de abajo con la lista de legales abierta (⋮), en mobile: se oculta y vuelve al cerrarla. Animación: PENDIENTE.
* Texto de la nav de abajo: no es fijo, va cambiando. Cambian las palabras en negro (more / más, less / menos, con traducciones reales en distintos idiomas) y las que las siguen. Cada cuánto y con qué animación: PENDIENTE.
* Nav de abajo, botón de Legal: en desktop con mouse (desde 1024 px), la lista aparece al pasar por el + y se va al salir; el + no cambia (`1190:2425`). Con un panel de texto abierto la lista queda a la vista y el + gira hasta quedar en cruz; la cruz cierra el panel (`1483:2501`). En tablet, mobile y pantallas táctiles, el + abre y cierra la lista con un clic y gira a cruz mientras está abierta. El giro dura 0,3 s con la curva de los paneles y arranca enseguida, junto con la lista o el panel.
* Lista de legales, entrada: los botones aparecen escalonados, desde el más cercano al + hacia arriba, cada uno corriéndose 48 px desde la izquierda hasta su lugar, sin fade. 0,95 s por botón, 80 ms entre uno y otro, con `cubic-bezier(0.16, 1, 0.3, 1)`. Al salir se revierte: arranca el de arriba, con la curva invertida, y desaparecen al llegar. En todos los tamaños; con `prefers-reduced-motion` aparece directo.
* Botones grandes con el texto centrado (Send, Instagram, Behance, Yes y No, thanks), hover (`1596:11921`): el botón queda quieto y las letras se abren donde está el mouse, dejando un espacio de 9 px entre las dos más cercanas, la mitad para cada lado. El espacio sigue al mouse y se abre y se cierra en 0,2 s con la curva base. Solo con mouse. No entran los botones de la nav de abajo, los de solo ícono ni los deshabilitados. Con `prefers-reduced-motion` las letras no se mueven.
* Botones grandes con el texto centrado, color del hover: el fondo y el texto pasan de un color al otro en 0,4 s con la curva base, al entrar y al salir. Pressed es inmediato. Con `prefers-reduced-motion` cambian directo.
* Nav de abajo, lista de legales abierta: al hacer hover, el botón se corre 18 px a la derecha en 0,4 s con la curva base. Al salir espera 0,2 s y vuelve con la misma curva y duración, así al pasar de un botón a otro el anterior tarda en volver. Los otros botones quedan quietos. Solo desktop con mouse (desde 1024 px); con "reducir movimiento" no se mueve.
* Logo de la nav (`Logo-Desktop`, `621:9896`): cada una de las tres palabras puede verse como palabra o como signo (+ + −), 8 estados en total. El − es siempre el largo. Quieto se ve "MasMásMenos" en la nav desktop y "+ MásMenos" en la mobile.
* Logo de la nav, mobile (por debajo de 768 px): se anima solo, por su cuenta, sin relación con el cambio de fotos. Cambia todo el tiempo: queda fijo 3 segundos y en cada cambio pasa por entre 1 y 3 estados al azar, seguidos (0,2 s quieto entre uno y otro). Empieza a animarse apenas terminan todas las animaciones de la entrada del home; hasta entonces queda quieto en "+ MásMenos".
* Logo de la nav, desktop (desde 1024 px, con mouse): solo se anima con el cursor encima. Cambia de estado al azar y cada uno queda quieto 0,6 s. Al salir queda fijo en el último que se vio (si estaba a mitad de un cambio, lo termina) y sigue desde ahí en el próximo hover. Al recargar arranca en "MasMásMenos".
* Logo de la nav, paso de un estado a otro: dura 0,4 s. De izquierda a derecha, cada letra pasa por signos (+ − _ .) y otras letras del logo antes de quedar; las líneas del signo entran cuando las letras ya se fueron. El resto del logo se corre con la curva base.
* Logo de la nav, cuándo no se anima: en tablet (768 a 1023 px), con `prefers-reduced-motion`, ni en el logo vertical que aparece con los paneles abiertos.

## Pendiente de decidir (no implementar hasta que Rocío lo defina)

* Pill de la hora: formato exacto de la hora (24 h o 12 h, con o sin segundos).
* Tiempos de hover y pressed de la nav y los botones (los colores de cada estado ya están en Figma). Claude Code propuso en el PR 1: hover 140 ms entrada / 260 ms salida con ease-out, pressed 60 ms, disabled sin transición. Son propuestas sin aprobar, no reglas. Van en un PR de animaciones aparte.
* Botones `Icon-Label`: si el icono derecho puede ser otro distinto de Link-out en otros usos.
* Texto de los legales: títulos y botones de cookies en español. Ver pendientes en `textos-legales-masmasmenos.md`.
* Piezas del home: duración y easing del hover, y texto alternativo de cada imagen.
* Correo público: hoy masmasmenos.xyz@gmail.com; cambiarlo luego por uno del dominio .com.

## Pendientes conocidos del repo

* README desactualizado.
* Capturas de QA publicadas en la raíz (sacarlas).
* El texto dice ".xyz" donde debería decir ".com".
* Pendiente de Rocío: revisar y mergear el PR 1 (nav y botones) y decidir qué se lanza en enero.
