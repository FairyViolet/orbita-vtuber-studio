# Créditos y licencias de Órbita

Órbita VTuber Studio es un proyecto de [FairyViolet](https://github.com/FairyViolet): idea, dirección, personajes y estilo visual. El código se escribió con ayuda de Claude (Anthropic) y Codex (OpenAI).

**Licencias:** el código es [AGPL-3.0](LICENSE). El arte de los personajes de FairyViolet tiene [todos los derechos reservados](ARTE.md).

Comprobado el 30/12/2026 en los archivos de licencia de cada proyecto.

## Trabajo de otras personas incluido aquí

| Qué | Autoría | Licencia | Dónde está |
|---|---|---|---|
| [banana-live2d-player](https://github.com/banana-live2d/banana-live2d-player) 0.18.0, motor del modo Vivo | Misakago y colaboradores de LangCore | [AGPL-3.0](estudio/vivo/AGPL-3.0.txt) | `estudio/vivo/`, `estudio/langcore/` |
| [LangCore Live2D Studio](https://github.com/Misakago/langcore-live2d-studio), revisión `4016a01`, adaptado para cargar los personajes de Órbita | Misakago y colaboradores | [AGPL-3.0](estudio/langcore-app/LICENSE.txt) | `estudio/langcore-app/` |
| holo-card-3d, dentro de LangCore | Colaboradores de holo-card-3d | [MIT](licencias/MIT-holo-card-3d.txt) | `estudio/langcore-app/` |
| Ember, Volt, Mint, Silver, Stella, Kuro, Bob y Twin, personajes de [iki](https://github.com/zeikar/iki), revisión `48c11c7`. Ember es también el cuerpo de Iris · Luna anime | Zeikar | [MIT](licencias/MIT-iki.txt) | `personajes/ember/` y las otras siete carpetas, `personajes/luna-anime/` |
| [three.js](https://github.com/mrdoob/three.js) 0.188.0 | Autores de three.js | [MIT](licencias/MIT-three.txt) | `estudio/modelo3d/` |
| [three-vrm](https://github.com/pixiv/three-vrm) 3.7.0 | pixiv Inc. | [MIT](licencias/MIT-three-vrm.txt) | `estudio/modelo3d/` |
| [React](https://github.com/facebook/react) 19.3.1 | Meta y colaboradores | [MIT](licencias/MIT-react.txt) | `estudio/langcore-app/` |
| [Lucide](https://github.com/lucide-icons/lucide) 0.577.0, iconos | Colaboradores de Lucide; partes de Feather, de Cole Bemis | [ISC y MIT](licencias/ISC-lucide.txt) | `estudio/langcore-app/` |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) 4.3.5 | Tailwind Labs | [MIT](licencias/MIT-tailwindcss.txt) | `estudio/langcore-app/` |
| [Mediabunny](https://github.com/Vanilagy/mediabunny) 1.66.8 | Vanilagy | [MPL-2.0](licencias/MPL-2.0-mediabunny.txt), sin modificar | `estudio/langcore-app/` |
| [MediaPipe](https://github.com/google-ai-edge/mediapipe) tasks-vision 0.10.35 y modelo de caras | Google | [Apache-2.0](licencias/Apache-2.0.txt) | `estudio/vivo/mediapipe/`, `estudio/langcore-app/mediapipe/` |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 | Kazuhiko Arase | [MIT](licencias/MIT-qrcode-generator.txt) | `estudio/nix/qrcode.js` |

La ventana de LangCore se reconstruye con [compilar-langcore.mjs](herramientas/compilar-langcore.mjs), que contiene los cambios hechos para Órbita, y el código original de la revisión indicada. Las versiones exactas de sus dependencias están en [langcore-app-dependencias](herramientas/langcore-app-dependencias/package-lock.json). Para repetirlo: clona LangCore en `renders/langcore-src`, cambia a la revisión `4016a01d9fa67bad5205a3f3e9937d7177afc4e7`, copia los dos archivos de dependencias a `renders/`, ejecuta allí `npm ci` y después `node herramientas/compilar-langcore.mjs` desde la raíz. La adaptación es del 30/12/2026. El motor del modo Vivo no se modificó y sus pasos están en [estudio/vivo/LICENCIAS.md](estudio/vivo/LICENCIAS.md).

### Tipografías, todas con licencia SIL Open Font License 1.1

| Tipografía | Autoría |
|---|---|
| [Cherry Bomb One](licencias/OFL-cherrybombone.txt) | The Cherry Bomb Project Authors, 2019 |
| [Jacquard 24](licencias/OFL-jacquard24.txt) | The Soft Type Project Authors, 2023 |
| [Pixelify Sans](licencias/OFL-pixelifysans.txt) | The Pixelify Sans Project Authors, 2021 |
| [Exo 2](licencias/OFL-exo2.txt) | The Exo 2 Project Authors, 2013 |
| [Share Tech Mono](licencias/OFL-sharetechmono.txt) | Carrois Type Design, Ralph du Carrois, 2012 |
| [Silkscreen](licencias/OFL-silkscreen.txt) (solo cifras) | The Silkscreen Project Authors, 2001 |

## Inspiración y referencias, sin copiar nada suyo

- [lily-live2d](https://github.com/vivianhaydon/lily-live2d), de vivianhaydon. Su personaje Lily tiene licencia CC BY-NC-ND 4.0 (con crédito, sin uso comercial ni versiones modificadas) y sus herramientas, AGPL-3.0.
- [dallaegames](https://www.youtube.com/shorts/qD48VnZ99pQ), por su método para esculpir personajes 3D con código y compararlos con el dibujo. No se usa nada suyo.
- veadotube, PNGTube Remix, AIRI y obs-web, como ideas para el mando y la app.

## Arte de los personajes

Luma, Iris · Mariposa, Iris · Luz de luna e Iris · Luna anime son de FairyViolet, con [todos los derechos reservados](ARTE.md). [Luna anime](personajes/luna-anime/README.md) usa la cara de Luma y el cuerpo de Ember, de Zeikar (MIT), recoloreados; el resto se dibujó con código. Sus ilustraciones y el fondo Radio lunar se generaron con ImageGen; la procedencia y las instrucciones usadas están en la ficha de cada personaje: [Luma](personajes/luma/README.md), [Mariposa](personajes/iris/README.md) y [Luz de luna](personajes/iris-luna/README.md). Las prendas vectoriales de Luma las dibujó Claude.

No se incluye ningún personaje de LangCore ni de lily-live2d.

