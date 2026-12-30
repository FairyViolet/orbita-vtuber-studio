# Visor 3D: procedencia

`three-vrm.mjs` reúne [three.js](https://github.com/mrdoob/three.js) 0.188.0 ([MIT](../../licencias/MIT-three.txt)) y [@pixiv/three-vrm](https://github.com/pixiv/three-vrm) 3.7.0 ([MIT](../../licencias/MIT-three-vrm.txt)), sin modificar. No descarga nada al usarlo.

Para rehacerlo, en una carpeta aparte: `npm i three@0.188.0 @pixiv/three-vrm@3.7.0 esbuild`, copia [entrada.js](entrada.js) y ejecuta `npx esbuild entrada.js --bundle --format=esm --minify --legal-comments=eof --outfile=three-vrm.mjs`.
