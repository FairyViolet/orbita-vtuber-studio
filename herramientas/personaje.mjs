// Sube personajes a Órbita: un modelo 3D (.glb o .vrm) o un paquete de capas PNG (.zip o carpeta).
// Lo usan la app, el MCP y la terminal: node herramientas/personaje.mjs revisar|subir|version …
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {aplicar, crearPersonaje, nuevoModelo, guardarInicial, operar, leer, leerDelProyecto, RAIZ} from './vestuario.mjs';
import {fotografiar} from './captura.mjs';
import {revisarModelo} from '../estudio/modelo-datos.mjs';
import {faltaPara} from '../estudio/vivo-armado.mjs';

const TOPE = 400e6, FICHA = 'personaje.json';
const limpiar = r => { const p = r.replace(/\\/g, '/'); if (/^\/|^[a-z]:|(^|\/)\.\.(\/|$)|\0/i.test(p)) throw new Error('El paquete contiene una ruta no permitida: ' + r.slice(0, 80)); return p; };
export function leerZip(b) {
  let f = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (b.readUInt32LE(i) === 0x06054b50) { f = i; break; }
  if (f < 0) throw new Error('El .zip está dañado o incompleto.');
  const r = new Map(); let p = b.readUInt32LE(f + 16), total = 0;
  for (let n = b.readUInt16LE(f + 10); n > 0; n--) {
    if (p + 46 > b.length || b.readUInt32LE(p) !== 0x02014b50) throw new Error('El .zip está dañado.');
    const marcas = b.readUInt16LE(p + 8), metodo = b.readUInt16LE(p + 10), dentro = b.readUInt32LE(p + 20), fuera = b.readUInt32LE(p + 24), ln = b.readUInt16LE(p + 28), sitio = b.readUInt32LE(p + 42);
    const nombre = limpiar(b.toString('utf8', p + 46, p + 46 + ln)); p += 46 + ln + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
    if (nombre.endsWith('/') || /(^|\/)(__MACOSX|\.[^/]*)(\/|$)/.test(nombre)) continue;
    if (marcas & 1) throw new Error('El .zip tiene contraseña. Vuelve a crearlo sin ella.');
    if (![0, 8].includes(metodo)) throw new Error('El .zip usa una compresión que no conozco. Créalo con «Comprimir en archivo ZIP» de Windows.');
    if ((total += fuera) > TOPE || r.size > 1000) throw new Error('El paquete es demasiado grande.');
    if (sitio + 30 > b.length) throw new Error('El .zip está dañado.');
    const ini = sitio + 30 + b.readUInt16LE(sitio + 26) + b.readUInt16LE(sitio + 28), d = b.subarray(ini, ini + dentro);
    try { r.set(nombre, metodo ? zlib.inflateRawSync(d, {maxOutputLength: Math.max(1, fuera)}) : d); } catch { throw new Error('No puedo abrir ' + nombre + ' dentro del .zip.'); }
  }
  return r;
}
function leerCarpeta(raiz) {
  const r = new Map(); let total = 0;
  for (const f of fs.readdirSync(raiz, {recursive: true, withFileTypes: true})) if (f.isFile() && !f.name.startsWith('.')) {
    const t = path.join(f.parentPath, f.name); if ((total += fs.statSync(t).size) > TOPE) throw new Error('La carpeta es demasiado grande.');
    r.set(path.relative(raiz, t).split(path.sep).join('/'), fs.readFileSync(t));
  }
  return r;
}
function abrirPaquete(archivos) {
  const f = [...archivos.keys()].filter(n => n.split('/').pop() === FICHA).sort((a, b) => a.length - b.length)[0];
  if (!f) {
    const modelos = [...archivos.keys()].filter(n => /\.(glb|vrm)$/i.test(n));
    if (modelos.length === 1) return {ficha: {tipo: '3d', modelo: modelos[0]}, base: '', archivos};
    throw new Error(`Falta ${FICHA}, la lista que dice qué es cada dibujo. Pide a Codex que la cree siguiendo docs/CREAR-PERSONAJE.md.`);
  }
  let ficha; try { ficha = JSON.parse(archivos.get(f).toString('utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new Error(`${FICHA} tiene un error de escritura: ${e.message}`); }
  return {ficha, base: f.slice(0, -FICHA.length), archivos};
}
const texto = (v, n = 300) => typeof v === 'string' ? v.trim().slice(0, n) : '';
const medidaPng = b => b?.length > 33 && b.readUInt32BE(0) === 0x89504e47 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;

// Devuelve siempre lo mismo: {tipo, errores, faltan, avisos, …}. Con errores no se puede subir; lo que falta solo limita el movimiento.
export function revisar(datos, nombre = '') {
  if (datos instanceof Map || /\.zip$/i.test(nombre)) {
    const {ficha, base, archivos} = abrirPaquete(datos instanceof Map ? datos : leerZip(datos));
    const meta = {nombre: texto(ficha.nombre, 60), procedencia: [texto(ficha.autoria), texto(ficha.permiso)].filter(Boolean).join(' · ')};
    if (ficha.tipo === '3d') {
      const m = archivos.get(base + limpiar(texto(ficha.modelo))) ?? archivos.get(texto(ficha.modelo));
      if (!m) throw new Error(`${FICHA} habla de «${texto(ficha.modelo)}», pero ese archivo no está en el paquete.`);
      return {tipo: '3d', ...meta, ...revisarModelo(m), modelo: m, vrm: /\.vrm$/i.test(ficha.modelo)};
    }
    return {tipo: 'capas', ...meta, ...revisarCapas(ficha, base, archivos)};
  }
  return {tipo: '3d', nombre: '', procedencia: '', ...revisarModelo(datos), modelo: datos, vrm: /\.vrm$/i.test(nombre)};
}
function revisarCapas(ficha, base, archivos) {
  const errores = [], avisos = [], lista = Array.isArray(ficha.capas) ? ficha.capas : [];
  if (!lista.length) return {errores: [`${FICHA} no tiene la lista «capas».`], faltan: [], avisos};
  if (lista.length > 120) return {errores: ['Tiene más de 120 capas. Junta las más pequeñas.'], faltan: [], avisos};
  const medidas = lista.map(c => medidaPng(archivos.get(base + texto(c?.archivo))));
  const lienzo = Array.isArray(ficha.lienzo) ? ficha.lienzo.map(Number) : medidas.find(Boolean);
  if (!lienzo || lienzo.length !== 2 || !lienzo.every(n => Number.isInteger(n) && n >= 64 && n <= 8192)) return {errores: ['«lienzo» debe indicar ancho y alto en píxeles, por ejemplo [1254, 1254].'], faltan: [], avisos};
  const v = {capas: {}, prendas: {}, puesto: [], conjuntos: {}, piezas: []}, capas = [];
  lista.forEach((c, i) => {
    const archivo = texto(c?.archivo), quien = texto(c?.nombre, 80) || archivo || 'capa ' + (i + 1), b = archivos.get(base + archivo), m = medidas[i];
    if (!b) return errores.push(`Falta el dibujo de «${quien}» (${archivo || 'sin archivo'}).`);
    if (!m) return errores.push(`«${quien}» no es un PNG.`);
    if (m[0] !== lienzo[0] || m[1] !== lienzo[1]) if (![c.x, c.y, c.ancho].every(Number.isFinite)) return errores.push(`«${quien}» mide ${m.join(' × ')} y el lienzo ${lienzo.join(' × ')}. Usa el lienzo entero o indica x, y y ancho.`);
    const {nombre: _, archivo: __, ...resto} = c; capas.push({...resto, nombre: quien, base64: b, procedencia: texto(c.procedencia) || [texto(ficha.autoria), texto(ficha.permiso)].filter(Boolean).join(' · ')});
    v.piezas.push({grupo: c.grupo, estado: c.estado ?? 'siempre'});
  });
  const consecuencia = {'la cara': 'pon el óvalo en grupo «Rostro»', 'los ojos abiertos': 'grupo «Ojos», estado «abiertos»', 'los ojos cerrados': 'grupo «Ojos», estado «cerrados»', 'la boca cerrada': 'grupo «Boca», estado «silencio»', 'la boca abierta': 'grupo «Boca», estado «hablando»'};
  const faltan = faltaPara(v).map(x => `Falta ${x} en una capa separada: ${consecuencia[x]}. Sin ella no funciona el modo Vivo.`);
  return {errores, faltan, avisos, capas, lienzo};
}
const publico = ({modelo, capas, vrm, ...r}) => ({...r, piezas: r.datos?.piezas.length ?? capas?.length ?? 0});

export async function subir(datos, archivo, {nombre, procedencia} = {}) {
  const r = revisar(datos, archivo);
  if (r.errores.length) throw new Error(r.errores.slice(0, 6).join('\n'));
  const llamarse = texto(nombre, 60) || r.nombre || texto(archivo.split(/[\\/]/).pop().replace(/\.[^.]+$/, ''), 60) || 'Personaje nuevo';
  const origen = texto(procedencia) || r.procedencia || r.permiso || 'Sin anotar';
  const hecho = await crearPersonaje(llamarse, r.lienzo ?? [64, 64], async id => {
    if (r.tipo === '3d') guardarInicial(id, {modelo: {...nuevoModelo(id, r.modelo, r.vrm).modelo, procedencia: origen}});
    else {
      const v = {version: 1, capas: {}, aspecto: {}, prendas: {}, puesto: [], conjuntos: {}, ocultarBase: true, piezas: []};
      for (const c of r.capas) try { operar(v, 'agregar-capa', {...c, base64: c.base64.toString('base64')}, id); } catch (e) { throw new Error(`«${c.nombre}»: ${e.message}`); }
      guardarInicial(id, v);
    }
    await fotografiar(id);
    return {};
  });
  return {...hecho, informe: publico(r)};
}
// Versión nueva del mismo personaje 3D. La anterior se conserva y se recupera con Deshacer.
export async function version(id, datos, archivo) {
  if (!leer(id).modelo) throw new Error('Solo los personajes 3D cambian de modelo. En los de capas, usa «Reemplazar imagen» en cada una.');
  const r = revisar(datos, archivo);
  if (r.tipo !== '3d') throw new Error('Ese paquete es de capas 2D. Súbelo como personaje nuevo.');
  if (r.errores.length) throw new Error(r.errores.join('\n'));
  const antes = Object.keys(leer(id).modelo.piezas), h = aplicar(id, 'modelo-version', {datos: r.modelo, archivo: r.vrm ? 'x.vrm' : 'x.glb'});
  const perdidas = antes.filter(p => !Object.hasOwn(h.vestuario.modelo.piezas, p));
  // Si el navegador no logra abrirlo, se vuelve a la versión que funcionaba.
  try { await fotografiar(id); } catch (e) { aplicar(id, 'deshacer'); throw e; }
  return {personaje: id, vestuario: leer(id), informe: publico(r), avisos: perdidas.length ? ['Perdieron sus retoques, porque ya no existen con ese nombre: ' + perdidas.join(', ') + '.'] : []};
}
// Las IA y la terminal indican una ruta del proyecto. Una carpeta vale igual que un .zip.
export function desdeRuta(ruta) {
  const f = path.resolve(RAIZ, ruta), rel = path.relative(RAIZ, f);
  if (!rel.startsWith('..') && !path.isAbsolute(rel) && fs.existsSync(f) && fs.statSync(fs.realpathSync(f)).isDirectory() && !path.relative(fs.realpathSync(RAIZ), fs.realpathSync(f)).startsWith('..')) return leerCarpeta(f);
  return leerDelProyecto(ruta, /\.(glb|vrm|zip)$/i, 200e6);
}
export const informar = r => [...r.errores.map(t => '✗ ' + t), ...r.faltan.map(t => '○ ' + t), ...r.avisos.map(t => '· ' + t)].join('\n') || '✓ Trae todo lo que Órbita necesita.';

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const [, , orden, ...a] = process.argv, opcion = n => { const i = a.indexOf('--' + n); return i < 0 ? undefined : a.splice(i, 2)[1]; }, nombre = opcion('nombre'), procedencia = opcion('procedencia');
  try {
    if (orden === 'revisar' && a[0]) { const r = revisar(desdeRuta(a[0]), a[0]); console.log(`${r.tipo === '3d' ? 'Modelo 3D' : 'Capas 2D'}, ${publico(r).piezas} piezas.\n${informar(r)}`); if (r.errores.length) process.exitCode = 1; }
    else if (orden === 'subir' && a[0]) { const r = await subir(desdeRuta(a[0]), a[0], {nombre, procedencia}); console.log(`Listo: ${r.nombre} (personajes/${r.personaje}).\n${informar(r.informe)}`); }
    else if (orden === 'version' && a[1]) { const r = await version(a[0], desdeRuta(a[1]), a[1]); console.log(['Versión nueva guardada.', ...r.avisos, informar(r.informe)].join('\n')); }
    else console.log('Uso:\n  node herramientas/personaje.mjs revisar entrada/mi-personaje.glb\n  node herramientas/personaje.mjs subir entrada/mi-personaje.glb --nombre "Nix" --procedencia "Diseño propio"\n  node herramientas/personaje.mjs version nix entrada/nix-v2.glb\nVale un .glb, un .vrm, un .zip o una carpeta con personaje.json.');
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
