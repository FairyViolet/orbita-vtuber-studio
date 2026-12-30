# Órbita · Inicio y relevo para Claude y Codex

**30/12/2026 · Subir personajes y modelos 3D.** El estudio acepta un `.glb`, un `.vrm` o un `.zip` de capas, explica qué falta y deja seguir retocándolo. Reglas en [CREAR-PERSONAJE.md](CREAR-PERSONAJE.md) y [ESTILO-PERSONAJES.md](ESTILO-PERSONAJES.md), cuatro skills en `.agents/skills/` y una [plantilla de Blender](../plantillas/personaje-3d/) con una muñeca de ejemplo. **Sin verificar:** la gráfica, el OBS y el Blender de Iris, y una sesión real de Codex con las skills. **Siguiente paso:** diseñar el personaje de Iris con `orbita-disenar-personaje`.

**30/12/2026 · Seguimiento completo con iPhone.** Antes se usaban 5 datos del teléfono; ahora los 52 gestos, con mirada, cejas, guiños, sonrisa, boca gradual, lengua y torso. Se añade VTube Studio como aplicación. Pruebas en Linux con un iPhone simulado: 21 de 21 en Node, `probar-directo` y un recorrido del modo Vivo con las dos aplicaciones y la salida de OBS. **Sin verificar:** un iPhone real, el wifi de Windows y el sentido de los giros de iFacialMocap.

**30/12/2026 · Novena entrega.** Cuerpo entero: encuadres Entero, Medio y Busto en el estudio y en OBS, brazos y ropa en el modo Vivo, ocho personajes libres por capas y el primer boceto de [Iris · Luna anime](../personajes/luna-anime/README.md).

**30/12/2026 · Octava entrega.** Personajes animables: **modo Vivo** en el estudio y en OBS, acabado **Capas 2D** para Blender y Luz de luna separada en 31 capas. Reúne también el tocador y la ventana de LangCore que Codex dejó a medias.

**30/12/2026 · Séptima entrega.** El directo se ve en 2D o 3D, se conecta con OBS sin croma y puede seguir la cara con un iPhone. Hay copia de todo en la rama local `orbita-obs-3d`.

**30/12/2026 · Sexta entrega sobre `ea27af2`, sin commit.** [Iris · Luz de luna](../personajes/iris-luna/README.md) abre el estudio en Radio lunar. [Iris · Mariposa](../personajes/iris/README.md) conserva sus 41 capas y Luma su vestuario clásico. El [Taller 3D](../relieve/index.html) edita el relieve frontal, guarda proyectos y puede renderizar en Blender desde el servidor local.

**Empieza aquí:** [reglas](../AGENTS.md) → [abrir estudio](../estudio/index.html) → [guía de uso y OBS](../README.md). Para probar sin micrófono, abre el HTML en Chrome o Edge, elige **Reposo**, mantén Espacio y suelta.

## Qué se hizo y dónde está

La carpeta inicial solo contenía un archivo vacío llamado «Proyecto VTuber». Se conservó sin seguimiento. No había imágenes aportadas que clasificar. Se inició Git local y se guardó una primera versión de 18 archivos. No hay remoto configurado; en la comprobación inicial GitHub CLI no tenía sesión iniciada.

