// Pruebas del editor: node --test herramientas/pruebas.mjs
// Trabajan sobre una copia temporal; no tocan a los personajes reales.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'orbita con espacio '));
for (const d of ['estudio', 'personajes']) fs.cpSync(path.join(AQUI, '..', d), path.join(TMP, d), {recursive: true, filter: f => !/historial|exportados|\.editando/.test(f)});
fs.mkdirSync(path.join(TMP, 'entrada'));
process.env.ORBITA_RAIZ = TMP;
const {aplicar, leer} = await import('./vestuario.mjs');
const procesos = [];
after(() => { procesos.forEach(p => p.kill()); fs.rmSync(TMP, {recursive: true, force: true, maxRetries: 5}); });
const SVG = '<svg viewBox="531 100 200 100"><circle cx="631" cy="150" r="40" fill="#f00"/></svg>';

test('todos los dibujos del vestuario y de los conjuntos existen', () => {
  const v = leer('luma');
  for (const p of Object.values(v.prendas)) assert.ok(fs.existsSync(path.join(TMP, 'personajes/luma', p.archivo)), p.archivo);
  for (const c of Object.values(v.conjuntos)) for (const p of c.prendas) assert.ok(v.prendas[p], p);
});
test('un SVG se coloca según su viewBox y se puede deshacer', () => {
  const antes = JSON.stringify(leer('luma'));
  const r = aplicar('luma', 'agregar', {nombre: 'Moño Rojo', zona: 'cabeza', svg: SVG});
  assert.equal(r.prenda, 'mono-rojo');
  const p = r.vestuario.prendas['mono-rojo'];
  assert.deepEqual([p.x, p.y, p.ancho], [631, 150, 200]);
  assert.ok(r.vestuario.puesto.includes('mono-rojo'));
  aplicar('luma', 'deshacer');
  assert.equal(JSON.stringify(leer('luma')), antes);
});
test('una prenda de torso sustituye a la anterior y encima la superpone', () => {
  assert.ok(!aplicar('luma', 'poner', {prenda: 'camiseta-orbita'}).vestuario.puesto.includes('chaqueta-radio'));
  assert.deepEqual(aplicar('luma', 'poner', {prenda: 'chaqueta-radio', encima: true}).vestuario.puesto, ['camiseta-orbita', 'chaqueta-radio']);
});
test('redibujar conserva la versión anterior', () => {
  const a = aplicar('luma', 'agregar', {nombre: 'Prueba', zona: 'cara', svg: SVG}).vestuario.prendas.prueba.archivo;
  const b = aplicar('luma', 'redibujar', {prenda: 'prueba', svg: SVG.replace('#f00', '#00f')}).vestuario.prendas.prueba.archivo;
  assert.notEqual(a, b);
  for (const f of [a, b]) assert.ok(fs.existsSync(path.join(TMP, 'personajes/luma', f)));
});
test('rechaza dibujos y datos peligrosos o incorrectos', () => {
  const mal = (op, d, e) => assert.throws(() => aplicar('luma', op, d), e);
  for (const x of ['<script>1</script>', '<image href="https://x.y/z.png"/>', '<rect onload="a()"/>', '<rect fill="url(http://x)"/>']) mal('agregar', {nombre: 'x', zona: 'cara', svg: `<svg viewBox="0 0 9 9">${x}</svg>`}, /autónomo/);
  assert.ok(aplicar('luma', 'agregar', {nombre: 'degradado', zona: 'cara', svg: '<svg viewBox="0 0 9 9"><rect fill="url(#a)"/><rect fill="url(\'#a\')"/><use href="#b"/></svg>'}).prenda);
  mal('agregar', {nombre: 'x', zona: 'cara', archivo: process.execPath}, /entrada/);
  mal('agregar', {nombre: 'x', zona: 'nariz', svg: SVG}, /Zona/);
  mal('ajustar', {prenda: 'gafas-doradas', x: 'hola'}, /número/);
  mal('poner', {prenda: '__proto__'}, /No existe/);
  mal('constructor', {}, /desconocida/);
  assert.throws(() => aplicar('../..', 'poner', {}), /No existe el personaje/);
});
test('un personaje sin vestuario puede recibir ropa', () => {
  fs.cpSync(path.join(TMP, 'personajes/luma/png'), path.join(TMP, 'personajes/nova/png'), {recursive: true});
  assert.deepEqual(aplicar('nova', 'agregar', {nombre: 'Gorro', zona: 'cabeza', svg: SVG}).vestuario.puesto, ['gorro']);
});
test('dos procesos editan a la vez sin perder cambios', async () => {
  const codigo = n => `import {aplicar} from ${JSON.stringify(new URL('./vestuario.mjs', import.meta.url).href)};for(let i=0;i<15;i++)aplicar('nova','agregar',{nombre:'p${n}-'+i,zona:'cara',svg:${JSON.stringify(SVG)}})`;
  await Promise.all([1, 2].map(n => new Promise((ok, mal) => spawn(process.execPath, ['--input-type=module', '-e', codigo(n)], {stdio: 'inherit'}).on('exit', c => c ? mal(new Error('código ' + c)) : ok()))));
  assert.equal(Object.keys(leer('nova').prendas).length, 31);
});
test('MCP: lista herramientas, edita, devuelve imagen y exporta', async () => {
  const p = spawn(process.execPath, [path.join(AQUI, 'orbita-mcp.mjs')], {stdio: ['pipe', 'pipe', 'inherit']}); procesos.push(p);
  const espera = new Map(); let n = 0;
  readline.createInterface({input: p.stdout}).on('line', l => { const m = JSON.parse(l); espera.get(m.id)(m); });
  const pedir = (method, params) => new Promise(ok => { espera.set(++n, ok); p.stdin.write(JSON.stringify({jsonrpc: '2.0', id: n, method, params}) + '\n'); });
  const usar = async (name, a) => (await pedir('tools/call', {name, arguments: {personaje: 'luma', ...a}})).result;
  assert.equal((await pedir('initialize', {protocolVersion: '2025-06-18'})).result.serverInfo.name, 'orbita');
  assert.ok((await pedir('tools/list')).result.tools.length >= 12);
  const iris=await pedir('tools/call',{name:'ver_personaje',arguments:{personaje:'iris',estado:'todos'}});
  assert.equal(iris.result.content[0].type,'image');
  assert.match(iris.result.content[1].text,/Sin errores/);
  assert.ok(!(await usar('vestir', {poner: ['sudadera-lunar']})).isError);
  const v = await usar('ver_personaje', {estado: 'todos'});
  assert.equal(v.content[0].type, 'image'); assert.match(v.content[1].text, /Sin errores/);
  assert.ok((await usar('vestir', {poner: ['no-existe']})).isError);
  await usar('agregar_prenda', {nombre: 'Rota', zona: 'cara', svg: '<svg viewBox="0 0 9 9"><g></svg>'});
  assert.match((await usar('ver_personaje')).content[1].text, /rota\.svg/);
  await usar('deshacer');
  const e = await usar('exportar_conjunto', {nombre: 'Prueba Final'}); assert.ok(!e.isError, e.content[0].text);
  for (const f of ['reposo', 'habla', 'parpadeo', 'habla-parpadeo']) {
    const b = fs.readFileSync(path.join(TMP, 'personajes/luma/exportados/prueba-final', f + '.png'));
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20), b[25]], [1254, 1254, 6]);
  }
});
test('el servidor solo obedece al estudio y no entrega archivos privados', async () => {
  fs.writeFileSync(path.join(TMP, 'entrada/privado.png'), 'x');
  const p = spawn(process.execPath, [path.join(AQUI, 'servidor.mjs')], {env: {...process.env, ORBITA_PUERTO: '4390'}}); procesos.push(p);
  const base = (await new Promise(ok => p.stdout.once('data', d => ok(String(d))))).match(/http:\/\/[\d.:]+/)[0];
  const cambio = headers => fetch(base + '/api/cambio', {method: 'POST', headers, body: JSON.stringify({personaje: 'luma', op: 'poner', datos: {prenda: 'gafas-doradas'}})});
  assert.equal((await fetch(base + '/estudio/index.html')).status, 200);
  for (const r of ['/entrada/privado.png', '/herramientas/orbita-claude.json', '/herramientas/ia.mjs', '/estudio/..%2fentrada/privado.png', '/personajes/luma/arte/base.png']) assert.equal((await fetch(base + r)).status, 404, r);
  assert.equal((await cambio({})).status, 403);
  assert.equal((await cambio({'X-Orbita': '1'})).status, 200);
  const u = new URL(base);
  assert.equal(await new Promise(ok => http.get({host: u.hostname, port: u.port, path: '/api/estado', agent: false, headers: {host: 'malo.example'}}, r => r.resume().on('close', () => ok(r.statusCode)))), 403);
});
test('el mando mueve al estudio y la puerta del móvil solo se abre con su código', async () => {
  const p = spawn(process.execPath, [path.join(AQUI, 'servidor.mjs')], {env: {...process.env, ORBITA_PUERTO: '4395', ORBITA_IP: '127.0.0.1'}}); procesos.push(p);
  const base = (await new Promise(ok => p.stdout.once('data', d => ok(String(d))))).match(/http:\/\/[\d.:]+/)[0];
  const enviar = (b, r, dato, h = {}) => fetch(b + r, {method: 'POST', headers: {'X-Orbita': '1', ...h}, body: JSON.stringify(dato)});
  assert.equal((await enviar(base, '/api/mando', {op: 'pose', valor: 1})).status, 400, 'sin estudio abierto no hay a quién mover');
  const corte = new AbortController();
  const lector = (await fetch(base + '/api/eventos?estudio=1', {signal: corte.signal})).body.pipeThrough(new TextDecoderStream()).getReader();
  let leido = ''; const hasta = async t => { while (!leido.includes(t)) leido += (await lector.read()).value; };
  assert.equal((await enviar(base, '/api/mando', {op: 'pose', valor: 1})).status, 200);
  await hasta('{"op":"pose","valor":1}');
  const {url} = await (await enviar(base, '/api/movil', {activar: true})).json(), movil = new URL(url).origin;
  assert.equal((await fetch(movil + '/estudio/mando.html')).status, 403);
  assert.equal((await fetch(movil + '/m/' + '0'.repeat(32))).status, 403);
  const cookie = (await fetch(url, {redirect: 'manual'})).headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(movil + '/estudio/mando.html', {headers: {cookie}})).status, 200);
  for (const r of ['/estudio/index.html', '/api/estado', '/herramientas/ia.mjs']) assert.equal((await fetch(movil + r, {headers: {cookie}})).status, 404, r);
  for (const [r, d] of [['/api/ia', {}], ['/api/exportar', {}], ['/api/movil', {activar: true}], ['/api/cambio', {personaje: 'luma', op: 'retirar', datos: {prenda: 'gafas-doradas'}}]]) assert.equal((await enviar(movil, r, d, {cookie})).status, 403, r);
  assert.equal((await enviar(movil, '/api/cambio', {personaje: 'luma', op: 'poner', datos: {prenda: 'gafas-doradas'}}, {cookie})).status, 200);
  const otro = await (await enviar(base, '/api/movil', {activar: true})).json();
  assert.notEqual(otro.url, url);
  assert.equal((await fetch(new URL(otro.url).origin + '/estudio/mando.html', {headers: {cookie}})).status, 403, 'el código anterior deja de servir');
  await enviar(base, '/api/movil', {activar: false});
  await assert.rejects(fetch(otro.url));
  corte.abort();
});

