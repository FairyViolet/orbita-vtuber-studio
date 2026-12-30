# Reporte de skills y herramientas · Órbita

**Personajes 3D, 30/12/2026.** Skills propias del proyecto en `.agents/skills/`, la ruta que [lee Codex](https://learn.chatgpt.com/docs/build-skills.md): `orbita-disenar-personaje`, `orbita-personaje-3d`, `orbita-personaje-capas` y `orbita-retocar-personaje`. En Codex se eligen con `$` o `/skills`. Claude no mira esa ruta por su cuenta: [CLAUDE.md](../CLAUDE.md) le indica que las lea. No se ha comprobado todavía con una sesión real de Codex. Nuevas copias locales, sin instalar paquetes: three.js 0.188.0 y @pixiv/three-vrm 3.7.0 (MIT), unidas en [un archivo](../estudio/modelo3d/LICENCIAS.md). Blender 5 es opcional: solo hace falta para esculpir.

**Novena entrega, 30/12/2026.** Ocho personajes de [iki](https://github.com/zeikar/iki) (MIT, revisión `48c11c7`). Las capas se extrajeron con Python, NumPy y OpenCV en una máquina aparte, y con ellas se dibujó Iris · Luna anime. Sin instalaciones ni dependencias nuevas en Órbita.

**Octava entrega, 30/12/2026.** El modo Vivo incluye copias locales de banana-live2d-player 0.18.0 (AGPL-3.0) y MediaPipe tasks-vision 0.10.35 (Apache-2.0), sin instalar paquetes. Se leyó el código antes de usarlo y no hizo peticiones a internet en las pruebas. [Versiones, licencias y reconstrucción](../estudio/vivo/LICENCIAS.md). El modo Vivo solo usa el motor. La aplicación completa de LangCore (`estudio/langcore-app/`, AGPL-3.0) la incluyó Codex como ventana aparte, sin sus personajes.

**Sexta entrega, 30/12/2026.** ImageGen integrado produjo la expresión y el decorado de [Iris · Luz de luna](../personajes/iris-luna/README.md). Se usaron Node y FFmpeg para componer los PNG y convertir el fondo a WebP, y el MCP y el editor de Órbita para las capas y el conjunto. Sin instalaciones ni nuevas dependencias de ejecución.

**Taller 3D.** La edición usa WebGL 2. El render opcional de alta calidad usa el Blender local en segundo plano, Cycles y una gráfica que admita OptiX o CUDA. Probado en Blender 5.3.1 con NVIDIA GeForce RTX 4060. La ruta del ejecutable se resuelve en [render.mjs](../herramientas/render.mjs). No se instalaron paquetes ni se cambiaron los controladores.

**Cuarta entrega, 30/12/2026.** Se usó ImageGen para las placas de Iris y una ilustración con acabado 3D. [Prompts](../personajes/iris/arte/prompts.md). La app sigue sin paquetes obligatorios. El visor usa WebGL 2. Playwright es opcional para los recorridos de interfaz y el recorte inicial de Iris. Los scripts aceptan la ruta del paquete Node en `ORBITA_PLAYWRIGHT`. En este equipo se utilizó el paquete ya disponible junto a Playwright para Python y se comprobó el GLB en Blender 5.3.1. No se instalaron dependencias.

**30/12/2026.** Inventario de la sesión inicial y de la documentación de relevo. No es un listado de todo lo instalado en el equipo. El estudio no necesita skills para funcionar.

## Utilizadas

| Skill | Uso real | Evidencia |
|---|---|---|
| `find-skills` | Orientó la búsqueda de VTuber, Live2D y PNGTuber en skills.sh y la consulta de metadatos públicos en GitHub. | [Candidatas y cifras](sistema.md#investigación-de-skills). |
| `imagegen` | Generación de la ilustración base y edición para obtener ojos cerrados y boca abierta, con transparencia. | [Arte de Luma](../personajes/luma/arte/). |
| `update-skills` | Organización de las instrucciones persistentes y del aprendizaje sobre audio en segundo plano. | [Reglas](../AGENTS.md), [entrada de Claude](../CLAUDE.md) y [relevo](INICIO.md). |

## Candidatas externas: investigadas, no instaladas ni ejecutadas

Los recuentos y enlaces de origen están en la [consulta inicial](sistema.md#investigación-de-skills). Son una fotografía de aquella consulta, no una evaluación de seguridad ni una garantía de resultados.

| Candidata | Cuándo probarla | Qué tendría que demostrar |
|---|---|---|
| [live2d-from-image](https://github.com/shino369/live2d-from-image) | Primera candidata si se elige Live2D. | Con una copia autorizada, comprobar separación de piezas, registro, deformaciones y formato que abre realmente el editor. No dar por hecho que genera un rig final. |
| [cli-anything-live2d](https://skills.sh/hkuds/cli-anything/cli-anything-live2d) | Cuando exista una tarea de edición repetitiva. | Repetir una operación sobre un proyecto de prueba, verificar el resultado y conservar el original. |
| [vtuber-avatar-generation](https://skills.sh/eachlabs/skills/vtuber-avatar-generation) | Si se necesitan alternativas para crear identidades. | Comparar coherencia entre poses, transparencia, coste y condiciones de uso frente al flujo actual. |

## Herramientas que no son skills

- **Chrome o Edge:** ejecución local y permiso de micrófono. **OBS** y **veadotube mini** son destinos opcionales, no verificados en esta sesión.
- **PowerShell y FFmpeg:** reconstrucción de PNG de Luma. **FFprobe:** inspección del formato RGBA. No son requisitos de reproducción.
- **Node.js:** necesario para el editor, la conexión con IA y las pruebas; no para abrir el estudio. Sin paquetes que instalar.
- **qrcode-generator 2.0.4** (MIT): copia local en `estudio/nix/qrcode.js`, dibuja el código para conectar el móvil. Las tipografías OFL y los gráficos de Mi Mundo Nix están en la misma carpeta con sus [licencias](../estudio/nix/LICENCIAS.txt). Nada se descarga al usar la app.
- **OBS Studio 32.2.2:** conexión opcional por su WebSocket y fuente de navegador, probada en una copia portátil. **VTube Studio para iPhone:** opcional, protocolo UDP documentado por su autor. **iFacialMocap:** opcional y de pago. Los dos se probaron solo con un teléfono simulado. **obs-kinect:** complemento ya presente en el OBS de Iris; no se ha probado.
- **Edge o Chrome sin ventana:** fotografía al personaje para la IA y exporta los PNG.
- **Claude Code y Codex:** opcionales. La pestaña IA usa la sesión y el plan del usuario.
- **MCP `orbita`:** servidor propio del repositorio, no una skill externa. **Playwright del navegador integrado:** pruebas puntuales de interfaz y audio simulado. No se instaló un entorno de pruebas en el repositorio.
- **Git:** historial local. **GitHub CLI:** se consultó el estado de autenticación. La alpha se publicó el 30/12/2026.

## Cómo registrar una evaluación nueva

Antes de ejecutar una candidata, revisar su documentación y scripts, versión, licencia, requisitos, uso de red, credenciales y coste. Usar una copia de prueba y comparar el resultado con el flujo sin la skill. Registrar fecha, fuente, revisión, qué se instaló, qué se ejecutó, archivos producidos, fallos y decisión de conservar o descartar. No incluir secretos.