| Entrega | Resultado |
|---|---|
| Organización | Entrada privada, arte por personaje, exportaciones PNG y carpetas reservadas para Live2D y VRM. [Proceso de alta](sistema.md). |
| Identidad piloto | [Luma](../personajes/luma/README.md), locutora nocturna con auriculares de estrella y luna creciente. Dos ilustraciones RGBA: [base](../personajes/luma/arte/base.png) y [expresión](../personajes/luma/arte/expresion.png). |
| Producción | [Exportador PowerShell + FFmpeg](../herramientas/exportar.ps1) combina ojos y boca sobre una base común para obtener [cuatro PNG](../personajes/luma/png/) de 1254 × 1254 sin desplazar el cuerpo. |
| Estudio | [HTML](../estudio/index.html), [estilos](../estudio/estilo.css), [catálogo](../estudio/catalogo.js) y [motor](../estudio/motor.js). Selector, poses, parpadeo, Espacio, micrófono, medidor, umbral y salida verde independiente. |
| Vestuario | [vestuario.js](../personajes/luma/vestuario.js), [capas](../personajes/luma/capas/) y [ropa](../personajes/luma/ropa/): siete prendas, tres conjuntos, color de pelo y ojos. |
| Editor | **Abrir editor.cmd** inicia [servidor.mjs](../herramientas/servidor.mjs) solo en este equipo. Permite mover, escalar, colorear, agregar, guardar conjuntos, deshacer y exportar. |
| Conexión con IA | [orbita-mcp.mjs](../herramientas/orbita-mcp.mjs), registrado para Codex en `.codex/config.toml`. Para Claude Code falta un alta manual, descrita abajo. La pestaña IA del estudio usa [ia.mjs](../herramientas/ia.mjs). |
| App y mando | `Abrir editor.cmd` abre Órbita en su propia ventana. [mando.html](../estudio/mando.html) maneja al personaje desde otra ventana o desde el móvil; lo une [mando.mjs](../herramientas/mando.mjs). `Crear icono en el escritorio.cmd` crea el acceso directo. |
| Aspecto | «Vestidor gótico» de Mi Mundo Nix, adaptado en [estilo.css](../estudio/estilo.css). Piezas y licencias en [estudio/nix/](../estudio/nix/LICENCIAS.txt). |
| Investigación | [Reporte de skills](SKILLS.md), alternativas de producción y [ruta a Live2D o VRM](sistema.md). No se instaló ninguna de las candidatas externas. |
| Continuidad | Se añadieron reglas comunes para ambos asistentes, un punto de entrada para Claude y este registro de relevo. |

## Cómo funciona

El catálogo relaciona identificadores y nombres visibles. El [compositor](../estudio/compositor.js) prepara los cuatro estados con la ropa puesta y el motor elige cuál mostrar. La boca abierta suma 1 al índice y los ojos cerrados suman 2. Así, hablar durante un parpadeo muestra el estado 3. La pose manual se combina con voz y teclado: para volver al control automático elige **Reposo**.

La voz usa amplitud RMS, no fonemas. Umbral inicial: 2 %; retención de boca abierta: 140 ms tras superar el umbral. El parpadeo dura 145 ms. La salida de captura refleja el estado del panel y no aporta una pista de audio.

**Vestuario.** Orden de atrás hacia delante: `detras`, cuerpo, `torso`, `cuello`, cabeza, `cara`, `cabeza`. Los cuatro PNG siguen siendo la fuente de la cara: `capas/cabeza.png` es una máscara que los recorta al dibujar y no los modifica. Un personaje sin `vestuario.js` se muestra como antes.

**Un solo camino de escritura.** Editor e IA pasan por [vestuario.mjs](../herramientas/vestuario.mjs), que ordena los cambios simultáneos y guarda hasta 60 copias en `historial/`. No edites `vestuario.js` a mano mientras el editor esté abierto. El estudio relee ese archivo cada 1,2 s, también sin servidor.

**Editar con una IA.** Desde Claude Code o Codex abiertos en esta carpeta, usa las herramientas `orbita`: `ver_vestuario`, un cambio y `ver_personaje` para comprobarlo. La pestaña IA ya viene conectada. Para usar Claude Code desde su propia ventana, el usuario ejecuta una vez en esta carpeta `claude mcp add --scope project orbita -- node herramientas/orbita-mcp.mjs`, que crea `.mcp.json`, y aprueba el servidor al entrar. Codex exige marcar el proyecto como de confianza. En la pestaña IA, Claude solo recibe esas herramientas; Codex trabaja además en modo de solo lectura. La imagen del personaje se envía al proveedor elegido.

