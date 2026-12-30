// Pruebas del editor: node --test herramientas/pruebas.mjs
// Trabajan sobre una copia temporal; no tocan a los personajes reales.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'orbita con espacio '));
for (const d of ['estudio', 'personajes']) fs.cpSync(path.join(AQUI, '..', d), path.join(TMP, d), {recursive: true, filter: f => !/historial|exportados|\.editando/.test(f)});
fs.mkdirSync(path.join(TMP, 'entrada'));
process.env.ORBITA_RAIZ = TMP;
// Puertos propios: las pruebas no deben tropezar con un seguimiento real encendido.
Object.assign(process.env, {ORBITA_VTS_PUERTO: '0', ORBITA_VTS_DESTINO: '24412'});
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
  // La ropa que lleve Luma en el estudio no cuenta: la prueba parte siempre de la chaqueta.
  aplicar('luma', 'usar-conjunto', {conjunto: 'radio-nocturna'});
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
  assert.equal((await enviar(base, '/api/actuar', {gesto: 'asentir'})).status, 400, 'con el modo Vivo apagado no actúa');
  await enviar(base, '/api/pose', {personaje: 'iris', pose: 0, parpadeo: true, cuadro: 0, vivo: true});
  for (const d of [{gesto: 'volar'}, {expresion: 'x'}, {frase: 'a'.repeat(401)}, {frase: 5}, {}]) assert.equal((await enviar(base, '/api/actuar', d)).status, 400, JSON.stringify(d).slice(0, 40));
  assert.equal((await enviar(base, '/api/actuar', {gesto: 'saludar', frase: '¡Hola!'})).status, 200);
  await hasta('"gesto":"saludar","frase":"¡Hola!"');
  for (const [r, tipo] of [['vivo/mediapipe/vision_wasm_internal.wasm', 'application/wasm'], ['vivo/motor-live2d.mjs', 'text/javascript; charset=utf-8']]) assert.equal((await fetch(`${base}/estudio/${r}`)).headers.get('content-type'), tipo);
  const {url} = await (await enviar(base, '/api/movil', {activar: true})).json(), movil = new URL(url).origin;
  assert.equal((await fetch(movil + '/estudio/mando.html')).status, 403);
  assert.equal((await fetch(movil + '/m/' + '0'.repeat(32))).status, 403);
  const cookie = (await fetch(url, {redirect: 'manual'})).headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(movil + '/estudio/mando.html', {headers: {cookie}})).status, 200);
  for (const r of ['/estudio/index.html', '/api/estado', '/herramientas/ia.mjs']) assert.equal((await fetch(movil + r, {headers: {cookie}})).status, 404, r);
  for (const [r, d] of [['/api/ia', {}], ['/api/exportar', {}], ['/api/actuar', {gesto: 'asentir'}], ['/api/movil', {activar: true}], ['/api/cambio', {personaje: 'luma', op: 'retirar', datos: {prenda: 'gafas-doradas'}}]]) assert.equal((await enviar(movil, r, d, {cookie})).status, 403, r);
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
test('un personaje sin capas no puede quedarse sin su PNG base',()=>{
  fs.cpSync(path.join(TMP,'personajes/luma/png'),path.join(TMP,'personajes/sola/png'),{recursive:true});
  aplicar('sola','guardar-conjunto',{nombre:'Normal'});
  assert.throws(()=>aplicar('sola','mostrar-base',{visible:false}),/desaparecería/);
  // Un archivo que ya quedó así con la versión anterior se recupera al elegir un conjunto.
  const f=path.join(TMP,'personajes/sola/vestuario.js');
  fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace('"version"','"ocultarBase": true, "version"'));
  assert.equal(leer('sola').ocultarBase,true);
  assert.equal(aplicar('sola','usar-conjunto',{conjunto:'normal'}).vestuario.ocultarBase,false);
});
test('modo Vivo: cada capa de Iris recibe su función y Luma se rechaza con explicación',async()=>{
  const {armar,faltaPara}=await import('../estudio/vivo-armado.mjs'), v=leer('iris');
  assert.deepEqual(faltaPara(v),[]);assert.equal(faltaPara({}).length,5);
  const medidas=new Map(v.piezas.map(p=>{const b=fs.readFileSync(path.join(TMP,'personajes/iris',p.archivo));return [p.id,p.ancho*b.readUInt32BE(20)/b.readUInt32BE(16)]}));
  const {rig,capas}=armar(v,medidas), parte=id=>rig.parts[capas.findIndex(c=>c.pieza.id===id)];
  assert.equal(rig.parts.length,v.piezas.length);assert.equal(new Set(rig.parts.map(p=>p.id)).size,rig.parts.length);
  for(const [id,rol,lado] of [['ovalo-y-orejas','face_base'],['nariz','nose'],['labios-voz','mouth_cavity'],['labios-reposo','mouth_closed'],['melena-trasera','back_hair_warp'],['flequillo','hair_bangs'],['coronilla','hair_bangs'],['mechon-izquierdo-del-lienzo','hair_side','R'],['pestanas-izquierdo','eye_lashes_upper','L'],['parpado-derecho','eye_closed','R'],['pasador-rosa','prop_head'],['auriculares','body_generic'],['camiseta-rosa','body_generic']]){
    assert.equal(parte(id).role,rol,id);if(lado) assert.equal(parte(id).side,lado,id);
  }
  assert.equal(parte('iris-izquierdo').clipBy,'eye_L_sclera');assert.equal(parte('lengua').clipBy,'mouth_cavity');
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

test('el relieve se guarda por personaje, conserva el anterior y llega a OBS',async()=>{
  const {guardarRelieve}=await import('./relieve.mjs');
  const alturas=Buffer.from(new Float32Array(193*193).fill(.25).buffer).toString('base64');
  const datos={personaje:'luma',estilo:'luna',prof:85,luz:-36,potencia:100,borde:65,suavidad:65,alturas};
  guardarRelieve(datos);guardarRelieve({...datos,prof:40});
  assert.match(fs.readFileSync(path.join(TMP,'personajes/luma/relieve.js'),'utf8'),/"prof":40/);
  assert.equal(fs.readdirSync(path.join(TMP,'personajes/luma/historial')).filter(n=>n.startsWith('relieve-')).length,1);
  for(const mal of [{personaje:'../x'},{prof:900},{estilo:'otro'},{alturas:'AAAA'}]) assert.throws(()=>guardarRelieve({...datos,...mal}));
});
test('puente OBS: contraseña, fuente nueva, fuente existente y escenas',async()=>{
  const {createHash}=await import('node:crypto');
  const {obs,respuesta}=await import('./obs.mjs');
  const recibido=[], auth={salt:'sal',challenge:'reto'};let entradas=[], escena='Juego';
  const s=http.createServer();
  s.on('upgrade',(req,c)=>{
    const enviar=o=>{const b=Buffer.from(JSON.stringify(o)), h=b.length<126?Buffer.from([129,b.length]):Buffer.from([129,126,b.length>>8,b.length&255]);c.write(Buffer.concat([h,b]))};
    c.on('error',()=>{});
    c.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
    enviar({op:0,d:{obsStudioVersion:'32.0.0',authentication:auth}});
    let resto=Buffer.alloc(0);
    c.on('data',d=>{
      resto=Buffer.concat([resto,d]);
      for(;;){
        if(resto.length<2) return;
        let n=resto[1]&127,i=2;if(n===126){if(resto.length<4) return;n=resto.readUInt16BE(2);i=4}
        if(resto.length<i+4+n) return;
        const tipo=resto[0]&15, clave=resto.subarray(i,i+4), t=Buffer.from(resto.subarray(i+4,i+4+n)).map((b,k)=>b^clave[k%4]);
        resto=resto.subarray(i+4+n);
        if(tipo===8) return c.end();
        const m=JSON.parse(t);
        if(m.op===1){
          if(m.d.authentication===respuesta('buena',auth)) enviar({op:2,d:{}});
          else{c.write(Buffer.from([136,2,4009>>8,4009&255]));c.end()}
          continue;
        }
        const {requestType:r,requestId,requestData:q}=m.d;recibido.push([r,q]);
        if(r==='CreateInput') entradas.push({inputName:q.inputName,inputKind:q.inputKind});
        if(r==='SetCurrentProgramScene') escena=q.sceneName;
        const falta=r==='GetSceneItemId' && q.sceneName!=='Juego';
        enviar({op:7,d:{requestId,requestStatus:{result:!falta,code:falta?600:100},responseData:{GetSceneList:{currentProgramSceneName:escena,scenes:[{sceneName:'Charla'},{sceneName:'Juego'}]},GetInputList:{inputs:entradas},GetVideoSettings:{baseWidth:1920,baseHeight:1080}}[r]}});
      }
    });
  });
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
  const puerto=s.address().port, url='http://127.0.0.1:4321/estudio/salida.html', tipos=()=>recibido.splice(0).map(r=>r[0]);
  await assert.rejects(obs({op:'instalar'},url),/Conecta primero/);
  await assert.rejects(obs({op:'conectar',puerto},url),/pide contraseña/);
  await assert.rejects(obs({op:'conectar',puerto,clave:'mala'},url),/no es correcta/);
  assert.deepEqual((await obs({op:'conectar',puerto,clave:'buena'},url)).escenas,['Juego','Charla']);
  tipos();
  assert.ok((await obs({op:'instalar'},url)).fuente);
  const alta=recibido.find(r=>r[0]==='CreateInput')[1];
  assert.deepEqual([alta.sceneName,alta.inputKind,alta.inputSettings.url,alta.inputSettings.width],['Juego','browser_source',url,1920]);
  tipos();await obs({op:'instalar'},url);
  let t=tipos();assert.ok(t.includes('SetInputSettings') && !t.includes('CreateInput') && !t.includes('CreateSceneItem'));
  assert.equal((await obs({op:'escena',escena:'Charla'},url)).escena,'Charla');
  tipos();await obs({op:'instalar'},url);assert.ok(tipos().includes('CreateSceneItem'));
  entradas=[{inputName:'Órbita',inputKind:'image_source'}];
  await assert.rejects(obs({op:'instalar'},url),/otra fuente/);
  assert.equal((await obs({op:'desconectar'},url)).conectado,false);
  s.closeAllConnections();s.close();
});
test('iPhone: lee gestos de las dos aplicaciones, descarta basura y solo acepta direcciones de casa',async()=>{
  const {leerCuadro,leerVts,cara}=await import('./seguimiento.mjs');
  const c=leerCuadro('mouthSmile_R&40|eyeBlink_L&80|eyeBlink_R&60|jawOpen&33|inventado&9|=head#-21.48,-6.03,-6.6,-0.03,-0.1,-0.6|rightEye#6,2,0|leftEye#6,-1,0|');
  // Los lados se guardan como en un espejo: el ojo izquierdo de la persona es «Right».
  assert.deepEqual(c.gestos,{mouthSmileLeft:.4,eyeBlinkRight:.8,eyeBlinkLeft:.6,jawOpen:.33});
  assert.deepEqual([c.giro,c.lugar],[[-6.03,-21.48,6.6],[-3,-10,60]]);
  assert.equal(leerCuadro('jawOpen-12|=head#1,2,3,0,0,0|').gestos.jawOpen,.12);
  for(const mal of ['','hola','jawOpen&5|=head#a,b,c|','=head#1,2,3|']) assert.equal(leerCuadro(mal),null);
  const paquete=x=>JSON.stringify({Timestamp:1,Hotkey:-1,FaceFound:true,Rotation:{x:10,y:-5,z:2},Position:{x:1,y:2,z:3},EyeLeft:{x:0,y:4,z:0},EyeRight:{x:0,y:4,z:0},BlendShapes:[{k:'JawOpen',v:.5},{k:'EyeBlinkLeft',v:7},{k:'__proto__',v:1},{k:'Inventado',v:1}],...x});
  const v=leerVts(paquete({Hotkey:3}));
  assert.deepEqual([v.gestos,v.giro,v.ojoI,v.tecla],[{jawOpen:.5,eyeBlinkLeft:1},[10,-5,2],[0,4,0],3]);
  assert.equal(leerVts(paquete({FaceFound:false,BlendShapes:[]})).cara,false);
  for(const mal of ['','{}','null','[]',paquete({Rotation:null}),paquete({BlendShapes:[]}),paquete({BlendShapes:[null,{k:5,v:1}]})]) assert.equal(leerVts(mal),null);
  for(const ip of ['8.8.8.8','100.64.0.1','casa','']) for(const app of ['vts','ifacial']) await assert.rejects(cara({op:'activar',ip,app}),/dirección del iPhone/);
  await assert.rejects(cara({op:'activar',ip:'127.0.0.1',app:'otra'}),/Elige/);
});
test('iPhone: pide los datos a VTube Studio, ignora a otros equipos y se apaga del todo',async()=>{
  const dgram=(await import('node:dgram')).default, {cara,estadoCara}=await import('./seguimiento.mjs');
  const tel=dgram.createSocket('udp4');await new Promise(ok=>tel.bind(Number(process.env.ORBITA_VTS_DESTINO),'127.0.0.1',ok));
  const pedido=new Promise(ok=>tel.once('message',(b,de)=>ok([JSON.parse(b),de.port])));
  await cara({op:'activar',ip:'127.0.0.1',app:'vts'});
  const [p,puerto]=await pedido;
  assert.equal(p.messageType,'iOSTrackingDataRequest');assert.deepEqual(p.ports,[puerto]);assert.ok(p.time>=.5 && p.time<=10 && p.sentBy);
  const enviar=(d,s=tel)=>new Promise(ok=>s.send(d,puerto,'127.0.0.1',ok)), esperar=async f=>{for(let i=0;i<100 && !f();i++) await new Promise(r=>setTimeout(r,10));assert.ok(f())};
  // Otra dirección de este mismo equipo hace de intruso.
  const intruso=dgram.createSocket('udp4');
  const hay=await new Promise(ok=>{intruso.once('error',()=>ok(false));intruso.bind(0,'127.0.0.2',()=>ok(true))});
  const cuerpo=x=>JSON.stringify({FaceFound:x,Rotation:{x:1,y:1,z:1},BlendShapes:[{k:'JawOpen',v:.1}]});
  if(hay){await enviar(cuerpo(true),intruso);await new Promise(r=>setTimeout(r,60));assert.equal(estadoCara().recibiendo,false)}
  await enviar(cuerpo(true));await esperar(()=>estadoCara().cara);
  await enviar(cuerpo(false));await esperar(()=>estadoCara().recibiendo && !estadoCara().cara);
  assert.equal((await cara({op:'parar'})).activo,false);
  const libre=dgram.createSocket('udp4');await new Promise((ok,mal)=>{libre.once('error',mal);libre.bind(puerto,'127.0.0.1',ok)});
  for(const s of [libre,intruso,tel]) try{s.close()}catch{}
});
test('Luz de luna se puede animar y conserva sus conjuntos anteriores',async()=>{
  const {faltaPara}=await import('../estudio/vivo-armado.mjs'), v=leer('iris-luna');
  assert.deepEqual(faltaPara(v),[]);
  for(const c of ['luz-de-luna-original','luz-de-luna-editable','luz-de-luna-viva'])for(const p of v.conjuntos[c].piezas)assert.ok(fs.existsSync(path.join(TMP,'personajes/iris-luna',p.archivo)),p.archivo);
});
test('los personajes de cuerpo entero tienen brazos, licencia y encuadres',async()=>{
  const {faltaPara,armar}=await import('../estudio/vivo-armado.mjs'), cajon={};
  new Function('salida',fs.readFileSync(path.join(TMP,'estudio/compositor.js'),'utf8')+';salida.encuadrar=encuadrar;salida.esAlto=esAlto')(cajon);
  for(const id of ['luna-anime','ember','volt','mint','silver','stella','kuro','bob','twin']){
    const v=leer(id), raiz=path.join(TMP,'personajes',id), b=fs.readFileSync(path.join(raiz,'png/reposo.png')), W=b.readUInt32BE(16), H=b.readUInt32BE(20);
    assert.deepEqual(faltaPara(v),[],id);assert.ok(fs.readdirSync(raiz).some(f=>/^LICENSE/.test(f)),id+' sin licencia');
    for(const p of v.piezas) assert.ok(fs.existsSync(path.join(raiz,p.archivo)),p.archivo);
    if(!cajon.esAlto(W,H)) continue;
    const m=new Map(v.piezas.flatMap(p=>{const c=fs.readFileSync(path.join(raiz,p.archivo));return [[p.id,p.ancho*c.readUInt32BE(20)/c.readUInt32BE(16)],[p.id+':ancho',p.ancho]]}));
    const partes=armar(v,m,W,H).rig.parts;
    for(const l of ['arm_L','arm_R']) assert.ok(partes.some(p=>p.id===l && p.role==='arm_limb'),id+' '+l);
    assert.equal(cajon.encuadrar(v,'entero',W,H,600,600),'');
    const z=['medio','busto'].map(e=>Number(/scale\(([\d.]+)/.exec(cajon.encuadrar(v,e,W,H,600,600))[1]));
    assert.ok(z[0]>1.2 && z[1]>z[0],id+' '+z);
  }
});
test('Capas 2D: valida las láminas y numera los archivos',async()=>{
  const {validar}=await import('./render.mjs');
  const png=Buffer.alloc(33);Buffer.from('89504e470d0a1a0a','hex').copy(png);png.writeUInt32BE(768,16);png.writeUInt32BE(768,20);png[25]=6;
  const d=(hojas,mas={})=>({acabado:'capas',lado:768,muestras:8,hojas,...mas}), h={nombre:'Sombra de Cabello 2',png:png.toString('base64')};
  assert.deepEqual(validar(d([h,h])).ajustes.hojas.map(x=>x.archivo),['capa-01.png','capa-02.png']);
  for(const mal of [d([]),d(Array(81).fill(h)),d([{...h,nombre:'../x'}]),d([{...h,png:'aaaa'}]),d([h],{lado:2048}),d([h],{muestras:9})])assert.throws(()=>validar(mal));
});
test('el modo Vivo llega solo a la salida de OBS',async()=>{
  const p=spawn(process.execPath,[path.join(AQUI,'servidor.mjs')],{env:{...process.env,ORBITA_PUERTO:'4397'}});procesos.push(p);
  const base=(await new Promise(ok=>p.stdout.once('data',d=>ok(String(d))))).match(/http:\/\/[\d.:]+/)[0];
  const enviar=d=>fetch(base+'/api/vivo',{method:'POST',headers:{'X-Orbita':'1'},body:JSON.stringify(d)}).then(r=>r.json());
  assert.deepEqual(await enviar({ParamAngleX:3}),{oyen:0});
  const corte=new AbortController(), lector=(await fetch(base+'/api/eventos?salida=1',{signal:corte.signal})).body.pipeThrough(new TextDecoderStream()).getReader();
  let t='';const hasta=async x=>{while(!t.includes(x))t+=(await lector.read()).value};
  await hasta('data:');
  assert.deepEqual(await enviar({ParamAngleX:3,ParamMalo:'x',otro:1}),{oyen:1});
  await hasta('event: vivo\ndata: {"ParamAngleX":3}');
  corte.abort();
});

// ── Subir personajes ──
// Un muñeco mínimo en .glb: cajas con huesos y formas de cara, escrito a mano para no depender de Blender.
function glb({formas=['parpadeo','boca_abierta'],nombres=['Cara','Vestido','Pelo','Botas'],huesos=['cabeza','brazo_I','brazo_D','ojo_I','ojo_D','pelo_1'],...mas}={}){
  const v=[];for(const x of [-1,1]) for(const y of [-1,1]) for(const z of [-1,1]) v.push(x*.2,y*.2,z*.2);
  const caras=[0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3], bin=Buffer.concat([Buffer.from(new Float32Array(v).buffer),Buffer.from(new Uint16Array(caras).buffer),Buffer.from(new Float32Array(v.map(x=>x*.3)).buffer)]);
  const json={asset:{version:'2.0'},scene:0,scenes:[{nodes:[...nombres,...huesos].map((_,i)=>i)}],buffers:[{byteLength:bin.length}],
    bufferViews:[{buffer:0,byteOffset:0,byteLength:96},{buffer:0,byteOffset:96,byteLength:72},{buffer:0,byteOffset:168,byteLength:96}],
    accessors:[{bufferView:0,componentType:5126,count:8,type:'VEC3',min:[-.2,-.2,-.2],max:[.2,.2,.2]},{bufferView:1,componentType:5123,count:36,type:'SCALAR'},{bufferView:2,componentType:5126,count:8,type:'VEC3',min:[-.06,-.06,-.06],max:[.06,.06,.06]}],
    materials:[{name:'gris',pbrMetallicRoughness:{baseColorFactor:[.5,.5,.5,1]}}],
    meshes:nombres.map((n,i)=>({name:n,primitives:[{attributes:{POSITION:0},indices:1,material:0,...(!i && formas.length && {targets:formas.map(()=>({POSITION:2}))})}],...(!i && {extras:{targetNames:formas}})})),
    nodes:[...nombres.map((n,i)=>({name:n,mesh:i,translation:[0,1.6-i*.5,0]})),...huesos.map(n=>({name:n,translation:[0,1.4,0]}))],...mas};
  const relleno=(b,c)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,c)]), j=relleno(Buffer.from(JSON.stringify(json)),0x20), b=relleno(bin,0), n=x=>{const r=Buffer.alloc(4);r.writeUInt32LE(x);return r};
  return Buffer.concat([Buffer.from('glTF'),n(2),n(28+j.length+b.length),n(j.length),Buffer.from('JSON'),j,n(b.length),Buffer.from('BIN\0'),b]);
}
function zip(archivos){
  const partes=[], centro=[];let sitio=0;
  for(const [nombre,d] of Object.entries(archivos)){
    const n=Buffer.from(nombre), z=zlib.deflateRawSync(d), c=Buffer.alloc(30), k=Buffer.alloc(46);
    c.writeUInt32LE(0x04034b50);c.writeUInt16LE(8,8);c.writeUInt32LE(z.length,18);c.writeUInt32LE(d.length,22);c.writeUInt16LE(n.length,26);
    k.writeUInt32LE(0x02014b50);k.writeUInt16LE(8,10);k.writeUInt32LE(z.length,20);k.writeUInt32LE(d.length,24);k.writeUInt16LE(n.length,28);k.writeUInt32LE(sitio,42);
    partes.push(c,n,z);centro.push(k,n);sitio+=30+n.length+z.length;
  }
  const m=Buffer.concat(centro), f=Buffer.alloc(22);f.writeUInt32LE(0x06054b50);f.writeUInt16LE(Object.keys(archivos).length,10);f.writeUInt32LE(m.length,12);f.writeUInt32LE(sitio,16);
  return Buffer.concat([...partes,m,f]);
}
test('subida: explica lo que falta en un modelo 3D y rechaza lo que no se puede abrir',async()=>{
  const {revisar}=await import('./personaje.mjs');
  const bien=revisar(glb(),'a.glb');
  assert.deepEqual([bien.errores,bien.faltan],[[],[]]);assert.deepEqual(bien.datos.piezas.map(p=>p.id),['cara','vestido','pelo','botas']);
  assert.match(revisar(glb({formas:['parpadeo']}),'a.glb').faltan.join(),/Abrir la boca/);
  assert.equal(revisar(glb({formas:[],huesos:[]}),'a.glb').faltan.length,4);
  assert.deepEqual(revisar(glb({formas:[],nombres:['ojos_abiertos','ojos_cerrados','boca_cerrada','boca_abierta']}),'a.glb').faltan,[]);
  for(const [x,e] of [[{extensionsRequired:['KHR_draco_mesh_compression']},/sin comprimir/],[{images:[{uri:'https://x.y/z.png'}]},/archivos aparte/]]) assert.match(revisar(glb(x),'a.glb').errores.join(),e);
  assert.throws(()=>revisar(Buffer.from('no soy un modelo 3D de verdad'),'a.glb'),/no es un \.glb/);
  assert.throws(()=>revisar(glb().subarray(0,300),'a.glb'),/incompleto/);
  assert.throws(()=>revisar(zip({'../fuera.png':Buffer.from('x')}),'a.zip'),/ruta no permitida/);
  assert.throws(()=>revisar(zip({'a.png':Buffer.from('x')}),'a.zip'),/Falta personaje\.json/);
});
test('subida 3D: crea el personaje, se retoca, cambia de versión y vuelve atrás',async()=>{
  const {subir,version}=await import('./personaje.mjs'), {sacarDeLista}=await import('./vestuario.mjs'), {fotografiar}=await import('./captura.mjs');
  const r=await subir(glb(),'muñeco.glb',{nombre:'Muñeco de prueba',procedencia:'Prueba'}), id=r.personaje, dir=path.join(TMP,'personajes',id);
  assert.equal(id,'muneco-de-prueba');assert.match(fs.readFileSync(path.join(TMP,'personajes/mis-personajes.js'),'utf8'),/"muneco-de-prueba": "Muñeco de prueba"/);
  const fotos=()=>['reposo','habla','parpadeo','habla-parpadeo'].map(n=>fs.readFileSync(path.join(dir,'png',n+'.png'))), antes=fotos();
  assert.ok(antes.slice(1).every(b=>!b.equals(antes[0])),'las poses deben ser distintas');assert.equal(antes[0].readUInt32BE(20),2200);
  assert.ok(leer(id).modelo.encuadre.ojos[1]<leer(id).modelo.encuadre.boca[1]);
  aplicar(id,'modelo-pieza',{pieza:'vestido',color:'#FF0000'});aplicar(id,'modelo-pieza',{piezas:['pelo','botas'],visible:false});
  await fotografiar(id);assert.ok(!fotos()[0].equals(antes[0]));
  aplicar(id,'guardar-conjunto',{nombre:'Rojo'});
  const a=aplicar(id,'agregar-accesorio',{nombre:'Cruz',datos:glb(),hueso:'cabeza',y:999});assert.equal(a.vestuario.modelo.accesorios[0].y,150);
  assert.equal(aplicar(id,'usar-conjunto',{conjunto:'rojo'}).vestuario.modelo.accesorios[0].visible,false);
  for(const [op,d] of [['modelo-pieza',{pieza:'constructor'}],['modelo-pieza',{pieza:'pelo',color:'red'}],['modelo-aspecto',{luz:'x'}],['ajustar-accesorio',{accesorio:'cruz',hueso:'toString'}],['modelo-version',{archivo:process.execPath}]]) assert.throws(()=>aplicar(id,op,d));
  const n=await version(id,glb({nombres:['Cara','Vestido','Capa']}),'v2.glb'), m=n.vestuario.modelo;
  assert.equal(m.archivo,'modelo/cuerpo-v2.glb');assert.equal(m.piezas.vestido.color,'#ff0000');assert.match(n.avisos[0],/pelo, botas/);assert.equal(m.accesorios.length,1);
  assert.equal(aplicar(id,'deshacer').vestuario.modelo.archivo,'modelo/cuerpo.glb');
  await assert.rejects(version('iris',glb(),'x.glb'),/Solo los personajes 3D/);
  sacarDeLista(id);assert.ok(fs.existsSync(dir));assert.throws(()=>sacarDeLista('luma'),/que has subido/);
});
test('subida por capas: crea el personaje y dice qué capa falta',async()=>{
  const {subir,revisar}=await import('./personaje.mjs'), v=leer('iris'), archivos={}, capas=v.piezas.filter(p=>p.visible && ['Rostro','Ojos','Boca'].includes(p.grupo)).map((p,i)=>{
    const archivo=`capas/${i}.png`;archivos['mi/'+archivo]=fs.readFileSync(path.join(TMP,'personajes/iris',p.archivo));
    return {archivo,nombre:p.nombre,grupo:p.grupo,plano:p.plano,estado:p.estado,x:p.x,y:p.y,ancho:p.ancho};
  });
  const paquete=lista=>zip({...archivos,'mi/personaje.json':Buffer.from(JSON.stringify({tipo:'capas',nombre:'Por capas',autoria:'Prueba',lienzo:[1254,1254],capas:lista}))});
  assert.match(revisar(paquete(capas.filter(c=>c.estado!=='cerrados')),'a.zip').faltan.join(),/ojos cerrados/);
  assert.match(revisar(paquete([{...capas[0],archivo:'capas/no.png'}]),'a.zip').errores.join(),/Falta el dibujo/);
  const antes=fs.readdirSync(path.join(TMP,'personajes')).length;
  await assert.rejects(subir(paquete([{...capas[0],grupo:'Inventado'}]),'a.zip'),/Valor incorrecto/);
  assert.equal(fs.readdirSync(path.join(TMP,'personajes')).length,antes,'un fallo no deja carpetas a medias');
  const r=await subir(paquete(capas),'a.zip');assert.equal(r.personaje,'por-capas');assert.deepEqual(r.informe.faltan,[]);
  assert.equal(leer('por-capas').piezas.length,capas.length);assert.ok(fs.statSync(path.join(TMP,'personajes/por-capas/png/reposo.png')).size>20000);
});
