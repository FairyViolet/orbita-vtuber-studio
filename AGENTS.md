# Órbita · Reglas compartidas para Codex y Claude

Estas reglas cubren el repositorio completo. Trabaja en español, salvo indicación distinta del usuario. La meta es que varios personajes puedan usar el mismo estudio local. Luma es el piloto, no una identidad obligatoria.

## Al comenzar

1. Lee [Inicio y relevo](docs/INICIO.md) para conocer el estado, las pruebas y el trabajo pendiente. La petición actual del usuario define la tarea; la hoja de ruta no es una orden para ejecutar todas sus fases.
2. Comprueba `git status --short` y `git log -1 --oneline`. Inspecciona los archivos relevantes y respeta los cambios de otras personas o agentes. Si el código difiere del informe, comprueba el comportamiento y corrige la documentación afectada.
3. Para uso y OBS consulta [README](README.md); para producción, [sistema visual](docs/sistema.md) y [ficha de Luma](personajes/luma/README.md). Antes de depender de una skill, revisa el [reporte](docs/SKILLS.md).

## Al modificar

- Conserva el arranque local desde [el estudio](estudio/index.html) sin servidor ni cuentas para el flujo PNG. Separa el motor compartido de los recursos de cada personaje.
- Usa un identificador estable en minúsculas por personaje. Los de serie están en [el catálogo](estudio/catalogo.js); los que se suben con la app o con `subir_personaje` se anotan solos en `personajes/mis-personajes.js`. Ejemplo: añadir `nova` con sus propios PNG, no sustituir los de Luma ni fijar su nombre en el motor.
- Cambia la ropa, los conjuntos y los colores con las herramientas MCP `orbita` o con el editor, no editando `vestuario.js` a mano. Comprueba cada cambio con `ver_personaje` y anota la procedencia de cada prenda. Detalles en el [relevo](docs/INICIO.md#cómo-funciona).
- Para crear o subir un personaje sigue [estas reglas](docs/CREAR-PERSONAJE.md) y la [guía de estilo](docs/ESTILO-PERSONAJES.md). Las skills del proyecto están en `.agents/skills/`: `orbita-disenar-personaje`, `orbita-personaje-3d`, `orbita-personaje-capas` y `orbita-retocar-personaje`. Codex las encuentra solo; Claude lee el `SKILL.md` que toque.
- Guarda originales privados en `entrada/` y anota procedencia y permisos. No confundas una carpeta ignorada por Git con una copia de seguridad. No sobrescribas arte fuente para crear expresiones.
- Respeta los cuatro nombres y su orden: `reposo.png`, `habla.png`, `parpadeo.png`, `habla-parpadeo.png`. Mantén transparencia, dimensiones y registro idénticos dentro del personaje. No recortes poses por separado. El [exportador](herramientas/exportar.ps1) sobrescribe derivados y sus coordenadas son exclusivas de Luma.
- Mantén el micrófono bajo control explícito del usuario. No grabes ni transmitas audio por defecto. Al detenerlo, libera las pistas. No subas referencias privadas, credenciales ni grabaciones al repositorio.
- Distingue investigación, instalación y ejecución. Consultar una skill no autoriza por sí solo instalaciones, gastos ni envíos de arte a proveedores. Git local no equivale a publicación en GitHub.

## Antes de entregar

- Verifica en proporción al cambio. Para documentación, revisa enlaces y coherencia. Para código o imágenes, aplica las [pruebas de aceptación](docs/INICIO.md#pruebas-de-aceptación) pertinentes.
- Si cambia el estado funcional, actualiza el relevo con fecha, cambios, pruebas, limitaciones y siguiente paso. Si cambia una dependencia, actualiza el reporte. No dupliques estas reglas en CLAUDE.md.
- Revisa el diff y conserva los cambios ajenos. Describe qué verificaste realmente; una prueba simulada no confirma el funcionamiento del hardware.
