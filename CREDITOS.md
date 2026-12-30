# Créditos y licencias de Órbita

Órbita VTuber Studio es un proyecto de **Iris** ([FairyViolet](https://github.com/FairyViolet)): idea, dirección, personajes y estilo visual. El código se escribió con ayuda de Claude (Anthropic) y Codex (OpenAI).

Comprobado el 30/12/2026 en los archivos de licencia de cada proyecto.

## Trabajo de otras personas incluido aquí

| Qué | Autoría | Licencia | Dónde está |
|---|---|---|---|
| [banana-live2d-player](https://github.com/banana-live2d/banana-live2d-player) 0.18.0, motor del modo Vivo | Misakago y colaboradores de LangCore | [AGPL-3.0](estudio/vivo/AGPL-3.0.txt) | `estudio/vivo/`, `estudio/langcore/` |
| [LangCore Live2D Studio](https://github.com/Misakago/langcore-live2d-studio), revisión `4016a01`, adaptado para cargar los personajes de Órbita | Misakago y colaboradores | [AGPL-3.0](estudio/langcore-app/LICENSE.txt) | `estudio/langcore-app/` |
| holo-card-3d, dentro de LangCore | Colaboradores de holo-card-3d | MIT | `estudio/langcore-app/` |
| Ember, Volt, Mint, Silver, Stella, Kuro, Bob y Twin, personajes de [iki](https://github.com/zeikar/iki), revisión `48c11c7`. Ember es también el cuerpo de Iris · Luna anime | Zeikar | [MIT](licencias/MIT-iki.txt) | `personajes/ember/` y las otras siete carpetas, `personajes/luna-anime/` |
| [React](https://github.com/facebook/react) 19.3.1 | Meta y colaboradores | MIT | `estudio/langcore-app/` |
| [Lucide](https://github.com/lucide-icons/lucide) 0.577.0, iconos | Eric Fennis y colaboradores | ISC | `estudio/langcore-app/` |
| [Mediabunny](https://github.com/Vanilagy/mediabunny) 1.66.8 | Vanilagy | MPL-2.0 | `estudio/langcore-app/` |
| [MediaPipe](https://github.com/google-ai-edge/mediapipe) tasks-vision 0.10.35 y modelo de caras | Google | [Apache-2.0](licencias/Apache-2.0.txt) | `estudio/vivo/mediapipe/`, `estudio/langcore-app/mediapipe/` |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 | Kazuhiko Arase | [MIT](licencias/MIT-qrcode-generator.txt) | `estudio/nix/qrcode.js` |

La ventana de LangCore se reconstruye con [compilar-langcore.mjs](herramientas/compilar-langcore.mjs), que contiene los cambios hechos para Órbita, y el código original de la revisión indicada.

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
- veadotube, PNGTube Remix, AIRI y obs-web, como ideas para el mando y la app.

## Arte de los personajes

Luma, Iris · Mariposa, Iris · Luz de luna e Iris · Luna anime pertenecen al proyecto de Iris. [Luna anime](personajes/luna-anime/README.md) usa la cara de Luma y el cuerpo de Ember, de Zeikar (MIT), recoloreados; el resto se dibujó con código. Sus ilustraciones y el fondo Radio lunar se generaron con ImageGen; la procedencia y las instrucciones usadas están en la ficha de cada personaje: [Luma](personajes/luma/README.md), [Mariposa](personajes/iris/README.md) y [Luz de luna](personajes/iris-luna/README.md). Las prendas vectoriales de Luma las dibujó Claude.

No se incluye ningún personaje de LangCore ni de lily-live2d.

## Antes de hacer público este repositorio

- El motor AGPL-3.0 obliga a ofrecer el código de Órbita con esa misma licencia. Todavía no se ha añadido una licencia general, porque el repositorio es privado.
- El arte puede llevar condiciones distintas a las del código: Iris debe elegirlas.
- Falta confirmar el origen de los cuatro iconos del menú que vienen de Mi Mundo Nix ([nota](estudio/nix/LICENCIAS.txt)).
- Completar los textos de licencia de React, Lucide, Mediabunny y holo-card-3d junto a `estudio/langcore-app/`.
