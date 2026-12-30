// Une el estudio con los mandos. El móvil entra por una puerta aparte, cerrada hasta que Iris la abre desde la app.
import http from 'node:http';
import os from 'node:os';
import dgram from 'node:dgram';
import {randomBytes, timingSafeEqual} from 'node:crypto';
import {aplicar, cambiaFoto} from './vestuario.mjs';
import {fotoPronto} from './captura.mjs';
import {servirArchivo, cuerpo, json} from './archivos.mjs';

const estudios = new Set(), mandos = new Set(), salidas = new Set();
let estado = {}, relieve = 0;
const emitir = (grupo, dato) => { for (const r of grupo) r.write(`data: ${JSON.stringify(dato)}\n\n`); };
const situacion = () => ({...estado, relieve, estudio: estudios.size > 0});

export const hayEstudio = () => estudios.size > 0;
export function eventos(req, res, esEstudio, esSalida = false) {
  const grupo = esEstudio ? estudios : mandos;
  res.writeHead(200, {'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store'});
  grupo.add(res); if (esSalida) salidas.add(res);
  const latido = setInterval(() => res.write(': sigo aquí\n\n'), 20000);
  res.on('close', () => { clearInterval(latido); grupo.delete(res); salidas.delete(res); if (esEstudio) emitir(mandos, situacion()); });
  esEstudio ? (res.write(': listo\n\n'), emitir(mandos, situacion())) : emitir([res], situacion());
}
const entre = (v, a, b) => Math.min(b, Math.max(a, Number(v) || 0));
// Cómo se ve el directo: OBS repite la vista 2D o 3D elegida en el estudio.
const vista = (e = {}) => ({modo: e.modo === '3d' ? '3d' : '2d', giro: entre(e.giro, -30, 30), inclinacion: entre(e.inclinacion, -18, 18), movimiento: entre(e.movimiento, 0, 100), espejo: e.espejo === true, encuadre: ['medio', 'busto'].includes(e.encuadre) ? e.encuadre : 'entero', fondo: /^[a-z-]{1,30}$/.test(e.fondo) ? e.fondo : ''});
// El gesto del iPhone va como evento aparte para no mezclarlo con el estado. El detalle de la cara («fino») solo lo necesita el estudio.
export function emitirCara(c, fino) {
  const corto = `event: cara\ndata: ${JSON.stringify(c)}\n\n`, largo = c && fino ? `event: cara\ndata: ${JSON.stringify({...c, fino})}\n\n` : corto;
  for (const g of [estudios, mandos]) for (const r of g) if (!c || !r.writableNeedDrain) r.write(g === estudios && !salidas.has(r) ? largo : corto);
}
// Los valores del modo Vivo van solo a la salida de OBS, unas 30 veces por segundo.
export function repartirVivo(d) {
  const v = Object.fromEntries(Object.entries(d ?? {}).filter(([k, x]) => /^Param[A-Za-z]{1,30}$/.test(k) && Number.isFinite(x)).slice(0, 60));
  for (const r of salidas) if (!r.writableNeedDrain) r.write(`event: vivo\ndata: ${JSON.stringify(v)}\n\n`);
  return {oyen: salidas.size};
}
export function avisarRelieve() { relieve = Date.now(); emitir(estudios, {op: 'relieve'}); emitir(mandos, situacion()); }
export function contarPose({personaje, pose, parpadeo, cuadro, escena, vivo}) {
  estado = {escena: vista(escena ?? undefined), personaje: String(personaje).slice(0, 80), pose: Number(pose) || 0, parpadeo: !!parpadeo, cuadro: [0, 1, 2, 3].includes(cuadro) ? cuadro : 0, vivo: !!vivo};
  emitir(mandos, situacion());
  return {};
}
export function ordenar({op, valor}) {
  const bien = op === 'pose' ? [0, 1, 2, 3].includes(valor) : ['hablar', 'parpadeo'].includes(op) && typeof valor === 'boolean';
  if (!bien) throw new Error('Orden desconocida.');
  if (!estudios.size) throw new Error('Abre Órbita en el PC para manejar al personaje.');
  emitir(estudios, {op, valor});
  return {};
}