**Modo Vivo.** [vivo-armado.mjs](../estudio/vivo-armado.mjs) deduce la función de cada capa por su grupo, plano, estado y nombre, sin reglas para un personaje concreto. [vivo.js](../estudio/vivo.js) prepara las imágenes (solapa los mechones, rellena la nuca, quita motas, sin tocar el arte), mueve los valores y copia el resultado al panel y a la salida. El motor de terceros está en [estudio/vivo/](../estudio/vivo/LICENCIAS.md). Usa un temporizador, no `requestAnimationFrame`. Necesita el servidor; sin él, el estudio PNG funciona igual y la sección no aparece. Las IA lo mueven con la herramienta `actuar`, por `/api/actuar`, solo desde este PC: el móvil no puede.

**Personajes 3D.** El vestuario lleva `modelo`: archivo, piezas retocadas, accesorios, luz y acabado. [modelo-datos.mjs](../estudio/modelo-datos.mjs) revisa el archivo y reparte las piezas; lo comparten Node y el navegador. [modelo3d.mjs](../estudio/modelo3d.mjs) tiene la misma interfaz que el cuerpo por capas, así que voz, cámara, iPhone, gestos y OBS son los del modo Vivo. [personaje.mjs](../herramientas/personaje.mjs) da de alta desde la app, el MCP o la terminal, y [mis-personajes.js](../personajes/mis-personajes.js) guarda la lista. Los cuatro PNG se rehacen solos unos segundos después de cada retoque, con el navegador invisible. Las versiones del modelo se acumulan en `personajes/<id>/modelo/` y nunca se sobrescriben. El móvil no puede subir ni retocar piezas.

**Mando.** El estudio manda siempre: el mando envía órdenes (`pose`, `hablar`, `parpadeo`) por `/api/mando` y el estudio las recibe por `/api/eventos` y devuelve su estado por `/api/pose`. «Hablar» se repite cada 0,5 s mientras se pulsa; si deja de llegar, la boca se cierra a los 1,5 s. La ropa usa el mismo camino de escritura de siempre.

**Móvil.** Es un segundo servidor, cerrado hasta pulsar **Conectar móvil**, en la dirección privada del PC. Exige un código aleatorio nuevo en cada conexión. Solo entrega el mando y los dibujos, y solo admite poner, quitar, usar conjunto y deshacer. No permite micrófono, IA, exportar ni borrar. Va por HTTP sin cifrar: es para el wifi de casa. No amplíes esos permisos sin acordarlo con Iris.

**Ventana propia.** Usa Edge o Chrome con un perfil aparte (`%LOCALAPPDATA%\Orbita\ventana`), sin el freno de temporizadores de las ventanas tapadas. Al cerrarla termina el servidor.

**Reglas del aspecto.** Más gótico que kawaii, consola encendida en un cuarto a oscuras. El rosa es luz, no superficie; el oro es solo para lo elegido; la letra gótica es solo para la marca; botones de 44 px; nada cambia de tamaño al pasar el ratón; la onda se detiene con movimiento reducido. La fuente vigente es la sección 40 de `nix.css` de esa web.

**Incidencia resuelta:** al depender de `requestAnimationFrame`, el análisis dejó de responder en una pestaña oculta. Se pasó a un temporizador de 32 ms y se repitió la prueba con señal sintética en segundo plano. No garantiza esa frecuencia si el navegador limita temporizadores. Repetir esta prueba al cambiar el motor.

**Directo y OBS.** [salida.html](../estudio/salida.html) es la fuente de navegador: recibe el estado por `/api/eventos` y compone al personaje por su cuenta. [volumen.js](../estudio/volumen.js) dibuja el 3D y lo comparten estudio, salida y taller. [directo.js](../estudio/directo.js) guarda la vista elegida. [obs.mjs](../herramientas/obs.mjs) habla con OBS solo en `127.0.0.1` y no guarda la contraseña. El relieve del taller queda en `personajes/<id>/relieve.js`; no lo edites a mano.

