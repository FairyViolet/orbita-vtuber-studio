// Fotografía al personaje con un navegador invisible, usando el mismo compositor que el estudio.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {RAIZ, leer, identificador, guardarPng, anotarFoto} from './vestuario.mjs';
import {servirArchivo, esLocal, cuerpo} from './archivos.mjs';

export function navegador() {
  const e = process.env, win = [e['ProgramFiles(x86)'], e.ProgramFiles, e.LOCALAPPDATA].filter(Boolean);
  const lista = [e.ORBITA_NAVEGADOR,
    ...win.map(p => path.join(p, 'Microsoft/Edge/Application/msedge.exe')), ...win.map(p => path.join(p, 'Google/Chrome/Application/chrome.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge'];
  const f = lista.find(p => p && fs.existsSync(p));
  if (!f) throw new Error('No encuentro Edge ni Chrome. Indica su ruta en la variable ORBITA_NAVEGADOR.');
  return f;
}
async function capturar(id, consulta) {
  const en3D = !!leer(id).modelo;
  const clave = randomUUID(), perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'orbita-')), recibido = {};
  const exe = navegador();
  let proceso, reloj;
  const servidor = http.createServer();
  try {
    return await new Promise((ok, mal) => {
      servidor.on('request', async (req, res) => {
        if (!esLocal(req, servidor.address().port)) return res.writeHead(403).end();
        if (req.method === 'GET') return servirArchivo(req, res);
        const [, ruta, c, nombre] = req.url.split('/');
        if (ruta !== 'entrega' || c !== clave) return res.writeHead(403).end();
        try {
          recibido[nombre] = await cuerpo(req, 40e6); res.writeHead(204).end();
          if (nombre !== 'fin') return;
          const fin = JSON.parse(recibido.fin); delete recibido.fin;
          fin.error ? mal(new Error(fin.error)) : ok({imagenes: recibido, ...fin});
        } catch (e) { mal(e); }
      });
      servidor.on('error', mal);
      servidor.listen(0, '127.0.0.1', () => {
        const url = `http://127.0.0.1:${servidor.address().port}/estudio/captura.html?${new URLSearchParams({id, clave, ...consulta})}`;
        proceso = spawn(exe, ['--headless=new', ...(en3D ? ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu']), '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--no-proxy-server', `--user-data-dir=${perfil}`,
          ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), url], {stdio: 'ignore', windowsHide: true});
        proceso.on('error', mal);
        reloj = setTimeout(() => mal(new Error('El navegador no respondió en 45 segundos.')), 45000);
      });
    });
  } finally {
    clearTimeout(reloj); servidor.close(); servidor.closeAllConnections();
    if (proceso?.exitCode === null) { const fin = new Promise(r => proceso.once('exit', r)); proceso.kill(); await Promise.race([fin, new Promise(r => setTimeout(r, 3000))]); }
    try { fs.rmSync(perfil, {recursive: true, force: true, maxRetries: 5, retryDelay: 200}); } catch {}
  }
}
export async function ver(id, {estado = 'todos', fondo = 'claro', vista = ''} = {}) {
  const r = await capturar(id, {modo: 'ver', estado, fondo, vista});
  return {jpg: r.imagenes['vista.jpg'], fallos: r.fallos};
}
export async function exportar(id, nombre) {
  const conjunto = identificador(nombre) || 'actual';
  const r = await capturar(id, {modo: 'exportar'});
  if (r.fallos.length) throw new Error('No se exportó: faltan o fallan estos archivos: ' + r.fallos.join(', '));
  const destino = path.join(RAIZ, 'personajes', id, 'exportados', conjunto);
  fs.mkdirSync(destino, {recursive: true});
  for (const [n, datos] of Object.entries(r.imagenes)) fs.writeFileSync(path.join(destino, n), datos);
  return path.relative(RAIZ, destino).split(path.sep).join('/');
}
// Rehace los cuatro PNG del personaje a partir de su modelo 3D o de sus capas.
const POSES = ['reposo.png', 'habla.png', 'parpadeo.png', 'habla-parpadeo.png'];
export async function fotografiar(id) {
  const r = await capturar(id, {modo: 'exportar'});
  if (r.fallos.length || POSES.some(n => !r.imagenes[n])) throw new Error('No pude fotografiar al personaje: ' + (r.fallos.join(', ') || 'faltan poses'));
  for (const n of POSES) guardarPng(id, n, r.imagenes[n]);
  if (r.encuadre) anotarFoto(id, r.encuadre);
}
// Mientras Iris mueve un control llegan muchos cambios seguidos: la foto se hace una vez, al parar.
const esperas = new Map(); let cola = Promise.resolve();
export function fotoPronto(id, ms = 2500) {
  clearTimeout(esperas.get(id));
  esperas.set(id, setTimeout(() => { esperas.delete(id); cola = cola.then(() => fotografiar(id)).catch(e => console.error('Foto de ' + id + ': ' + e.message)); }, ms));
}
