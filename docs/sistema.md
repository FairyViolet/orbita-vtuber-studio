# Sistema visual y de producción

## Incorporar otro personaje

1. Copia las referencias en entrada/<id>/ sin renombrar los originales. Registra procedencia, autor, permiso de uso, restricciones de publicación y versión. No subas referencias privadas.
2. Crea personajes/<id>/ con un identificador simple en minúsculas. En su README anota función, silueta, tres rasgos constantes, paleta y expresiones. Separa arte/ (fuentes), png/ (salidas), live2d/ y vrm/ (solo si aplican).
3. Aprueba primero una pose frontal. Crea los cuatro archivos con los mismos nombres que [Luma](../personajes/luma/README.md), idéntico tamaño, alfa real y línea de ojos fija. No uses las coordenadas del exportador de Luma para otra cara.
4. Añade el identificador a [catalogo.js](../estudio/catalogo.js), por ejemplo: const personajes = {luma: "Luma", nova: "Nova"}; y recarga. Cambia de personaje con la salida abierta.
5. Revisa a tamaño completo y miniatura. Alterna los cuatro estados sobre fondo claro y oscuro: sin halo, dientes flotantes, salto del torso ni cambio de escala. Prueba silencio, frase corta, pausa y desconexión del micrófono. Graba 30 segundos en OBS antes del directo.

## Qué producir según el destino

**Ahora · PNGTuber.** Cuatro láminas por expresión. La voz supera el umbral y mantiene la boca abierta 140 ms tras el último pico; Espacio permite probar sin entrada. El parpadeo dura 145 ms cada 2,7–6,1 s. No interpreta fonemas. Para emisión estable con transparencia nativa, probar primero veadotube mini.

**Después · Live2D para seguimiento facial.** Si se necesitan giros, mirada y sonrisas graduales, redibujar detrás de las zonas ocultas. Preparar PSD por piezas: pelo trasero, torso, cuello, cara, orejas, blancos, iris, pupilas, brillos, párpados y cejas por lado, boca interior, dientes, lengua, labios, flequillo y auriculares. Nombrar izquierda y derecha desde el personaje. En [Cubism](https://docs.live2d.com/en/cubism-editor-manual/) construir mallas, deformadores, ángulos XYZ, ojos independientes y apertura/forma de boca. Exportar model3.json, moc3, texturas y físicas juntas. Validar extremos y calibrar cámara en [VTube Studio](https://github.com/DenchiSoft/VTubeStudio/wiki). Un PNG plano no es un rig.

**Alternativa · 3D.** Si hace falta cuerpo completo o giro libre, aprobar vistas frontal, perfil y espalda antes de modelar en [VRoid Studio](https://vroid.com/en/studio). Verificar huesos, expresiones, pelo, licencia y versión de [VRM](https://vrm.dev/en/) compatible con la aplicación de destino. No hace falta construir 2D y 3D a la vez.

## Investigación de skills

Consulta de skills.sh y GitHub, 30/12/2026. Las estrellas corresponden al repositorio, no a la skill. Ninguna instalada ni validada ejecutándola.

- [live2d-from-image](https://skills.sh/shino369/live2d-from-image/live2d-from-image) · 180 instalaciones · [fuente](https://github.com/shino369/live2d-from-image) 309 estrellas. La más alineada para una prueba con una copia de Luma: registro de capas, calibración y control de movimiento con PSD2Live. Revisar dependencias, licencias y tratamiento de imágenes antes de usar.
- [cli-anything-live2d](https://skills.sh/hkuds/cli-anything/cli-anything-live2d) · 534 instalaciones · [proyecto general](https://github.com/HKUDS/CLI-Anything) 76 410 estrellas. Investigar para automatizar tareas repetibles cuando exista un rig; la popularidad general no acredita la calidad del módulo.
- [vtuber-avatar-generation](https://skills.sh/eachlabs/skills/vtuber-avatar-generation) · 329 instalaciones · [fuente](https://github.com/eachlabs/skills) 58 estrellas. Generación visual; no asumir que entregue un modelo articulado. No necesaria para el piloto.

## Versionado

Git local en main. Antes de crear un remoto privado, revisar los derechos de las imágenes y el contenido versionado. Los editables pesados están excluidos por defecto; mantener respaldo separado o adoptar Git LFS antes de incorporarlos. No guardar claves, vídeo de cámara ni muestras de voz en el repositorio.
