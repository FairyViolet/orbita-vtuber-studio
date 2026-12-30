// Entrega al navegador solo lo que el estudio necesita. entrada/, .git y el resto del proyecto quedan fuera.
import fs from 'node:fs';
import path from 'node:path';
import {RAIZ} from './vestuario.mjs';
const TIPOS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json'};

export const json = (res, codigo, dato) => { res.writeHead(codigo, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}); res.end(JSON.stringify(dato)); };
export function esLocal(req, puerto) {
  return [`127.0.0.1:${puerto}`, `localhost:${puerto}`].includes(req.headers.host);
}
export function servirArchivo(req, res) {
  let ruta; try { ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { ruta = ''; }
  const f = path.join(RAIZ, path.normalize(ruta)), partes = path.relative(RAIZ, f).split(path.sep), tipo = TIPOS[path.extname(f).toLowerCase()];
  const relieve = partes.length===2 && partes[0]==='relieve' && ['index.html','relieve.js','iris-estilizada.png'].includes(partes[1]);
  const permitido = tipo && !partes.some(p => p.startsWith('.')) && (relieve || partes[0] === 'estudio' || (partes[0] === 'personajes' && ['png', 'capas', 'ropa', 'vestuario.js', 'relieve.js'].includes(partes[2])));
  fs.readFile(permitido ? f : '', (e, datos) => {
    if (e) { res.writeHead(404).end('No encontrado'); return; }
    res.writeHead(200, {'Content-Type': tipo, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(tipo.includes('svg') && {'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox"})});
    res.end(datos);
  });
}
export function cuerpo(req, limite) {
  return new Promise((ok, mal) => {
    const partes = []; let n = 0;
    req.on('data', d => { n += d.length; if (n > limite) { mal(new Error('Archivo demasiado grande.')); req.destroy(); } else partes.push(d); });
    req.on('end', () => ok(Buffer.concat(partes))); req.on('error', mal);
  });
}