**Cara con iPhone.** [seguimiento.mjs](../herramientas/seguimiento.mjs) entiende VTube Studio (pide los datos al UDP 21412 del teléfono y escucha en 11125 o en otro libre) e iFacialMocap (UDP 49983). El puerto solo está abierto mientras se usa y se descarta lo que no venga de la dirección indicada. Recibe números de gestos, nunca imagen. Los dos formatos se convierten a uno común y llegan por el evento `cara`: datos simples para PNG, 3D, mando y OBS, y `fino` (52 gestos, giro, posición y ojos) solo para el estudio. [vivo-iphone.mjs](../estudio/vivo-iphone.mjs) lo traduce con `IPhoneVtsTracker` de LangCore a los mismos valores que la cámara; al perder la cara, el personaje vuelve poco a poco al reposo.

**Claude Code.** `.mcp.json` ya da de alta `orbita`; hay que aprobarlo al abrir la carpeta.

## Pruebas de aceptación

Desde la raíz, para cambios de JavaScript:

```powershell
node --check estudio/catalogo.js
node --check estudio/motor.js
node --check estudio/compositor.js
node --check estudio/editor.js
node --check estudio/conexion.js
node --check estudio/mando.js
node --check estudio/capas.js
node --check estudio/vivo.js
node --check estudio/vivo-armado.mjs
node --check estudio/salida-vivo.js
node --check estudio/vivo-cuerpo.mjs
node --check estudio/tocador.js
node --check relieve/capas2d.js
node --check estudio/volumen.js
node --check estudio/directo.js
node --check estudio/personaje3d.js
node --check estudio/modelo3d.mjs
node --check estudio/modelo-datos.mjs
node --check herramientas/personaje.mjs
node --check estudio/salida.js
node --check relieve/relieve.js
node --test herramientas/pruebas.mjs
```

| Prueba | Resultado registrado |
|---|---|
| Sintaxis de ambos scripts | Correcta. No sustituye las pruebas de navegador. |
| Desactivar parpadeo automático y elegir cada pose | Se cargaron las cuatro imágenes. Se comprobaron muestras de píxeles en ojos, boca y esquina transparente. |
| En Reposo, pulsar y soltar Espacio | Cambió a Habla y volvió a Reposo. |
| Inyectar tono y silencio con el panel oculto; apagar | Habla → Reposo; la pista simulada terminó. |
| Abrir salida OBS y seleccionar Habla | La ventana cargó el PNG correcto. No se comprobó una captura dentro de OBS. |
| Suite `pruebas.mjs` (Linux) | 9 de 9: colocación, deshacer, rechazo de SVG inseguro, dos procesos a la vez, MCP con imagen y exportación, y acceso limitado del servidor. |
| Estudio en Chromium | Correcto: apertura directa, Espacio, tono simulado, salida, arrastre, tamaño, color con teclado, subida, conjunto, exportación y cambio en vivo. |
| Vestuario original frente a los PNG iniciales | Diferencias solo en líneas de contorno de 1 a 2 px. |
| Claude Code real (Windows, 2.1.165) | Correcto: «Ponle las gafas doradas» por `/api/ia`, en una copia. Usó `ver_vestuario`, `vestir` y `ver_personaje`, y cambió `vestuario.js`. |
| Codex real (Windows, 0.172.0) | Correcto: misma petición, mismos pasos y mismo cambio. |
| Windows 11, Node 26.8.2 y Edge invisible | Suite 9 de 9, tras adaptar dos pruebas que suponían Linux. El servidor responde y detecta Claude y Codex. |
| Mando en Chromium, con pantalla de móvil simulada (Linux) | Correcto: expresiones, parpadeo, hablar 2,3 s seguidos, ropa en ambos sentidos, lectura del QR, corte de red (boca cerrada en 1,5 s) y desconexión. |
| Suite ampliada (Linux y Windows) | 10 de 10. La nueva comprueba el mando, el código del móvil y lo que tiene prohibido. |
| Ventana propia (Linux, Chrome) | Abre sin barra de navegador y al cerrarla termina el servidor. |
| Ventana propia (Windows, Edge) | Abre sin barra, con el aspecto completo y el mando conectado en 10 de 10 aperturas; al cerrarla termina el servidor. Se corrigieron el orden de los scripts y el inicio de sesión automático de Edge en este perfil. |
| Móvil real por wifi y cortafuegos de Windows | **Pendiente.** Windows debe permitir Node.js en el tipo de red que use tu wifi, pública o privada. |
| `Abrir editor.cmd` en Windows | Correcto el 30/12/2026: abre la ventana de Edge y al cerrarla termina el servidor. |
| Voz física, ruido ambiente y grabación de 30 s en OBS | **Pendiente.** Comprobar labios, parpadeo automático, bordes de croma y ausencia de audio duplicado. |

