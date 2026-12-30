// Servidor del editor. Solo atiende a este equipo (127.0.0.1). El estudio PNG sigue abriendo sin él.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {aplicar, cambiaFoto, sacarDeLista, PROYECTO} from './vestuario.mjs';
import {exportar, navegador, fotoPronto} from './captura.mjs';
import {subir, version} from './personaje.mjs';
import {servirArchivo, esLocal, cuerpo, json} from './archivos.mjs';
import {eventos, hayEstudio, contarPose, ordenar, actuar, repartirVivo, movil} from './mando.mjs';
import {pedir, parar, disponibles} from './ia.mjs';
import {blender, renderizar, resultado, pararRender, resumenRenders, limpiarRenders} from './render.mjs';
import {guardarRelieve} from './relieve.mjs';
import {obs, estadoObs} from './obs.mjs';
import {cara, estadoCara} from './seguimiento.mjs';

const abrir = process.argv.includes('--abrir');
let puerto = Number(process.env.ORBITA_PUERTO ?? 4321);
const direccion = () => `http://127.0.0.1:${puerto}/estudio/index.html`;
// Abre Órbita como app: ventana propia de Edge o Chrome, con su perfil aparte. Al cerrarla, termina también el servidor.
function abrirNavegador(dueno = true) {
  if (!abrir) return;
  let exe; try { exe = navegador(); } catch (e) { console.log(`${e.message}\nAbre esta dirección en tu navegador: ${direccion()}`); return; }
  const datos = process.env.LOCALAPPDATA ?? path.join(os.homedir(), '.cache'), inicio = Date.now();
  const ventana = spawn(exe, [`--app=${direccion()}`, `--user-data-dir=${path.join(datos, 'Orbita', 'ventana')}`, '--window-size=1280,860', '--no-first-run', '--no-default-browser-check', '--disable-background-mode', '--disable-sync', '--disable-extensions', '--disable-features=Translate,msImplicitSignin',
    // Sin esto, el navegador frena la boca y el parpadeo cuando un juego tapa la ventana.
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'], {stdio: 'ignore', detached: !dueno});
  ventana.on('error', e => console.log('No pude abrir la ventana: ' + e.message));
  if (dueno) ventana.on('exit', () => { Date.now() - inicio > 5000 ? terminar() : esperarCierre(); }); else ventana.unref();
}
// Si el navegador termina enseguida, puede haber pasado la ventana a otro proceso suyo: se espera a que no quede ningún estudio.
function esperarCierre(vacias = 0) {
  setTimeout(() => hayEstudio() ? esperarCierre() : vacias ? terminar() : esperarCierre(1), 5000);
}
function terminar() { pararRender(); parar(); process.exit(); }

const servidor = http.createServer(async (req, res) => {
  // Otra página web abierta en el navegador no puede dar órdenes al estudio.
  if (!esLocal(req, puerto)) return json(res, 403, {error: 'Acceso no permitido.'});
  const {pathname: ruta, searchParams} = new URL(req.url, 'http://x');
  if (req.method === 'GET') {
    if (ruta === '/') return res.writeHead(302, {Location: '/estudio/index.html'}).end();
    if (ruta === '/api/estado') return json(res, 200, {orbita: true, proyecto: PROYECTO, ia: disponibles()});
    if (ruta === '/api/render') return json(res, 200, {blender:!!blender()});
    if (ruta === '/api/renders') return json(res, 200, resumenRenders());
    if (ruta === '/api/cara') return json(res, 200, estadoCara());
    if (ruta === '/api/obs') return json(res, 200, await estadoObs().catch(() => ({conectado: false})));
    if (ruta.startsWith('/api/render/')) return resultado(ruta,res);
    if (ruta === '/api/eventos') return eventos(req, res, searchParams.has('estudio'), searchParams.has('salida'));
    return servirArchivo(req, res);
  }
  if (req.method !== 'POST' || req.headers['x-orbita'] !== '1') return json(res, 403, {error: 'Acceso no permitido.'});
  try {
    // Los modelos llegan tal cual, sin convertirlos a texto: pueden pesar mucho.
    if (ruta === '/api/personaje') {
      const q = Object.fromEntries(searchParams), datos = await cuerpo(req, 200e6);
      if (q.accesorio) { const r = aplicar(q.personaje, 'agregar-accesorio', {nombre: q.accesorio, hueso: q.hueso, procedencia: q.procedencia, datos}); fotoPronto(q.personaje); return json(res, 200, r); }
      return json(res, 200, q.personaje ? await version(q.personaje, datos, q.archivo ?? '') : await subir(datos, q.archivo ?? '', q));
    }
    const dato = JSON.parse((await cuerpo(req, 36e6)).toString('utf8') || '{}');
    if (ruta === '/api/personaje/sacar') return json(res, 200, sacarDeLista(String(dato.personaje)));
    if (ruta === '/api/render') return renderizar(dato,res);
    if (ruta === '/api/renders/limpiar') return json(res, 200, limpiarRenders());
    if (ruta === '/api/cara') return json(res, 200, await cara(dato));
    if (ruta === '/api/relieve') return json(res, 200, guardarRelieve(dato));
    if (ruta === '/api/obs') return json(res, 200, await obs(dato, `http://127.0.0.1:${puerto}/estudio/salida.html`));
    if (ruta === '/api/cambio') { const r = aplicar(dato.personaje, dato.op, dato.datos); if (cambiaFoto(dato.op, r.vestuario)) fotoPronto(dato.personaje); return json(res, 200, r); }
    if (ruta === '/api/pose') return json(res, 200, contarPose(dato));
    if (ruta === '/api/mando') return json(res, 200, ordenar(dato));
    if (ruta === '/api/actuar') return json(res, 200, actuar(dato));
    if (ruta === '/api/vivo') return json(res, 200, repartirVivo(dato));
    if (ruta === '/api/movil') return json(res, 200, await movil(!!dato.activar));
    if (ruta === '/api/exportar') return json(res, 200, {carpeta: await exportar(dato.personaje, dato.nombre)});
    if (ruta === '/api/ia/parar') return json(res, 200, {parado: parar()});
    if (ruta === '/api/ia') {
      const lineas = [];
      const escribir = a => { const l = JSON.stringify(a) + '\n'; res.headersSent ? res.write(l) : lineas.push(l); };
      const trabajo = pedir(dato, escribir);
      res.writeHead(200, {'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store'});
      lineas.forEach(l => res.write(l));
      const r = await trabajo;
      return res.end(JSON.stringify({fin: true, ...r}) + '\n');
    }
    json(res, 404, {error: 'No encontrado.'});
  } catch (e) { res.headersSent ? res.end() : json(res, 400, {error: e.message}); }
});
servidor.on('error', async e => {
  if (e.code !== 'EADDRINUSE') throw e;
  // Si ya hay un estudio abierto, se reutiliza; si el puerto es de otro programa, se prueba el siguiente.
  const otro = await fetch(`http://127.0.0.1:${puerto}/api/estado`, {signal: AbortSignal.timeout(1500)}).then(r => r.json()).catch(() => null);
  if (otro?.orbita) { console.log('Órbita ya estaba en marcha: ' + direccion()); abrirNavegador(false); return; }
  if (puerto > 4340) throw e;
  servidor.listen(++puerto, '127.0.0.1');
});
servidor.on('listening', () => { console.log(`Órbita: ${direccion()}\nPuedes minimizar esta ventana. Se cierra sola al cerrar Órbita.`); abrirNavegador(); });
servidor.listen(puerto, '127.0.0.1');
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, terminar);