// Actuación en el modo Vivo. Solo llega desde este PC: la puerta del móvil no la ofrece.
export const EXPRESIONES = ['normal', 'alegre', 'pensativo', 'guino', 'dormido', 'timido', 'sorpresa', 'picaro'];
export const GESTOS = ['asentir', 'negar', 'saludar', 'reir', 'mirar-izquierda', 'mirar-derecha', 'suspirar', 'abrir-brazos', 'bailar'];
export function actuar({expresion, gesto, frase, callar}) {
  if (!estudios.size) throw new Error('Órbita no está abierta. Pide a la persona que abra Abrir editor.cmd.');
  if (!estado.vivo) throw new Error('El modo Vivo está apagado. Pide a la persona que lo encienda en Directo con un personaje 3D o separado en capas.');
  if (expresion !== undefined && !EXPRESIONES.includes(expresion)) throw new Error('Expresión desconocida. Usa: ' + EXPRESIONES.join(', '));
  if (gesto !== undefined && !GESTOS.includes(gesto)) throw new Error('Gesto desconocido. Usa: ' + GESTOS.join(', '));
  if (frase !== undefined && (typeof frase !== 'string' || !frase.trim() || frase.length > 400)) throw new Error('La frase debe tener entre 1 y 400 caracteres.');
  if (!expresion && !gesto && !frase && !callar) throw new Error('Indica una expresión, un gesto, una frase o callar.');
  emitir(estudios, {op: 'actuar', valor: {expresion, gesto, frase, callar: !!callar}});
  return {hecho: true, personaje: estado.personaje};
}

const privada = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
// La dirección que este equipo usa para salir a la red. Preparar un envío UDP no manda nada. ORBITA_IP la fija a mano (por ejemplo, con una VPN).
async function direccionLocal() {
  if (process.env.ORBITA_IP) return process.env.ORBITA_IP;
  const ruta = await new Promise(ok => {
    const s = dgram.createSocket('udp4');
    s.on('error', () => { s.close(); ok(''); });
    s.connect(9, '192.0.2.1', () => { const {address} = s.address(); s.close(); ok(address); });
  });
  const todas = Object.values(os.networkInterfaces()).flat().filter(d => d.family === 'IPv4' && !d.internal).map(d => d.address);
  const ip = [ruta, ...todas].find(d => privada(d) && todas.includes(d));
  if (!ip) throw new Error('No encuentro una red de casa. Conecta el PC al wifi o al router y vuelve a intentarlo.');
  return ip;
}

const DESDE_MOVIL = ['poner', 'quitar', 'usar-conjunto', 'deshacer'];
const PAGINAS = /^\/estudio\/(mando\.html|mando\.js|compositor\.js|estilo\.css|nix\/[\w-]+\.(webp|woff2|png))$/;
let puerta = null, turno = Promise.resolve();
const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

async function abrirPuerta() {
  const ip = await direccionLocal(), entrada = randomBytes(16).toString('hex'), pase = randomBytes(24).toString('hex');
  const s = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'), anfitrion = `${ip}:${s.address()?.port}`;
    if (req.headers.host !== anfitrion) return json(res, 403, {error: 'Acceso no permitido.'});
    if (req.method === 'GET' && u.pathname.startsWith('/m/') && igual(u.pathname.slice(3), entrada))
      return res.writeHead(302, {Location: '/estudio/mando.html', 'Set-Cookie': `orbita=${pase}; HttpOnly; SameSite=Lax; Path=/`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'}).end();
    const galleta = /(?:^|;\s*)orbita=([^;]*)/.exec(req.headers.cookie ?? '')?.[1] ?? '';
    if (!igual(galleta, pase)) return res.writeHead(403, {'Content-Type': 'text/html; charset=utf-8'}).end('<!doctype html><meta name="viewport" content="width=device-width"><p style="font:18px sans-serif;padding:24px">Este código ya no sirve. En Órbita, abre Mando y escanea el código nuevo.');
    if (req.method === 'GET') {
      if (u.pathname === '/api/eventos') return eventos(req, res, false);
      if (PAGINAS.test(u.pathname) || u.pathname.startsWith('/personajes/')) return servirArchivo(req, res);
      return json(res, 404, {error: 'No encontrado.'});
    }
    if (req.method !== 'POST' || req.headers['x-orbita'] !== '1') return json(res, 403, {error: 'Acceso no permitido.'});
    try {
      const d = JSON.parse((await cuerpo(req, 1e4)).toString('utf8'));
      if (u.pathname === '/api/mando') return json(res, 200, ordenar(d));
      if (u.pathname === '/api/cambio' && DESDE_MOVIL.includes(d.op)) { const r = aplicar(d.personaje, d.op, d.datos); if (cambiaFoto(d.op, r.vestuario)) fotoPronto(d.personaje); return json(res, 200, r); }
      json(res, 403, {error: 'Eso solo se puede hacer desde el PC.'});
    } catch (e) { json(res, 400, {error: e.message}); }
  });
  const escuchar = p => new Promise((ok, mal) => { s.once('error', mal); s.listen(p, ip, () => { s.off('error', mal); ok(); }); });
  await escuchar(4350).catch(() => escuchar(0));
  puerta = {s, url: `http://${ip}:${s.address().port}/m/${entrada}`};
}
function cerrarPuerta() { puerta?.s.close(); puerta?.s.closeAllConnections(); puerta = null; }
// Cada activación estrena código, así que un móvil desconectado no puede volver con el anterior.
export function movil(activar) {
  const tarea = turno.then(async () => { cerrarPuerta(); if (activar) await abrirPuerta(); return {url: puerta?.url ?? null}; });
  turno = tarea.catch(() => {});
  return tarea;
}