test('capas: alta, orden, cambio de imagen, conjuntos y deshacer',()=>{
  const agregar=()=>aplicar('luma','agregar-capa',{nombre:'Rizo de prueba',grupo:'Cabello',plano:'rostro',estado:'abiertos',svg:SVG});
  const a=agregar(), b=agregar();
  assert.equal(a.capa,'rizo-de-prueba');assert.notEqual(a.capa,b.capa);
  const c=aplicar('luma','ajustar-capa',{capa:a.capa,paso:1,tono:80,x:177});
  assert.deepEqual(c.vestuario.piezas.map(p=>p.id),[b.capa,a.capa]);
  const original=c.vestuario.piezas[1];
  aplicar('luma','guardar-conjunto',{nombre:'Rizos'});
  const nuevo=aplicar('luma','sustituir-capa',{capa:a.capa,svg:SVG}).vestuario.piezas[1];
  assert.equal(nuevo.x,177);assert.notEqual(original.archivo,nuevo.archivo);
  const grupo=aplicar('luma','ajustar-grupo',{grupo:'Cabello',visible:false}).vestuario;
  assert.ok(grupo.piezas.every(p=>!p.visible));
  aplicar('luma','retirar-capa',{capa:a.capa});
  assert.deepEqual(aplicar('luma','usar-conjunto',{conjunto:'rizos'}).vestuario.piezas,c.vestuario.piezas);
  assert.equal(aplicar('luma','deshacer').vestuario.piezas.length,1);
  for(const datos of [{plano:'fuera'},{grupo:'otro'},{estado:'otro'},{paso:3},{x:'xx'}])
    assert.throws(()=>aplicar('luma','ajustar-capa',{capa:b.capa,...datos}));
  assert.throws(()=>aplicar('luma','agregar-capa',{nombre:'No',svg:SVG.replace('<circle','<script/> <circle')}));
});
test('Iris conserva 4 poses, piezas identificables y ropa independiente',async()=>{
  const v=leer('iris');
  assert.ok(v.ocultarBase && v.piezas.length>=40);
  assert.equal(new Set(v.piezas.map(p=>p.id)).size,v.piezas.length);
  for(const p of v.piezas) assert.ok(fs.existsSync(path.join(TMP,'personajes/iris',p.archivo)));
  const {exportar}=await import('./captura.mjs');
  const dir=path.join(TMP,await exportar('iris','comprobacion'));
  const poses=['reposo','habla','parpadeo','habla-parpadeo'].map(n=>fs.readFileSync(path.join(dir,n+'.png')));
  for(const b of poses) assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20),b[25]],[1254,1254,6]);
  for(const [i,b] of poses.entries()) assert.ok(poses.slice(0,i).every(a=>!a.equals(b)));
});
