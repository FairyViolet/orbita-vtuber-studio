# Órbita · Estudio VTuber

**Claude y Codex:** [inicio y estado del proyecto](docs/INICIO.md) · [reglas compartidas](AGENTS.md) · [reporte de skills](docs/SKILLS.md).

Prototipo local para probar personajes PNG con voz y parpadeo. No requiere cuenta, servidor ni instalación para reproducirlo; el editor usa Node.js.

[**Abrir el estudio**](estudio/index.html) · [Plan de producción](docs/sistema.md) · [Ficha de Luma](personajes/luma/README.md)

## Iris y el editor de capas

Abre [Abrir editor.cmd](Abrir%20editor.cmd), elige **Iris · Mariposa** y pulsa **Capas**. Si Órbita ya estaba abierta con la versión anterior, ciérrala y ábrela de nuevo. El estudio conserva a Luma como primera opción.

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

## Cambiar la ropa y editar

1. Haz doble clic en **Abrir editor.cmd**. Órbita se abre en su propia ventana; puedes minimizar la ventana negra, que se cierra sola al cerrar la app. Necesita [Node.js](https://nodejs.org). Para tener un icono en el escritorio, abre una vez **Crear icono en el escritorio.cmd**.
2. En **Ropa**, elige un conjunto o prendas sueltas. **Ajustar** permite arrastrar la prenda, cambiar su tamaño y su color. **Agregar una prenda** acepta PNG transparente o SVG. Todo se puede deshacer.
3. En **IA**, escribe lo que quieres, por ejemplo «hazle un chaleco turquesa con una luna». Usa tu sesión de Claude Code o Codex, y les envía una imagen del personaje.
4. También puedes abrir Claude Code o Codex en esta carpeta y pedírselo allí. El estudio abierto se actualiza solo. La primera vez, en Codex marca el proyecto como de confianza; en Claude Code ejecuta en esta carpeta `claude mcp add --scope project orbita -- node herramientas/orbita-mcp.mjs` y aprueba `orbita` al entrar.
5. **Exportar los cuatro PNG** crea las imágenes para veadotube en `personajes/<id>/exportados/`.

Si abres el HTML directamente puedes probarte la ropa, pero los cambios no se guardan.

## Manejar al personaje con el mando

1. En **Mando**, pulsa **Conectar móvil** y escanea el código con el móvil, conectado al mismo wifi. Si Windows pregunta por Node.js, permite solo **redes privadas**. Tu wifi de casa debe figurar como «Red privada» en Configuración > Red e Internet > Wi-Fi > propiedades; si figura como pública, el móvil no llegará.
2. Desde el móvil cambias expresiones, mantienes pulsado para hablar, activas el parpadeo y cambias la ropa. Si se corta la conexión, la boca se cierra sola en segundo y medio.
3. **Desconectar móvil** anula el código. Cada conexión estrena uno nuevo. Quien lo tenga puede manejar al personaje mientras esté activo: úsalo en tu wifi de casa, no en uno público. La conexión no va cifrada.
4. También puedes abrir el mando en otra ventana de este PC. Desde el mando no se puede encender el micrófono, borrar prendas ni usar la IA.

Si usas VPN y el móvil no llega, desactívala o fija la dirección del PC en la variable `ORBITA_IP`.

La app tiene su propio perfil de navegador: la primera vez volverá a pedir permiso para el micrófono.

## Primera prueba

1. Abre **estudio/index.html** desde el Explorador con Chrome o Edge. Selecciona Reposo. Mantén Espacio y suelta: solo debe cambiar la boca. Las otras poses se quedan fijas hasta elegir Reposo.
2. Pulsa **Activar micrófono** y permite el acceso. En silencio sube el umbral hasta que la boca se cierre; si no abre al hablar, bájalo. El medidor muestra la amplitud local. No se graba ni se envía audio. Apagar libera el dispositivo.
3. Pulsa **Abrir salida OBS**. En OBS añade *Captura de ventana*, selecciona **Órbita · Captura** y aplica *Filtros → Clave de croma → Verde*. Recorta la barra del navegador si aparece. Deja las dos ventanas abiertas y sin minimizar. Añade el micrófono como audio en OBS una sola vez: la ventana solo aporta imagen.
4. Alternativa sin croma: importa [los cuatro PNG](personajes/luma/png) en [veadotube mini](https://veado.tube/) siguiendo la tabla de la ficha. No cargues el panel de control como fuente de navegador en OBS.

## Archivos

- [entrada/](entrada/): originales nuevos sin clasificar, excluidos de Git. Guarda también una copia de seguridad.
- [personajes/](personajes/): una carpeta por identidad. Mantén arte fuente y exportaciones independientes.
- [estudio/](estudio/): panel, mando, catálogo y motor de voz compartidos. El aspecto viene de Mi Mundo Nix; piezas y [licencias](estudio/nix/LICENCIAS.txt) en `estudio/nix/`.
- [herramientas/exportar.ps1](herramientas/exportar.ps1): reconstruye **solo** los cuatro PNG de Luma desde sus dos ilustraciones con FFmpeg. Sobrescribe esos derivados; no se necesita para abrir el estudio.

No hay seguimiento de cámara, rig Live2D ni modelo 3D en esta versión. El archivo vacío preexistente en la raíz no pertenece al motor.
