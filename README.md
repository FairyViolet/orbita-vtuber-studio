# Órbita · Estudio VTuber

Prototipo local para probar personajes PNG con voz y parpadeo. No requiere cuenta, servidor ni instalación para reproducirlo.

[**Abrir el estudio**](estudio/index.html) · [Plan de producción](docs/sistema.md) · [Ficha de Luma](personajes/luma/README.md)

## Primera prueba

1. Abre **estudio/index.html** desde el Explorador con Chrome o Edge. Selecciona Reposo. Mantén Espacio y suelta: solo debe cambiar la boca. Las otras poses se quedan fijas hasta elegir Reposo.
2. Pulsa **Activar micrófono** y permite el acceso. En silencio sube el umbral hasta que la boca se cierre; si no abre al hablar, bájalo. El medidor muestra la amplitud local. No se graba ni se envía audio. Apagar libera el dispositivo.
3. Pulsa **Abrir salida OBS**. En OBS añade *Captura de ventana*, selecciona **Órbita · Captura** y aplica *Filtros → Clave de croma → Verde*. Recorta la barra del navegador si aparece. Deja las dos ventanas abiertas y sin minimizar. Añade el micrófono como audio en OBS una sola vez: la ventana solo aporta imagen.
4. Alternativa sin croma: importa [los cuatro PNG](personajes/luma/png) en [veadotube mini](https://veado.tube/) siguiendo la tabla de la ficha. No cargues el panel de control como fuente de navegador en OBS.

## Archivos

- [entrada/](entrada/): originales nuevos sin clasificar, excluidos de Git. Guarda también una copia de seguridad.
- [personajes/](personajes/): una carpeta por identidad. Mantén arte fuente y exportaciones independientes.
- [estudio/](estudio/): panel, catálogo y motor de voz compartidos.
- [herramientas/exportar.ps1](herramientas/exportar.ps1): reconstruye **solo** los cuatro PNG de Luma desde sus dos ilustraciones con FFmpeg. Sobrescribe esos derivados; no se necesita para abrir el estudio.

No hay seguimiento de cámara, rig Live2D ni modelo 3D en esta versión. El archivo vacío preexistente en la raíz no pertenece al motor.
