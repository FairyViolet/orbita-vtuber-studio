// Ejecuta en Blender las piezas de un personaje 3D y deja el .glb, el .blend y las fotos de revisión.
// node herramientas/esculpir.mjs <carpeta con ficha.json y piezas/> --salida entrada/nombre.glb [--arte entrada/frente.png] [--solo 02,07] [--sin-foto]
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {RAIZ} from './vestuario.mjs';
import {blender} from './render.mjs';

const [carpeta, ...resto] = process.argv.slice(2), exe = blender();
if (!carpeta || !resto.includes('--salida')) { console.log('Uso: node herramientas/esculpir.mjs personajes-3d/nix --salida entrada/nix.glb --arte entrada/nix-frente.png'); process.exit(1); }
if (!exe) { console.error('No encuentro Blender. Instálalo o indica su ruta en la variable ORBITA_BLENDER.'); process.exit(1); }
const dir = path.resolve(carpeta), montar = path.join(RAIZ, 'plantillas', 'personaje-3d', 'montar.py');
if (!fs.existsSync(path.join(dir, 'ficha.json'))) { console.error('Falta ficha.json en ' + carpeta); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(resto[resto.indexOf('--salida') + 1])), {recursive: true});
const r = spawnSync(exe, ['--background', '--factory-startup', '--python-exit-code', '1', '--python', montar, '--', '--carpeta', dir, ...resto], {encoding: 'utf8', timeout: 600000, maxBuffer: 5e7, windowsHide: true});
const texto = (r.stdout ?? '') + (r.stderr ?? '');
console.log(texto.split(/\r?\n/).filter(l => /^(PIEZA|MODELO|VISTAS|COMPARACION|PARECIDO|  (cabeza|torso|piernas):)/.test(l)).join('\n'));
if (r.status) { console.error(r.error?.message ?? texto.split(/\r?\n/).filter(l => l.trim()).slice(-14).join('\n')); process.exit(1); }
