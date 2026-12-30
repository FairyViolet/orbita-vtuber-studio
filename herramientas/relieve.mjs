// Guarda el relieve del Taller 3D junto al personaje para usarlo en directo. Conserva el anterior en historial/.
import fs from 'node:fs';
import path from 'node:path';
import {RAIZ, personajes} from './vestuario.mjs';
import {validarAlturas, validarAcabado} from './render.mjs';
import {avisarRelieve} from './mando.mjs';

const RANGOS = {prof: [0, 150], luz: [-90, 90], potencia: [0, 180], borde: [0, 200], suavidad: [10, 100]};
export function guardarRelieve(d) {
  if (!personajes().includes(d.personaje)) throw new Error('Elige un personaje guardado para llevarlo al directo.');
  if (!['estudio', 'luna', 'atardecer'].includes(d.estilo)) throw new Error('Estilo no válido.');
  const r = {estilo: d.estilo, acabado: validarAcabado(d.acabado)};
  for (const [k, [a, b]] of Object.entries(RANGOS)) {
    if (!Number.isFinite(d[k]) || d[k] < a || d[k] > b) throw new Error('Valor incorrecto de ' + k);
    r[k] = d[k];
  }
  r.alturas = validarAlturas(d.alturas).toString('base64');
  const dir = path.join(RAIZ, 'personajes', d.personaje), f = path.join(dir, 'relieve.js'), tmp = f + '.' + process.pid + '.tmp';
  if (fs.existsSync(f)) {
    fs.mkdirSync(path.join(dir, 'historial'), {recursive: true});
    fs.copyFileSync(f, path.join(dir, 'historial', `relieve-${Date.now()}.js`));
  }
  fs.writeFileSync(tmp, `(globalThis.relieves ??= {})[${JSON.stringify(d.personaje)}] = ${JSON.stringify(r)};\n`);
  fs.renameSync(tmp, f);
  avisarRelieve();
  return {guardado: true};
}
