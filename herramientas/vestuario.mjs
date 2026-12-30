// Única puerta para cambiar el vestuario. La usan el editor (servidor.mjs) y las IA (orbita-mcp.mjs).
// Cada cambio guarda antes una copia en personajes/<id>/historial/, de modo que siempre se puede deshacer.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {revisarModelo} from '../estudio/modelo-datos.mjs';

export const RAIZ = path.resolve(process.env.ORBITA_RAIZ ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
// Distingue esta carpeta de otras copias de Órbita abiertas a la vez, sin revelar su ruta.
export const PROYECTO = createHash('sha256').update(RAIZ.toLowerCase()).digest('hex').slice(0, 16);
export const ZONAS = {
  detras: 'Detrás del personaje',
  torso: 'Torso',
  cuello: 'Cuello (delante de la ropa, detrás del pelo)',
  cara: 'Cara',
  cabeza: 'Cabeza (delante de todo)',
};
const LIMITES = {x: [-2000, 4000], y: [-2000, 4000], ancho: [10, 4000], giro: [-360, 360], opacidad: [0, 1], tono: [-360, 360], saturacion: [0, 4], brillo: [0, 3]};
const COLOR = ['tono', 'saturacion', 'brillo'];
const COPIAS = 60;
const carpeta = id => path.join(RAIZ, 'personajes', id);
const espera = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function identificador(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}
export function personajes() {
  return fs.readdirSync(path.join(RAIZ, 'personajes'), {withFileTypes: true})
    .filter(d => d.isDirectory() && fs.existsSync(path.join(carpeta(d.name), 'png', 'reposo.png'))).map(d => d.name);
}
function comprobar(id) {
  const lista = personajes();
  if (!lista.includes(id)) throw new Error(`No existe el personaje "${id}". Disponibles: ${lista.join(', ')}.`);
}
function interpretar(texto) {
  const m = texto.match(/\]\s*=\s*(\{[\s\S]*\})\s*;\s*$/);
  if (!m) throw new Error('vestuario.js no tiene el formato esperado. Usa deshacer o recupera una copia de historial/.');
  return JSON.parse(m[1]);
}
export function leer(id) {
  comprobar(id);
  const f = path.join(carpeta(id), 'vestuario.js');
  const v = fs.existsSync(f) ? interpretar(fs.readFileSync(f, 'utf8')) : {};
  return {version: 1, capas: {}, aspecto: {}, prendas: {}, puesto: [], conjuntos: {}, ...v};
}
function escribir(id, v) {
  const f = path.join(carpeta(id), 'vestuario.js'), tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `(globalThis.vestuarios ??= {})[${JSON.stringify(id)}] = ${JSON.stringify(v, null, 2)};\n`);
  // En Windows, el antivirus o el navegador pueden retener el archivo un instante.
  for (let i = 0; ; i++) {
    try { fs.renameSync(tmp, f); return; }
    catch (e) { if (i >= 20) { fs.rmSync(tmp, {force: true}); throw e; } espera(25); }
  }
}
function copias(id) {
  const d = path.join(carpeta(id), 'historial');
  return fs.existsSync(d) ? fs.readdirSync(d).filter(n => /^\d+\.js$/.test(n)).sort() : [];
}
function archivar(id) {
  const d = path.join(carpeta(id), 'historial'), f = path.join(carpeta(id), 'vestuario.js');
  if (!fs.existsSync(f)) return;
  fs.mkdirSync(d, {recursive: true});
  const lista = copias(id);
  const n = Math.max(Date.now(), Number(lista.at(-1)?.slice(0, -3) ?? 0) + 1);
  fs.copyFileSync(f, path.join(d, n + '.js'));
  for (const viejo of lista.slice(0, Math.max(0, lista.length + 1 - COPIAS))) fs.rmSync(path.join(d, viejo), {force: true});
}
// Turno entre procesos: el estudio y una IA pueden cambiar cosas a la vez sin pisarse.
function conTurno(id, tarea) {
  const cerrojo = path.join(carpeta(id), '.editando');
  for (let i = 0; ; i++) {
    try { fs.mkdirSync(cerrojo); break; }
    catch (e) {
      if (!['EEXIST', 'EPERM', 'EACCES'].includes(e.code)) throw e;
      let edad = 0; try { edad = Date.now() - fs.statSync(cerrojo).mtimeMs; } catch {}
      if (edad > 10000) { try { fs.rmdirSync(cerrojo); } catch {} }
      if (i > 200) throw new Error('Otro proceso está editando este personaje. Inténtalo de nuevo.');
      espera(25);
    }
  }
  try { return tarea(); } finally { try { fs.rmdirSync(cerrojo); } catch {} }
}
function numeros(origen, claves) {
  const r = {};
  for (const k of claves) if (origen[k] !== undefined && origen[k] !== null && origen[k] !== '') {
    const n = Number(origen[k]), [a, b] = LIMITES[k];
    if (!Number.isFinite(n)) throw new Error(`${k} debe ser un número.`);
    r[k] = Math.round(Math.min(b, Math.max(a, n)) * 1000) / 1000;
  }
  return r;
}
function prendaDe(v, p) {
  if (!Object.hasOwn(v.prendas, p ?? '')) throw new Error(`No existe la prenda "${p}". Disponibles: ${Object.keys(v.prendas).join(', ') || 'ninguna'}.`);
  return v.prendas[p];
}
function zonaValida(z) {
  if (!Object.hasOwn(ZONAS, z ?? '')) throw new Error(`Zona no válida. Usa una de estas: ${Object.keys(ZONAS).join(', ')}.`);
  return z;
}
function ponerse(v, p, encima) {
  const zona = prendaDe(v, p).zona;
  v.puesto = v.puesto.filter(q => q !== p && (encima || zona !== 'torso' || v.prendas[q]?.zona !== 'torso'));
  v.puesto.push(p);
}
function prepararSvg(texto) {
  let s = String(texto).replace(/^\uFEFF/, '').trim();
  const abre = s.match(/<svg\b[^>]*>/i);
  if (!abre || !/<\/svg>\s*$/i.test(s)) throw new Error('El dibujo debe ser un documento <svg> completo.');
  if (/<script|<foreignObject|\son\w+\s*=|(?:href|src)\s*=\s*["'](?!\s*(?:#|data:image\/))|url\((?!["'\s]*#)|@import/i.test(s))
    throw new Error('El SVG debe ser autónomo: sin scripts, foreignObject ni enlaces externos.');
  let etiqueta = abre[0];
  const vb = etiqueta.match(/viewBox\s*=\s*["']\s*([^"']+)["']/i)?.[1].trim().split(/[\s,]+/).map(Number);
  if (vb?.length !== 4 || !vb.every(Number.isFinite) || vb[2] <= 0 || vb[3] <= 0) throw new Error('El SVG necesita viewBox="x y ancho alto".');
  etiqueta = etiqueta.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '');
  if (!/\sxmlns\s*=/.test(etiqueta)) etiqueta = etiqueta.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  etiqueta = etiqueta.replace(/\s*\/?>$/, ` width="${vb[2]}" height="${vb[3]}">`);
  return {ext: 'svg', datos: Buffer.from(s.slice(s.indexOf(abre[0])).replace(abre[0], () => etiqueta)), sitio: {x: vb[0] + vb[2] / 2, y: vb[1] + vb[3] / 2, ancho: vb[2]}, avisos: []};
}
function prepararPng(b) {
  if (b.length < 33 || b.readUInt32BE(0) !== 0x89504e47) throw new Error('La imagen debe ser PNG o SVG. Convierte otros formatos a PNG con fondo transparente.');
  const ancho = b.readUInt32BE(16), alto = b.readUInt32BE(20), tipo = b[25];
  const transparente = tipo === 4 || tipo === 6 || b.includes('tRNS');
  // Si mide lo mismo que el lienzo del personaje, se entiende que ya viene colocada.
  return {ext: 'png', datos: b, medidas: [ancho, alto], avisos: transparente ? [] : ['El PNG no tiene transparencia: se verá un rectángulo. Quita el fondo antes de usarlo.']};
}
function dentro(base, f) { const r = path.relative(base, f); return r && !r.startsWith('..') && !path.isAbsolute(r); }
function prepararImagen(a) {
  if (a.svg) return prepararSvg(a.svg);
  let b;
  if (a.base64) b = Buffer.from(String(a.base64).replace(/^data:[^,]*,/, ''), 'base64');
  else if (a.archivo) {
    // Solo se leen imágenes del proyecto o las que Codex acaba de generar.
    const codex = path.join(process.env.CODEX_HOME ?? path.join(os.homedir(), '.codex'), 'generated_images');
    let f; try { f = fs.realpathSync(path.resolve(RAIZ, a.archivo)); } catch { throw new Error(`No encuentro el archivo ${a.archivo}.`); }
    const permitidas = [RAIZ, codex].filter(p => fs.existsSync(p)).map(p => fs.realpathSync(p));
    if (!permitidas.some(p => dentro(p, f))) throw new Error('Copia primero la imagen a la carpeta entrada/ del proyecto.');
    if (!/\.(png|svg)$/i.test(f)) throw new Error('La imagen debe ser PNG o SVG.');
    b = fs.readFileSync(f);
  } else throw new Error('Falta el dibujo: indica svg, archivo o base64.');
  if (b.length > 25e6) throw new Error('La imagen supera 25 MB.');
  return /^(\uFEFF)?\s*</.test(b.subarray(0, 200).toString('utf8')) ? prepararSvg(b.toString('utf8')) : prepararPng(b);
}
function guardarImagen(id, nombre, img, directorio = 'ropa') {
  const d = path.join(carpeta(id), directorio);
  fs.mkdirSync(d, {recursive: true});
  for (let n = 1; ; n++) {
    const archivo = `${nombre}${n > 1 ? '-v' + n : ''}.${img.ext}`;
    try { fs.writeFileSync(path.join(d, archivo), img.datos, {flag: 'wx'}); return directorio + '/' + archivo; }
    catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
}
function lienzoDe(id) {
  const b = Buffer.alloc(24), f = fs.openSync(path.join(carpeta(id), 'png', 'reposo.png'), 'r');
  try { fs.readSync(f, b, 0, 24, 0); } finally { fs.closeSync(f); }
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
function colocar(id, zona, img) {
  if (img.sitio) return img.sitio;
  const [W, H] = lienzoDe(id), [w, h] = img.medidas;
  if (w === W && h === H) return {x: W / 2, y: H / 2, ancho: W};
  const [y, ancho] = {detras: [.4, .95], torso: [.86, .95], cuello: [.75, .42], cara: [.42, .36], cabeza: [.1, .45]}[zona];
  return {x: W / 2, y: Math.round(H * y), ancho: Math.round(W * ancho)};
}

// El orden en disco va del fondo hacia el espectador. Los planos intercalan la ropa clásica.
export const PLANOS = ['fondo','cuerpo','rostro','frente'];
export const GRUPOS = ['Cabello','Rostro','Ojos','Cejas','Boca','Maquillaje','Cuerpo','Ropa','Accesorios','Efectos'];
export const ESTADOS = ['siempre','abiertos','cerrados','silencio','hablando','reposo','habla','parpadeo','ambos'];
function buscarCapa(v, id) {
  const p = v.piezas?.find(x => x.id === id);
  if (!p) throw new Error('No se encuentra esa capa.');
  return p;
}
function editarCapa(p,a) {
  for(const [campo, opciones] of Object.entries({grupo:GRUPOS,plano:PLANOS,estado:ESTADOS})) {
    if(a[campo] === undefined) continue;
    if(!opciones.includes(a[campo])) throw new Error('Valor incorrecto para ' + campo);
    p[campo] = a[campo];
  }
  if(a.nombre !== undefined) {
    const nombre = String(a.nombre).trim().slice(0,80);
    if(!nombre) throw new Error('Ponle un nombre a la capa.');
    p.nombre = nombre;
  }
  if(typeof a.visible === 'boolean') p.visible = a.visible;
  Object.assign(p,numeros(a,Object.keys(LIMITES)));
}
function ordenar(v) {
  v.piezas.sort((a,b)=>PLANOS.indexOf(a.plano)-PLANOS.indexOf(b.plano));
}
function incorporar(id,p,a) {
  const img = prepararImagen(a);
  if(img.medidas?.some(n=>!n || n>8192)) throw new Error('Cada lado del PNG debe medir entre 1 y 8192 píxeles.');
  const [w,h] = lienzoDe(id);
  const sitio = img.sitio ?? {x:w/2, y:h/2, ancho:Math.min(w,img.medidas[0])};
  if(!p.archivo) Object.assign(p,sitio,numeros(a,Object.keys(LIMITES)));
  p.archivo = guardarImagen(id,p.id,img,'capas');
  p.procedencia = String(a.procedencia || 'Sin anotar').slice(0,300);
  return {capa:p.id,avisos:img.avisos};
}
// ── Personajes 3D ──
// El modelo vive en modelo/ y nunca se sobrescribe: cada versión nueva es otro archivo. Aquí solo se guardan los retoques.
export const HUESOS_ACCESORIO = {cabeza: 'Cabeza', cuello: 'Cuello', pecho: 'Pecho', cadera: 'Cadera', manoI: 'Mano izquierda del personaje', manoD: 'Mano derecha del personaje', cuerpo: 'Suelto, sin seguir a ningún hueso'};
const LUCES = ['estudio', 'luna', 'atardecer'], ACABADOS = ['original', 'dibujo'];
const LIMITES_3D = {x: [-150, 150], y: [-150, 150], z: [-150, 150], giroX: [-360, 360], giroY: [-360, 360], giroZ: [-360, 360], tamano: [.2, 200]};
function modeloDe(v) {
  if (!v.modelo) throw new Error('Este personaje no es un modelo 3D. Usa las herramientas de capas.');
  return v.modelo;
}
function retocar(p, a) {
  if (typeof a.visible === 'boolean') p.visible = a.visible;
  if (a.color === null || a.color === '') delete p.color;
  else if (a.color !== undefined) { if (!/^#[0-9a-f]{6}$/i.test(a.color)) throw new Error('El color debe tener la forma #rrggbb.'); p.color = a.color.toLowerCase(); }
  Object.assign(p, numeros(a, COLOR));
}
function numeros3D(a) {
  const r = {};
  for (const [k, [min, max]] of Object.entries(LIMITES_3D)) if (a[k] !== undefined && a[k] !== null && a[k] !== '') {
    const n = Number(a[k]); if (!Number.isFinite(n)) throw new Error(`${k} debe ser un número.`);
    r[k] = Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
  }
  return r;
}
// Lee un archivo que indica una IA o la línea de comandos: solo del proyecto.
export function leerDelProyecto(archivo, tipos, limite = 200e6) {
  let f; try { f = fs.realpathSync(path.resolve(RAIZ, archivo)); } catch { throw new Error(`No encuentro el archivo ${archivo}.`); }
  if (!dentro(fs.realpathSync(RAIZ), f)) throw new Error('Copia primero el archivo a la carpeta entrada/ del proyecto.');
  if (!tipos.test(f)) throw new Error('Ese tipo de archivo no sirve aquí.');
  if (fs.statSync(f).size > limite) throw new Error(`El archivo supera ${Math.round(limite / 1e6)} MB.`);
  return fs.readFileSync(f);
}
export function nuevoModelo(id, datos, vrm, anterior = {}) {
  const r = revisarModelo(datos);
  if (r.errores.length) throw new Error(r.errores.join(' '));
  const archivo = guardarImagen(id, 'cuerpo', {ext: vrm ? 'vrm' : 'glb', datos}, 'modelo');
  const suyas = new Set(r.datos.piezas.map(p => p.id));
  // Los retoques se conservan en las piezas que mantienen su nombre.
  const piezas = Object.fromEntries(Object.entries(anterior.piezas ?? {}).filter(([k]) => suyas.has(k)));
  const {encuadre, foto, ...resto} = anterior;
  return {informe: r, modelo: {luz: 'estudio', acabado: 'original', accesorios: [], ...resto, archivo, datos: {...r.datos, faltan: r.faltan, avisos: r.avisos}, piezas}};
}
// La captura anota dónde quedan ojos y boca, y una marca para no enseñar fotos viejas. No es un cambio de Iris: no ocupa sitio en el historial.
export function anotarFoto(id, encuadre) {
  return conTurno(id, () => { const v = leer(id); if (!v.modelo) return; v.modelo.encuadre = encuadre; v.modelo.foto = Date.now(); escribir(id, v); });
}
// Alta de un personaje nuevo. «montar» rellena la carpeta; si algo falla, no queda nada a medias.
export async function crearPersonaje(nombre, lienzo, montar) {
  const limpio = String(nombre ?? '').trim().slice(0, 60), base = identificador(limpio);
  if (!base) throw new Error('Ponle un nombre al personaje, con letras o números.');
  let id = base; for (let n = 2; ; n++) { try { fs.mkdirSync(carpeta(id)); break; } catch (e) { if (e.code !== 'EEXIST') throw e; id = `${base}-${n}`; } }
  try {
    fs.mkdirSync(path.join(carpeta(id), 'png'));
    for (const n of ['reposo', 'habla', 'parpadeo', 'habla-parpadeo']) fs.writeFileSync(path.join(carpeta(id), 'png', n + '.png'), pngVacio(...lienzo));
    const r = await montar(id);
    registrar(id, limpio);
    return {personaje: id, nombre: limpio, ...r};
  } catch (e) { fs.rmSync(carpeta(id), {recursive: true, force: true, maxRetries: 5}); throw e; }
}
export const guardarPng = (id, nombre, datos) => fs.writeFileSync(path.join(carpeta(id), 'png', nombre), datos);
export const guardarInicial = (id, v) => escribir(id, {version: 1, capas: {}, aspecto: {}, prendas: {}, puesto: [], conjuntos: {}, ...v});
export const operar = (v, op, a, id) => OPERACIONES[op](v, a, id);
// Lista de personajes subidos. Quitar uno solo lo saca de la lista: su carpeta y sus archivos se conservan.
function registrar(id, nombre) {
  const f = path.join(RAIZ, 'personajes', 'mis-personajes.js'), t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  const lista = JSON.parse(t.match(/misPersonajes\s*=\s*(\{[\s\S]*\})\s*\);\s*$/)?.[1] ?? '{}');
  if (nombre) lista[id] = nombre;
  else if (Object.hasOwn(lista, id)) delete lista[id];
  else throw new Error('Solo se pueden sacar de la lista los personajes que has subido.');
  fs.writeFileSync(f + '.tmp', `// Personajes subidos desde Órbita. Lo escribe la app; el catálogo de serie está en estudio/catalogo.js.\nObject.assign(personajes, globalThis.misPersonajes = ${JSON.stringify(lista, null, 2)});\n`);
  fs.renameSync(f + '.tmp', f);
}
export function sacarDeLista(id) { registrar(id); return {personaje: id, carpeta: 'personajes/' + id}; }
function pngVacio(w, h) {
  if (![w, h].every(n => Number.isInteger(n) && n >= 64 && n <= 8192)) throw new Error('El lienzo debe medir entre 64 y 8192 píxeles por lado.');
  const trozo = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const c = Buffer.alloc(13); c.writeUInt32BE(w); c.writeUInt32BE(h, 4); c[8] = 8; c[9] = 6;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), trozo('IHDR', c), trozo('IDAT', zlib.deflateSync(Buffer.alloc((w * 4 + 1) * h))), trozo('IEND', Buffer.alloc(0))]);
}
const OPERACIONES = {
  'modelo-pieza'(v, a) {
    const m = modeloDe(v), ids = a.piezas ?? [a.pieza];
    if (!Array.isArray(ids) || !ids.length) throw new Error('Indica qué pieza cambiar.');
    for (const id of ids) {
      if (!m.datos.piezas.some(p => p.id === id)) throw new Error(`No existe la pieza "${id}". Disponibles: ${m.datos.piezas.map(p => p.id).join(', ')}.`);
      const p = Object.hasOwn(m.piezas, id) ? m.piezas[id] : {}; retocar(p, a); m.piezas[id] = p;
    }
  },
  'modelo-original'(v, a) { const m = modeloDe(v); if (a.pieza) delete m.piezas[a.pieza]; else m.piezas = {}; },
  'modelo-aspecto'(v, a) {
    const m = modeloDe(v);
    for (const [k, l] of [['luz', LUCES], ['acabado', ACABADOS]]) if (a[k] !== undefined) { if (!l.includes(a[k])) throw new Error(`${k}: usa ${l.join(', ')}.`); m[k] = a[k]; }
  },
  'modelo-version'(v, a, id) {
    const datos = a.datos ?? leerDelProyecto(a.archivo, /\.(glb|vrm)$/i), {modelo, informe} = nuevoModelo(id, datos, /\.vrm$/i.test(a.archivo ?? ''), modeloDe(v));
    v.modelo = modelo; return {informe, avisos: [...informe.faltan, ...informe.avisos]};
  },
  'agregar-accesorio'(v, a, id) {
    const m = modeloDe(v), base = identificador(a.nombre); if (!base) throw new Error('El accesorio necesita un nombre.');
    if (a.hueso !== undefined && !Object.hasOwn(HUESOS_ACCESORIO, a.hueso)) throw new Error('Elige dónde va: ' + Object.keys(HUESOS_ACCESORIO).join(', ') + '.');
    const datos = a.datos ?? (a.base64 ? Buffer.from(String(a.base64).replace(/^data:[^,]*,/, ''), 'base64') : leerDelProyecto(a.archivo, /\.(glb|png)$/i, 60e6));
    const png = datos.length > 33 && datos.readUInt32BE(0) === 0x89504e47;
    if (!png) { const r = revisarModelo(datos); if (r.errores.length) throw new Error(r.errores.join(' ')); }
    const usados = new Set([m, ...Object.values(v.conjuntos).map(c => c.modelo)].flatMap(x => x?.accesorios ?? []).map(x => x.id));
    let c = base; for (let n = 2; usados.has(c); n++) c = `${base}-${n}`;
    const p = {id: c, nombre: String(a.nombre).slice(0, 80), hueso: a.hueso ?? 'cabeza', archivo: guardarImagen(id, c, {ext: png ? 'png' : 'glb', datos}, 'modelo'), visible: true, x: 0, y: 10, z: 8, tamano: 12, ...numeros3D(a), procedencia: String(a.procedencia || 'Sin anotar').slice(0, 300)};
    retocar(p, a); m.accesorios.push(p); return {accesorio: c};
  },
  'ajustar-accesorio'(v, a) {
    const p = modeloDe(v).accesorios.find(x => x.id === a.accesorio); if (!p) throw new Error('No existe ese accesorio.');
    if (a.hueso !== undefined) { if (!Object.hasOwn(HUESOS_ACCESORIO, a.hueso)) throw new Error('Ese sitio no existe.'); p.hueso = a.hueso; }
    if (a.nombre) p.nombre = String(a.nombre).slice(0, 80);
    Object.assign(p, numeros3D(a)); retocar(p, a);
  },
  'retirar-accesorio'(v, a) { const m = modeloDe(v), i = m.accesorios.findIndex(x => x.id === a.accesorio); if (i < 0) throw new Error('No existe ese accesorio.'); m.accesorios.splice(i, 1); },
  maquillaje(v,a,id) {
    if(id!=='iris') throw Error('Este perfil corresponde a Iris · Mariposa.');
    if(a.original===true){delete v.maquillaje;return}
    if(!['malva','cereza','cobre'].includes(a.paleta)) throw Error('Paleta desconocida.');
    const m={paleta:a.paleta};
    for(const k of ['sombra','delineado','rubor','labios']){
      if(!Number.isInteger(a[k]) || a[k]<0 || a[k]>100) throw Error('Intensidad no válida.');
      m[k]=a[k];
    }
    v.maquillaje=m;
    if(a.quitar===true) for(const p of v.piezas??[]) if(p.grupo==='Maquillaje') p.visible=false;
  },
  'quitar-accesorios'(v) {
    for(const p of v.piezas??[]) if(p.grupo==='Accesorios') p.visible=false;
    v.puesto=v.puesto.filter(id=>v.prendas[id]?.zona==='torso');
  },
  'agregar-capa'(v,a,id) {
    const base = identificador(a.nombre);
    if(!base) throw new Error('La capa necesita un nombre.');
    v.piezas ??= [];
    let clave=base;
    const usadas=new Set([...v.piezas,...Object.values(v.conjuntos).flatMap(c=>c.piezas??[])].map(p=>p.id));
    for(let n=2;usadas.has(clave);n++) clave=base+'-'+n;
    const p={id:clave,grupo:'Accesorios',plano:'frente',estado:'siempre',visible:true};
    editarCapa(p,a);
    const res=incorporar(id,p,a);
    v.piezas.push(p); ordenar(v);
    return res;
  },
  'sustituir-capa'(v,a,id) {return incorporar(id,buscarCapa(v,a.capa),a)},
  'ajustar-capa'(v,a) {
    const p=buscarCapa(v,a.capa);
    editarCapa(p,a); ordenar(v);
    if(a.paso!==undefined) {
      if(![-1,1].includes(a.paso)) throw new Error('Movimiento inválido.');
      const i=v.piezas.indexOf(p);
      let j=i+a.paso;
      if(a.soloGrupo) while(v.piezas[j] && v.piezas[j].grupo!==p.grupo) j+=a.paso;
      const otra=v.piezas[j];
      if(otra) {
        p.plano=otra.plano;
        v.piezas.splice(i,1); v.piezas.splice(j,0,p);
      }
    }
  },
  'ajustar-grupo'(v,a) {
    if(!GRUPOS.includes(a.grupo)) throw new Error('Grupo inválido.');
    for(const p of v.piezas??[]) if(p.grupo===a.grupo) {
      Object.assign(p,numeros(a,COLOR));
      if(typeof a.visible==='boolean') p.visible=a.visible;
    }
  },
  'retirar-capa'(v,a) {
    const p=buscarCapa(v,a.capa);
    v.piezas.splice(v.piezas.indexOf(p),1);
  },
  'mostrar-base'(v,a) {
    if(typeof a.visible!=='boolean') throw new Error('Visibilidad inválida.');
    if(!a.visible && !v.piezas?.length) throw new Error('Este personaje no tiene capas: sin el PNG base desaparecería.');
    v.ocultarBase=!a.visible;
  },
  agregar(v, a, id) {
    const zona = zonaValida(a.zona), base = identificador(a.nombre);
    if (!base) throw new Error('La prenda necesita un nombre.');
    let p = base; for (let n = 2; Object.hasOwn(v.prendas, p); n++) p = `${base}-${n}`;
    const img = prepararImagen(a);
    v.prendas[p] = {nombre: String(a.nombre).slice(0, 80), zona, archivo: guardarImagen(id, p, img), ...colocar(id, zona, img), ...numeros(a, Object.keys(LIMITES)), procedencia: String(a.procedencia ?? 'sin anotar').slice(0, 300)};
    ponerse(v, p, a.encima);
    return {prenda: p, avisos: img.avisos};
  },
  redibujar(v, a, id) {
    const p = prendaDe(v, a.prenda), img = prepararImagen(a);
    p.archivo = guardarImagen(id, a.prenda, img);
    if (img.sitio) Object.assign(p, img.sitio);
    if (a.procedencia) p.procedencia = String(a.procedencia).slice(0, 300);
    return {prenda: a.prenda, avisos: img.avisos};
  },
  ajustar(v, a) {
    const p = prendaDe(v, a.prenda);
    if (a.zona) p.zona = zonaValida(a.zona);
    if (a.nombre) p.nombre = String(a.nombre).slice(0, 80);
    Object.assign(p, numeros(a, Object.keys(LIMITES)));
  },
  poner(v, a) { ponerse(v, a.prenda, a.encima); },
  quitar(v, a) { prendaDe(v, a.prenda); v.puesto = v.puesto.filter(q => q !== a.prenda); },
  // Sale de la lista, pero el dibujo se conserva en ropa/.
  retirar(v, a) {
    prendaDe(v, a.prenda); delete v.prendas[a.prenda];
    v.puesto = v.puesto.filter(q => q !== a.prenda);
    for (const c of Object.values(v.conjuntos)) c.prendas = c.prendas.filter(q => q !== a.prenda);
  },
  aspecto(v, a) {
    const partes = Object.keys(v.capas.tintes ?? {});
    if (!partes.includes(a.parte)) throw new Error(partes.length ? `Parte no válida. Usa: ${partes.join(', ')}.` : 'Este personaje no tiene zonas de color preparadas.');
    v.aspecto[a.parte] = {...v.aspecto[a.parte], ...numeros(a, COLOR)};
  },
  'guardar-conjunto'(v, a) {
    const c = identificador(a.nombre);
    if (!c) throw new Error('El conjunto necesita un nombre.');
    v.conjuntos[c] = {nombre: String(a.nombre).slice(0, 80), prendas: [...v.puesto], aspecto: structuredClone(v.aspecto)};
    if(v.maquillaje) v.conjuntos[c].maquillaje=structuredClone(v.maquillaje);
    if(v.piezas || v.ocultarBase) Object.assign(v.conjuntos[c],{piezas:structuredClone(v.piezas??[]),ocultarBase:!!v.ocultarBase});
    if(v.modelo) v.conjuntos[c].modelo=structuredClone({piezas:v.modelo.piezas,accesorios:v.modelo.accesorios,luz:v.modelo.luz});
    return {conjunto: c};
  },
  'usar-conjunto'(v, a) {
    if (!Object.hasOwn(v.conjuntos, a.conjunto ?? '')) throw new Error(`No existe el conjunto "${a.conjunto}". Disponibles: ${Object.keys(v.conjuntos).join(', ') || 'ninguno'}.`);
    const c = v.conjuntos[a.conjunto];
    if(c.maquillaje) v.maquillaje=structuredClone(c.maquillaje);
    else delete v.maquillaje;
    v.puesto = c.prendas.filter(p => v.prendas[p]); v.aspecto = structuredClone(c.aspecto ?? {});
    if(c.modelo && v.modelo) {
      const mas=v.modelo.accesorios.filter(p=>!c.modelo.accesorios.some(q=>q.id===p.id)).map(p=>({...p,visible:false}));
      Object.assign(v.modelo,structuredClone(c.modelo)); v.modelo.accesorios.push(...mas);
    }
    if(c.piezas) {
      const extras=(v.piezas??[]).filter(p=>!c.piezas.some(q=>q.id===p.id)).map(p=>({...p,visible:false}));
      v.piezas=[...structuredClone(c.piezas),...extras]; ordenar(v); v.ocultarBase=c.ocultarBase;
    } else if(!v.piezas?.length) v.ocultarBase=false;
  },
};
// Cambios que alteran el dibujo de un personaje 3D y obligan a repetir sus cuatro PNG.
export const cambiaFoto = (op, v) => !!v?.modelo && (/^modelo-|accesorio$/.test(op) || ['deshacer', 'usar-conjunto'].includes(op));
export function aplicar(id, op, args = {}) {
  comprobar(id);
  return conTurno(id, () => {
    if (op === 'deshacer') {
      const ultima = copias(id).at(-1);
      if (!ultima) throw new Error('No hay cambios que deshacer.');
      const f = path.join(carpeta(id), 'historial', ultima), v = interpretar(fs.readFileSync(f, 'utf8'));
      escribir(id, v); fs.rmSync(f, {force: true});
      return {vestuario: v, avisos: []};
    }
    if (!Object.hasOwn(OPERACIONES, op)) throw new Error(`Operación desconocida: ${op}.`);
    const v = leer(id), antes = JSON.stringify(v);
    const r = OPERACIONES[op](v, args, id) ?? {};
    if (JSON.stringify(v) !== antes) { archivar(id); escribir(id, v); }
    return {avisos: [], ...r, vestuario: v};
  });
}
// Los metadatos (por ejemplo, credenciales de contenido) se conservan en el archivo, pero no se envían a la IA.
export function leerDibujo(id, p) {
  const prenda = prendaDe(leer(id), p);
  return {...prenda, svg: prenda.archivo.endsWith('.svg') ? fs.readFileSync(path.join(carpeta(id), prenda.archivo), 'utf8').replace(/<metadata[\s\S]*?<\/metadata>/gi, '') : null};
}
