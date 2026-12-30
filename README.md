# Órbita · Estudio VTuber

> **Versión alpha.** Órbita está en pruebas: puede fallar y cambiar. Guarda copias de tus personajes.

![Órbita con Iris · Mariposa y el editor de capas](personajes/iris/editor.png)

Estudio VTuber que funciona en tu PC: personajes 2D por capas que se mueven con tu voz, tu cámara o un iPhone, editor de ropa, salida para OBS y edición con Claude o Codex.

**Para probarla en Windows:** instala [Node.js](https://nodejs.org), descarga el proyecto con **Code → Download ZIP**, descomprímelo y abre **Abrir editor.cmd**.

**Qué falta por probar o terminar**

- El seguimiento con iPhone solo se ha probado con un teléfono simulado.
- La salida se probó con una copia portátil de OBS, no en un directo real. El micrófono y la cámara físicos tampoco se han probado.
- En los personajes de cuerpo entero, las piernas no se doblan. **Iris · Luna anime** es un boceto.
- Kinect no está integrado.

**Licencias:** el código es libre, con [AGPL-3.0](LICENSE). Luma, Iris y el resto del arte de FairyViolet tienen [todos los derechos reservados](ARTE.md). Los ocho personajes de Zeikar son [MIT](licencias/MIT-iki.txt).

**Claude y Codex:** [inicio y estado del proyecto](docs/INICIO.md) · [reglas compartidas](AGENTS.md) · [reporte de skills](docs/SKILLS.md).

[Créditos y licencias](CREDITOS.md) de todo lo que incluye Órbita.

Prototipo local para probar personajes PNG con voz y parpadeo. No requiere cuenta, servidor ni instalación para reproducirlo; el editor usa Node.js.

[**Abrir el estudio**](estudio/index.html) · [Plan de producción](docs/sistema.md) · [Ficha de Luma](personajes/luma/README.md)

## Blender en 2D

En **Capas → Abrir relieve 3D**, el acabado **Capas 2D** posa al personaje con la cara, la mirada, el giro, la boca, el contorno y las sombras que elijas. **Generar PNG y .blend con GPU** guarda la imagen y una escena donde cada grupo es una lámina separada. **Ilustración 2D** y **Volumen 3D** siguen disponibles. Capas 2D necesita un personaje separado en capas: Mariposa y Luz de luna lo están, Luma no.

## Sube tu personaje y sigue cambiándolo

1. Abre [Abrir editor.cmd](Abrir%20editor.cmd) y pulsa **＋ Subir personaje**, debajo del selector.
2. Elige un modelo 3D (`.glb` o `.vrm`) o un `.zip` de capas PNG. Para probar tienes [una muñeca de ejemplo](plantillas/personaje-3d/ejemplo.glb).
3. Órbita lo revisa, explica qué le falta para parpadear, hablar o mover la cabeza y crea sus cuatro PNG.
4. En **Capas** cambia el color de cada pieza, muéstrala u ocúltala, añade accesorios, elige la luz o el acabado **Dibujo** y guarda conjuntos. Con el modo Vivo encendido, arrastra al personaje para girarlo.
5. Si corriges el modelo, súbelo con **Cambiar por una versión nueva**: conserva los accesorios y los retoques de las piezas que mantienen su nombre. **Deshacer** recupera el anterior.

Voz, cámara, iPhone, gestos y salida de OBS funcionan igual que con los demás personajes. Para fabricarlo con Codex o Claude, abre esta carpeta y pide, por ejemplo: «usa la skill orbita-disenar-personaje y ayúdame a crear una bruja gótica en 3D». [Reglas completas](docs/CREAR-PERSONAJE.md) · [Guía de estilo](docs/ESTILO-PERSONAJES.md).

**Límites:** las piernas no caminan, no se reproducen animaciones incluidas en el archivo y el visor 3D necesita la app abierta.

## Iris · Luz de luna y Radio lunar

El [estudio](estudio/index.html) abre con [Iris · Luz de luna](personajes/iris-luna/README.md) y el escenario **Radio lunar**. En **Reposo**, mantén pulsada la barra espaciadora para hablar. El parpadeo es automático. El micrófono solo se activa si lo pides.

[Vista previa de la escena](personajes/iris-luna/directo.png) · [Cuatro PNG transparentes](personajes/iris-luna/png/)

Debajo del retrato puedes elegir **Radio lunar** o **Clásico** para cualquier personaje. Para mostrar la escena completa, marca **Incluir fondo en OBS** antes de abrir la salida. Se abre en formato panorámico. Puedes cambiar el fondo con la ventana abierta. Si ya la tenías abierta en formato cuadrado, ajusta su tamaño o vuelve a abrirla. Los PNG exportados conservan su transparencia.

## Iris y el editor de capas

Abre [Abrir editor.cmd](Abrir%20editor.cmd), elige **Iris · Mariposa** y pulsa **Capas** para editar sus 41 piezas. **Iris · Luz de luna** tiene 31 y también puede moverse en modo Vivo. Luma conserva su vestuario. Si Órbita ya estaba abierta con la versión anterior, ciérrala y ábrela de nuevo.

- **Subir capas** admite uno o varios PNG transparentes o SVG con viewBox. Cada archivo crea una pieza. Elige grupo, posición respecto a la ropa y cuándo se ve. Para importar una pieza ya alineada conserva el lienzo completo de 1254 × 1254. Anota autoría y permiso.
- El círculo alterna la visibilidad. Selecciona la miniatura y baja hasta los ajustes. Puedes mover el marco y tirar de la esquina, usar los campos numéricos, cambiar el color, girar, reemplazar el dibujo o reordenarlo con las flechas. Al cruzar de plano, la pieza adopta el plano de su vecina.
- Elige un grupo para ocultarlo, mostrarlo o teñirlo entero. Los cambios se guardan automáticamente. **Guardar conjunto** registra una versión recuperable desde **Ropa**. Usa otro nombre para conservar la anterior.
- Prueba las poses desde **Capas**. Las piezas de los ojos se alternan con el parpadeo y las de la boca con la voz o Espacio. Vuelve a Reposo para el control automático.
- [Ficha de Iris y ejemplo](personajes/iris/README.md) · [Poses](personajes/iris/poses.jpg) · [Variante sin accesorios](personajes/iris/variante.png)

## Taller 3D y render en la gráfica

1. Inicia [Abrir editor.cmd](Abrir%20editor.cmd). Si ya estaba abierto con la versión anterior, cierra el editor y vuelve a abrirlo. Ve a **Capas → Abrir relieve 3D** y mantén el editor abierto hasta que termine el render.
2. Elige un personaje y una expresión. **Recargar diseño guardado** trae los últimos cambios 2D. Con **Girar**, arrastra horizontal o verticalmente para encuadrar. **Elevar**, **Hundir** y **Alisar** cambian la superficie. El radio y la fuerza controlan el pincel. Hay 24 pasos de historial por retrato en la sesión.
3. Prueba **Estudio**, **Luna** o **Atardecer**. Ajusta el zoom, el contorno y la luz. Los fondos claro y de cuadros son solo para revisar los bordes. El PNG siempre tiene transparencia.
4. Pulsa **Guardar proyecto .orbita** para retomar el retrato en otro momento. El archivo contiene la textura combinada de la pose, el relieve y los controles. No incluye el historial ni sustituye al vestuario por capas. Usa **Abrir PNG o proyecto guardado** para recuperarlo. El trabajo no guardado se pierde al cerrar.
5. **Renderizar con GPU** abre Blender en segundo plano y usa Cycles con OptiX o CUDA. Prueba 768 px y 8 muestras para bocetos o 2048 px y 32 muestras para la entrega. 4096 px y 64 muestras consumen más memoria. El dibujo se prepara a 1254 × 1254, así que el aumento de resolución mejora el muestreo del relieve y la iluminación sin añadir detalle al trazo original.
6. Los resultados quedan en una carpeta distinta dentro de `renders/` por cada ejecución, con `render.png`, `escena.blend`, textura, alturas, ajustes y datos de la GPU. La escena incluye la textura empaquetada y tres luces editables. El botón de cancelar detiene el trabajo y puede dejar archivos parciales. La vista previa WebGL aproxima el resultado de Cycles.

También puedes abrir [el taller por separado](relieve/index.html) y cargar un PNG o proyecto desde el equipo. Necesita WebGL 2. La exportación rápida PNG y GLB funciona sin servidor ni Blender. Para el render de Cycles hace falta la app local, una gráfica NVIDIA compatible y Blender instalado. Si está en otra ruta, configura la variable de entorno `ORBITA_BLENDER` con la ruta al ejecutable. Los ajustes se aplican al proceso temporal. No se guardan en las preferencias de Blender.

Genera una superficie frontal con profundidad estimada para retratos. La [muestra GLB](relieve/iris-relieve.glb) se puede abrir en Blender. El [PNG de ejemplo](relieve/iris-relieve.png) incluye la cámara y la luz. La [ilustración estilizada](relieve/iris-estilizada.png) fue generada aparte con ImageGen y no cambia automáticamente al editar las capas. No hay cuerpo completo, vista posterior ni rig VRM.

## Modo Vivo: movimiento, voz y cámara

1. Abre **Abrir editor.cmd**, elige **Iris · Mariposa** y pulsa **Directo → Encender modo Vivo**. Mueve la cabeza, el pelo, los ojos y la boca por su cuenta. Si Órbita ya estaba abierta, ciérrala y ábrela de nuevo.
2. Usa las caras y los gestos. Con el micrófono activado, la boca se abre según el volumen. **Encender cámara** hace que siga tu cabeza, tus ojos y tu boca; mira al frente y pulsa **Centrar**. La imagen se procesa en este PC: no se muestra, no se graba ni se envía.
3. **Abrir salida OBS** funciona igual que siempre y muestra el movimiento sobre verde.
4. La ropa, los colores y las capas nuevas se mueven solos con el personaje. Mientras colocas una capa, el dibujo del panel se queda quieto para que aciertes; la salida sigue viva.
5. Pide a Claude o Codex, en la pestaña IA o desde esta carpeta, algo como «saluda y di hola con cara de sorpresa». **Decir en voz alta** usa una voz en español instalada en Windows; está apagado de inicio, porque OBS puede captar ese sonido.

### Cuerpo entero

Elige **Iris · Luna anime (boceto)**, Ember, Volt, Mint o Silver. Debajo del escenario aparecen **Entero**, **Medio** y **Busto**; la salida de OBS usa el mismo encuadre. Con el modo Vivo se mueven también los brazos, la falda y el lazo, y hay dos gestos nuevos: **Abrir los brazos** y **Bailar**. Las piernas siguen al cuerpo, pero todavía no caminan ni se doblan.

Para preparar otro personaje, separa los brazos en capas llamadas «Brazo izquierdo» y «Brazo derecho» (grupo Cuerpo), y la falda y el lazo en capas «Falda» y «Lazo» (grupo Ropa). El lienzo debe ser bastante más alto que ancho.

Un personaje necesita cara, ojos abiertos y cerrados y boca abierta y cerrada en capas separadas. Luma es un dibujo de una pieza y sigue en el modo de siempre. El motor es de terceros: lee sus [licencias](estudio/vivo/LICENCIAS.md) antes de repartir tu propia versión.

## Cambiar la ropa y editar

1. Haz doble clic en **Abrir editor.cmd**. Órbita se abre en su propia ventana; puedes minimizar la ventana negra, que se cierra sola al cerrar la app. Necesita [Node.js](https://nodejs.org). Para tener un icono en el escritorio, abre una vez **Crear icono en el escritorio.cmd**.
2. En **Ropa**, elige un conjunto o prendas sueltas. **Ajustar** permite arrastrar la prenda, cambiar su tamaño y su color. **Agregar una prenda** acepta PNG transparente o SVG. Todo se puede deshacer.
3. En **IA**, escribe lo que quieres, por ejemplo «hazle un chaleco turquesa con una luna». Usa tu sesión de Claude Code o Codex, y les envía una imagen del personaje.
4. También puedes abrir Claude Code o Codex en esta carpeta y pedírselo allí. El estudio abierto se actualiza solo. La primera vez, en Codex marca el proyecto como de confianza; en Claude Code ejecuta en esta carpeta `claude mcp add --scope project orbita -- node herramientas/orbita-mcp.mjs` y aprueba `orbita` al entrar.
5. **Exportar los cuatro PNG** crea las imágenes para veadotube en `personajes/<id>/exportados/`.

Si abres el HTML directamente puedes probarte la ropa, pero los cambios no se guardan.

## Manejar al personaje con el mando

1. En **Mando**, pulsa **Conectar móvil** y escanea el código con el móvil, conectado al mismo wifi. Si Windows pregunta por Node.js, permítelo en el tipo de red que tenga tu wifi de casa, pública o privada. Si está bloqueado en ese tipo, el móvil no llegará. No conectes el móvil desde un wifi compartido, como el de un café.
2. Desde el móvil cambias expresiones, mantienes pulsado para hablar, activas el parpadeo y cambias la ropa. Si se corta la conexión, la boca se cierra sola en segundo y medio.
3. **Desconectar móvil** anula el código. Cada conexión estrena uno nuevo. Quien lo tenga puede manejar al personaje mientras esté activo: úsalo en tu wifi de casa, no en uno público. La conexión no va cifrada.
4. También puedes abrir el mando en otra ventana de este PC. Desde el mando no se puede encender el micrófono, borrar prendas ni usar la IA.

Si usas VPN y el móvil no llega, desactívala o fija la dirección del PC en la variable `ORBITA_IP`.

La app tiene su propio perfil de navegador: la primera vez volverá a pedir permiso para el micrófono.

## Directo en OBS, 2D o 3D

1. Abre [Abrir editor.cmd](Abrir%20editor.cmd) y después OBS.
2. En OBS: **Herramientas → Ajustes del servidor WebSocket → Habilitar**. Copia la contraseña de **Mostrar información de conexión**.
3. En Órbita, pestaña **obs**: pega la contraseña, pulsa **Conectar** y **Añadir Órbita a la escena actual**. Crea una fuente de navegador transparente, sin croma. La contraseña no se guarda. Los botones de **Escenas** cambian la escena que está en directo.
4. Añade el micrófono en OBS una sola vez: la fuente solo aporta imagen. Si OBS se abrió antes que Órbita, pulsa **Actualizar** en la fuente.
5. Debajo del escenario elige **2D** o **3D**. El 3D usa la ropa y los accesorios puestos; arrastra al personaje para girarlo. **Ajustar** una prenda muestra el dibujo plano mientras la mueves. En **directo** cambias el movimiento, el giro y la inclinación.
6. Para dar tu propio volumen, esculpe en **Capas → Abrir relieve 3D** y pulsa **Usar este relieve en directo**. El relieve anterior queda en `historial/`.

El 3D es un relieve frontal con giros de hasta 28°. No tiene espalda, brazos articulados ni esqueleto.

### Cara con iPhone

1. Instala [VTube Studio](https://denchisoft.com/) en el iPhone. Según su [documentación](https://github.com/DenchiSoft/VTubeStudio/wiki/Sending-data-to-VSeeFace), enviar los datos a otro programa no exige la versión Pro.
2. En sus ajustes, al final de la primera pestaña, activa **3rd Party PC Clients** y pulsa **Show IP List**.
3. En Órbita enciende el **modo Vivo** y ve a **directo → Cara con iPhone**. Elige VTube Studio, escribe la dirección y pulsa **Seguir mi cara**.
4. Mira al frente y pulsa **Esta es mi postura de frente**.

Con el modo Vivo el personaje sigue la cabeza, el torso, la mirada, cada párpado, las cejas, la sonrisa, la apertura de la boca, las mejillas y la lengua. En el modo PNG solo hay cuatro dibujos, así que sigue el giro de la cabeza, la boca y los ojos. **Exageración de los gestos** los hace más o menos marcados. Los ocho botones de pantalla de VTube Studio eligen las ocho caras del modo Vivo.

También sirve [iFacialMocap](https://www.ifacialmocap.com/) (de pago). Si gira al revés, marca **Invertir izquierda y derecha**. El iPhone y el PC deben estar en el mismo wifi y Windows debe permitir Node.js en ese tipo de red, pública o privada.

### Kinect v2

No está integrado en Órbita. El complemento `obs-kinect` puede usarlo en OBS como cámara y para quitar el fondo. Necesita el adaptador USB 3.0 con corriente y Kinect for Windows SDK 2.0, que Microsoft no declara compatible con Windows 11.

## Primera prueba

1. Abre **estudio/index.html** desde el Explorador con Chrome o Edge. Selecciona Reposo. Mantén Espacio y suelta: solo debe cambiar la boca. Las otras poses se quedan fijas hasta elegir Reposo.
2. Pulsa **Activar micrófono** y permite el acceso. En silencio sube el umbral hasta que la boca se cierre; si no abre al hablar, bájalo. El medidor muestra la amplitud local. No se graba ni se envía audio. Apagar libera el dispositivo.
3. Pulsa **Abrir salida OBS**. En OBS añade *Captura de ventana* y selecciona **Órbita · Captura**. Con el verde predeterminado aplica *Filtros → Clave de croma → Verde*. Si marcas **Incluir fondo en OBS**, desactiva la clave de croma. Recorta la barra del navegador si aparece. Deja las dos ventanas abiertas y sin minimizar. Añade el micrófono como audio en OBS una sola vez. La ventana solo aporta imagen.
4. Alternativa sin croma: importa [los cuatro PNG](personajes/luma/png) en [veadotube mini](https://veado.tube/) siguiendo la tabla de la ficha. No cargues el panel de control como fuente de navegador en OBS.

## Archivos

- [entrada/](entrada/): originales nuevos sin clasificar, excluidos de Git. Guarda también una copia de seguridad.
- [personajes/](personajes/): una carpeta por identidad. Mantén arte fuente y exportaciones independientes.
- [estudio/](estudio/): panel, mando, catálogo y motor de voz compartidos. El aspecto viene de Mi Mundo Nix; piezas y [licencias](estudio/nix/LICENCIAS.txt) en `estudio/nix/`.
- [herramientas/exportar.ps1](herramientas/exportar.ps1): reconstruye **solo** los cuatro PNG de Luma desde sus dos ilustraciones con FFmpeg. Sobrescribe esos derivados; no se necesita para abrir el estudio.

El directo usa poses PNG o el modo Vivo, que anima las capas con un motor de terceros y puede seguir la cámara o un iPhone. El relieve frontal del taller es independiente. No abre archivos `.moc3` de Live2D. El archivo vacío preexistente en la raíz no pertenece al motor.