Las pruebas de navegador fueron puntuales. La suite usa solo Node.js y Edge o Chrome, sin instalar paquetes, y trabaja sobre una copia temporal.

## Próximo punto de partida

1. **Probar la app en Windows:** doble clic en `Abrir editor.cmd`, icono del escritorio y **Conectar móvil** con un teléfono real.
2. **Validar el piloto:** probar el micrófono real y OBS siguiendo la [guía](../README.md). Registrar navegador, umbral útil y resultado, sin guardar audio en Git.
3. **Reutilización comprobada con Iris.** Valorar más expresiones después de validar los recortes con prendas nuevas.
4. **Elegir según el uso:** Live2D para giros y expresiones faciales; VRM para cuerpo completo. El modo Vivo ya cubre giros, gestos y cámara con capas PNG; no existe un proyecto Live2D oficial ni un avatar VRM. Personalidad y memoria son ideas futuras, no funciones actuales.
5. **GitHub:** el repositorio es público. Antes de subir, comprueba que no haya claves, datos personales ni arte sin permiso.

## Plantilla de relevo

Añade una entrada cuando cambie el estado del proyecto:

> **Fecha y versión:** … · **Objetivo:** …  
> **Cambios y archivos:** …  
> **Pruebas y resultados:** … · **Sin verificar:** …  
> **Decisiones o bloqueos:** … · **Siguiente acción:** …

## Registro

**30/12/2026 · Subir personajes y modelos 3D.** Iris pidió pasar a reglas y skills el método del Short de dallaegames para que Codex genere el personaje, y que la app lo reciba y permita seguir cambiándolo. Archivos nuevos: `estudio/modelo3d.mjs`, `modelo-datos.mjs`, `personaje3d.js`, `modelo3d/`, `herramientas/personaje.mjs`, `esculpir.mjs`, `plantillas/personaje-3d/`, `personajes/mis-personajes.js`, dos documentos y las skills. Cambian `vestuario.mjs` (operaciones `modelo-*` y accesorios), `captura.mjs` (fotos y vistas alrededor; los lienzos altos ya no salen aplastados), `servidor.mjs`, `archivos.mjs`, `mando.mjs`, `orbita-mcp.mjs`, `ia.mjs`, `vivo.js`, `vivo-cuerpo.mjs`, `vivo-armado.mjs`, `compositor.js`, `directo.js`, `conexion.js`, `editor.js`, `index.html` y `estilo.css`.

Pruebas (Linux, gráfica simulada): 25 de 25 en Node, `probar-capas`, `probar-directo` y `probar-relieve`; subida desde la ventana, color, acabado, guiño, saludo, giro con el ratón, accesorio y salida de OBS con la muñeca de ejemplo; un VRM de muestra de pixiv; la plantilla con el módulo de Blender 5.3.1 y la comparación con un dibujo. **Límites:** las piernas no caminan, no se reproducen animaciones del archivo y el tocador no actúa sobre modelos 3D.

