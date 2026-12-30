# Motor del modo Vivo

| Archivo | Qué es | Licencia y origen |
|---|---|---|
| `motor-live2d.mjs` | banana-live2d-player 0.18.0, el motor de LangCore Live2D Studio, sin modificar y unido en un solo archivo con @mediapipe/tasks-vision 0.10.35 | Motor: **AGPL-3.0-only**, [texto](AGPL-3.0.txt), código en https://github.com/Misakago/langcore-live2d-studio y https://www.npmjs.com/package/banana-live2d-player. MediaPipe: Apache-2.0, https://www.npmjs.com/package/@mediapipe/tasks-vision |
| `cara-iphone.mjs` | `IPhoneVtsTracker` del mismo paquete banana-live2d-player 0.18.0, sin modificar | **AGPL-3.0-only** |
| `mediapipe/vision_wasm_internal.*` | Detector de caras de Google, copiado de @mediapipe/tasks-vision 0.10.35 | Apache-2.0 |
| `mediapipe/face_landmarker.task` | Modelo de caras de MediaPipe, copiado de LangCore (revisión 4016a01) | Apache-2.0 |

**Si algún día publicas o repartes Órbita** con este motor, tendrás que ofrecer también el código fuente completo de Órbita bajo la misma licencia. El uso privado no obliga a nada. No se copió ningún personaje de LangCore: sus licencias no lo permiten.

Todo se carga desde esta carpeta; no se descarga nada al usarlo.

Para reconstruirlo: `npm i banana-live2d-player@0.18.0 @mediapipe/tasks-vision@0.10.35 esbuild@0.28.2`, un archivo `entrada.js` con

```js
export {createPlayer, EXPRESSION_PRESETS, VOWEL_PRESETS} from 'banana-live2d-player';
export {buildVisemeTimelineSync} from 'banana-live2d-player/lipsync';
export {WebcamFaceTracker} from 'banana-live2d-player/tracking/webcam';
```

y `npx esbuild entrada.js --bundle --format=esm --minify --target=chrome111 --charset=utf8 --outfile=motor-live2d.mjs`. `cara-iphone.mjs` sale igual desde `export {IPhoneVtsTracker} from 'banana-live2d-player/tracking';`, con `--external:@mediapipe/tasks-vision`.