**30/12/2026 · Unión de cuerpo entero e iPhone.** El seguimiento nuevo del iPhone y la novena entrega están juntos. Iris · Luna anime sigue a un teléfono simulado: cabeza, torso, mirada, cejas, boca y guiños, también en la salida de OBS. Acercarse a la cámara web agranda ahora al personaje menos, para que el pelo no toque el borde. Pruebas: 22 de 22 en Node, `probar-directo`, `probar-capas` y el recorrido del iPhone simulado. El iPhone no mide brazos ni piernas: los brazos se mueven con los gestos. **Sin verificar:** iPhone real y el PC de Iris.

**30/12/2026 · Novena entrega: cuerpo entero.** Iris eligió el estilo de dibujo de Luma con la identidad de Luz de luna, y trabajar primero el sistema de cuerpo entero; los diseños se pulen después. Nada se sube a servicios externos. Referencia de Iris: el [Short de Twyla Wren](https://www.youtube.com/shorts/Pcr-2fB56CE); la autora explica su método, pero no ofrece su personaje ni su programa. [Lily](https://github.com/vivianhaydon/lily-live2d) solo sirve de idea: su licencia no permite modificarla.

Cambios: `compositor.js` (`esAlto`, `encuadrar`, `enCuadrado`), `directo.js`, `salida.js` y `mando.mjs` (encuadre compartido), `vivo-armado.mjs` (los nombres Brazo, Pierna, Falda y Lazo dan su función a cada capa), `vivo-cuerpo.mjs` (brazos, `abrir-brazos`, `bailar`, `finura`), `salida-vivo.js` (OBS pinta al tamaño del encuadre), `volumen.js` y `capas2d.js` (los lienzos altos caben en el cuadrado de 1254). Personajes nuevos: Ember, Volt, Mint, Silver, Stella, Kuro, Bob y Twin, de Zeikar (MIT), leídos como datos de sus archivos `.iki`, sin ejecutar su programa, y `luna-anime`. Se añadió [CREDITOS.md](../CREDITOS.md). La prueba de prendas de torso ya no depende de la ropa que lleve Luma.

Pruebas (Linux, Chromium con gráfica simulada): 21 de 21 en Node y los recorridos `probar-capas`, `probar-directo` y `probar-relieve`; encuadres, gestos, salida transparente, vista 3D, taller y arrastre de una capa en los tres encuadres con Luna anime. **Sin verificar:** PC de Iris con su gráfica, su OBS, Blender con cuerpo entero, cámara, móvil e iPhone. **Límites:** las piernas no se doblan y el vestuario de prendas de Luma no encaja en los cuerpos enteros. **Siguiente paso:** pulir el diseño de Luna anime y unir el trabajo del iPhone de otro hilo.

**30/12/2026 · Alpha pública.** Iris eligió publicar Órbita en [orbita-vtuber-studio](https://github.com/FairyViolet/orbita-vtuber-studio) como v0.1.0-alpha: código [AGPL-3.0](../LICENSE) y [arte con todos los derechos reservados](../ARTE.md). Autores en [CREDITOS.md](../CREDITOS.md). El Git de la carpeta de trabajo no está conectado a ese repositorio: su historial tiene otros identificadores. No hagas commit ni subas desde allí sin acordarlo.

**30/12/2026 · Octava entrega: modo Vivo, Capas 2D y Luz de luna animable.** Iris eligió integrar solo el motor de movimiento de [LangCore Live2D Studio](https://github.com/Misakago/langcore-live2d-studio). Cambios: `estudio/vivo.js`, `estudio/vivo-armado.mjs`, `estudio/vivo/`, sección en Directo, herramienta `actuar`, `/api/actuar`, tipos de archivo del servidor. También se corrigió que Luma perdiera la cabeza al desmarcar «Mostrar el PNG base».

Pruebas (Linux, Chromium con gráfica simulada): 20 de 20 en Node y los recorridos `probar-capas`, `probar-directo` y `probar-relieve`; Capas 2D renderizado con Blender 5.3.1 por CPU, igual a la vista previa; movimiento, salida, caras y gestos, `actuar` por MCP, color y prenda nuevos en vivo, micrófono con tono sintético, seguimiento de cámara con un video de prueba del dibujo de Iris, móvil sin acceso, recordar encendido y volver al modo PNG. Sin peticiones a internet. **Sin verificar:** Windows, RTX 4060, cámara y micrófono físicos, OBS y voz de Windows. **Límites:** solo vista casi frontal; con giros fuertes pueden notarse los bordes dentados que ya traen algunas capas. Un render de Blender a 4096 px usa casi toda la memoria de la gráfica: evítalo durante un directo. **Siguiente paso:** probar con la cámara y OBS de Iris.

`vivo-cuerpo.mjs` monta y mueve al personaje y lo comparten el estudio (`vivo.js`), OBS (`salida-vivo.js`) y el taller (`relieve/capas2d.js`). El estudio envía los valores a OBS por `/api/vivo`; si se cierra, la salida sigue respirando con la boca cerrada. El iPhone también mueve el modo Vivo. En vista 3D manda el relieve. `render.py` recibe las láminas numeradas y crea un plano sin luces por lámina.

El tocador de Codex (`tocador.js`, `personajes/iris/capas/maquillaje.js`) y la ventana de LangCore (`langcore.html`, `langcore.js`, `langcore-app/`) se conservan. `estudio/langcore/` es una copia del motor que ningún archivo usa: se puede retirar si Iris está de acuerdo. LangCore es AGPL-3.0: uso privado sin obligación; publicar Órbita con el motor exige abrir su código.

**30/12/2026 · Séptima entrega.** Vista 3D en directo, fuente transparente y conexión con OBS, relieve del taller en directo y seguimiento con iPhone. Correcciones: un archivo dañado ya no bloquea el taller ni pierde la escultura, Espacio pulsa botones al usar el tabulador, nombres de pasos en la pestaña IA, color en navegadores sin filtros de lienzo y botón para borrar renders antiguos.

Pruebas: 15 de Node y los recorridos `probar-capas`, `probar-relieve` (con render OptiX) y [probar-directo](../herramientas/probar-directo.mjs). La conexión se probó con OBS 32.2.2 real en una copia portátil: contraseña errónea y correcta, alta sin duplicados, 2D, habla y 3D, sin cuadros perdidos en 341. **Sin verificar:** iPhone real (se simuló su protocolo), micrófono físico, móvil por wifi, Safari, Kinect y la configuración de OBS de Iris. **Siguiente paso:** conectar el OBS de Iris y grabar 30 segundos con su micrófono.

**30/12/2026 · Sexta entrega.** Se adaptó el retrato estilizado de Iris al directo con tres capas, un conjunto recuperable y cuatro PNG de 1254 × 1254. El catálogo elige la nueva variante al inicio. Radio lunar y Clásico funcionan con todo el catálogo. El motor mantiene la salida verde salvo que se marque **Incluir fondo en OBS**. La posición de la nariz en el taller sigue la ilustración estilizada. [Vista de captura](../personajes/iris-luna/directo.png).

Pasaron la sintaxis, las 12 pruebas de Node y los recorridos de capas y relieve en Edge. [Probar capas](../herramientas/probar-capas.mjs) cubre la apertura local y con servidor, la independencia de ojos y boca, el lunar y los auriculares fijos, Espacio, voz simulada, fin de pista, cambio de fondo en la salida, cambio de personaje y ancho móvil simulado. MCP mostró los cuatro estados sobre claro y oscuro. El siguiente paso es validar micrófono físico y bordes del pelo en OBS con ambas salidas. El acabado 3D corresponde a un retrato frontal PNG.

**30/12/2026 · Quinta entrega.** Pinceles, historial, cámara, iluminación y proyecto `.orbita` en `relieve/`. Render local en [render.mjs](../herramientas/render.mjs) y [render.py](../herramientas/render.py). La aplicación de escritorio mantiene el servidor activo durante el trabajo. No se han ampliado los permisos del mando. Los resultados en `renders/` se excluyen del repositorio.

Pruebas en RTX 4060 y Blender 5.3.1 con OptiX. Iris desde capas a 2048 px y 32 muestras tardó 5 s en total. La ilustración fija con luz Luna a 4096 px y 64 muestras tardó 18 s. La escena de 2048 se reabrió con textura empaquetada, tres luces, cámara y GPU. Se verificaron 12 pruebas Node y los recorridos de capas y relieve. La reapertura de proyectos conserva alturas y controles de forma exacta. La suma del color de la muestra central varió menos de un 0,001 % en la prueba de Edge.

La prueba de relieve se ejecuta con `node herramientas/probar-relieve.mjs`. Activa `ORBITA_PRUEBA_GPU=1` para el render 2048 o `2` para el 4096. No se probó CUDA como alternativa a OptiX. El relieve sigue limitado a la vista frontal. El siguiente paso es probar con otro modelo y validar los pinceles en tableta.

**30/12/2026 · Cuarta entrega.** Editor, servidor local, compositor, catálogo, MCP y mando comparten la pila de piezas. La edición es local. Iris añade arte de ImageGen, reconstrucciones, piezas recortadas y cuatro PNG de respaldo. El módulo de relieve produce un GLB estático y PNG. La ilustración con acabado 3D es una referencia fija.

Pasaron las 12 pruebas de Node y los recorridos de Edge en [probar-capas](../herramientas/probar-capas.mjs) y [probar-relieve](../herramientas/probar-relieve.mjs). Se comprobó el cambio de pose, Espacio, salida, carga PNG y SVG, arrastre, orden, color, persistencia, deshacer, apertura local, exportaciones y ancho móvil simulado. Blender 5.3.1 importó el GLB con UV y textura. No se verificaron micrófono físico, OBS real ni móvil en red. Como siguiente prueba, revisar con Iris los bordes al sustituir el cabello por una silueta nueva.

> **Fecha y versión:** 30/12/2026, sobre `ea27af2`, sin commit · **Objetivo:** ropa, editor y edición directa por Claude o Codex.  
> **Cambios y archivos:** `estudio/` (compositor, editor, motor), `herramientas/*.mjs`, `Abrir editor.cmd`, `.codex/config.toml`, capas y ropa de Luma, documentación.  
> **Pruebas y resultados:** ver la tabla; en Windows pasaron 9 de 9, y Claude y Codex pusieron las gafas en una copia · **Sin verificar:** doble clic en `Abrir editor.cmd`, OBS y micrófono físico.  
> **Decisiones:** el estudio PNG sigue abriendo sin servidor; el arte original no se modificó; no se generaron imágenes con servicios de pago. · **Siguiente acción:** punto 1 de la lista anterior.

> **Fecha y versión:** 30/12/2026, tercera entrega, sobre `ea27af2`, sin commit · **Objetivo:** app propia con el estilo de Mi Mundo Nix que Iris pueda controlar.  
> **Cambios y archivos:** `estudio/` (estilo, index, conexion, mando, nix), `herramientas/mando.mjs`, `servidor.mjs`, `archivos.mjs`, `pruebas.mjs`, los dos `.cmd` y documentación.  
> **Pruebas y resultados:** ver la tabla · **Sin verificar:** móvil real, cortafuegos de Windows, OBS y micrófono físico.  
> **Decisiones:** el móvil está apagado por defecto y con permisos limitados; las ideas vienen de veadotube, PNGTube Remix, AIRI y obs-web, sin copiar su código. · **Siguiente acción:** punto 1 de la lista.
