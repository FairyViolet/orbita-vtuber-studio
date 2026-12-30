import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {RAIZ} from './vestuario.mjs';
import {navegador} from './captura.mjs';
const pw=createRequire(import.meta.url)(process.env.ORBITA_PLAYWRIGHT||'playwright');
const p=spawn(process.execPath,[path.join(RAIZ,'herramientas','servidor.mjs')],{env:{...process.env,ORBITA_PUERTO:'4388'},windowsHide:true});
let b;
try{
 const url=String((await once(p.stdout,'data'))[0]).match(/http:\/\/[^\s]+/)[0];
 b=await pw.chromium.launch({executablePath:navegador(),args:['--enable-unsafe-swiftshader']});
 const tab=await b.newPage();
 tab.on('pageerror',e=>console.error(e.message));
 tab.setDefaultTimeout(10000);
 await tab.goto(new URL('/relieve/index.html?personaje=iris',url).href);
 const listo=async()=>{
   await tab.waitForSelector('#png:enabled',{state:'attached'});
   assert.match(await tab.innerText('#origen'),/triángulos/);
 };
 await listo();
 if(process.env.ORBITA_VISTAS)await tab.screenshot({path:path.join(process.env.ORBITA_VISTAS,'taller.png')});
 const firma=()=>tab.locator('#lienzo').evaluate(c=>{
   const gl=c.getContext('webgl2'), pixels=new Uint8Array(240*240*4);
   gl.readPixels(500,530,240,240,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   return pixels.reduce((s,v)=>s+v,0);
 });
 await tab.click('[data-acabado="2d"]');
 const tinta=await firma();
 await tab.click('[data-acabado="3d"]');
 assert.notEqual(tinta,await firma());
 await tab.locator('#giro').fill('-12');
 const previa=await firma();
 await tab.click('[data-modo=elevar]');
 const area=await tab.locator('#lienzo').boundingBox();
 await tab.mouse.click(area.x+area.width/2,area.y+area.height*.46);
 const efecto=await firma();assert.notEqual(efecto,previa);
 await tab.click('#deshacer');assert.equal(await firma(),previa);
 await tab.click('#rehacer');assert.equal(await firma(),efecto);
 const descargaProyecto=tab.waitForEvent('download');await tab.click('#proyecto');
 const proyecto=await descargaProyecto;
 const datosProyecto=fs.readFileSync(await proyecto.path());
 assert.ok(proyecto.suggestedFilename().endsWith('.orbita'));
 await tab.click('#deshacer');await tab.click('[data-modo=girar]');
 await tab.click('[data-estilo=luna]');assert.notEqual(await firma(),previa);
 await tab.click('[data-estilo=estudio]');
 if(process.env.ORBITA_PRUEBA_GPU==='1'){
   await tab.click('[data-acabado="2d"]');
   await tab.locator('#giro').fill('0');
   assert.equal(await firma(),tinta);
   await tab.click('#render');
   await tab.waitForSelector('#render:visible',{timeout:240000});
   const estado=await tab.innerText('#estadoGPU');
   console.log(estado);assert.match(estado,/OPTIX|CUDA/);
   for(const id of ['imagen','escena3d']){
     const response=await tab.request.get(await tab.locator('#'+id).evaluate(a=>a.href));
     assert.ok(response.ok());
     const salida=await response.body();
     if(id==='imagen')assert.equal(salida.readUInt32BE(16),2048);
     assert.ok(salida.length>500000);
   }
   await tab.click('#volver');
 }
 await tab.locator('#png').evaluate(e=>e.closest('details').open=true);
 for(const ext of ['png','glb']){
   const descarga=tab.waitForEvent('download');await tab.click('#'+ext);
   const f=await descarga,datos=fs.readFileSync(await f.path());
   if(ext==='glb'){
     assert.equal(datos.readUInt32LE(8),datos.length);
     const doc=JSON.parse(datos.subarray(20,20+datos.readUInt32LE(12)).toString());
     assert.equal(doc.asset.version,'2.0');assert.ok(doc.accessors[3].count>1000);
     assert.equal(datos.readUInt32BE(28+datos.readUInt32LE(12)+doc.bufferViews[4].byteOffset),0x89504e47);
   }else assert.ok(datos.length>500000);
   if(process.env.ORBITA_VISTAS)await f.saveAs(path.join(process.env.ORBITA_VISTAS,f.suggestedFilename()));
   console.log(ext,datos.length);
 }
 await tab.selectOption('#fuente','ilustracion');await listo();
 if(process.env.ORBITA_PRUEBA_GPU==='2'){
   await tab.click('[data-acabado="3d"]');
   await tab.selectOption('#lado','4096');await tab.selectOption('#muestras','64');
   await tab.click('[data-estilo=luna]');
   await tab.locator('#giro').fill('5');
   await tab.click('#render');
   await tab.waitForSelector('#render:visible',{timeout:240000});
   const estado=await tab.innerText('#estadoGPU');console.log(estado);assert.match(estado,/OPTIX|CUDA/);
   const imagen=await tab.request.get(await tab.locator('#imagen').evaluate(a=>a.href));
   assert.equal((await imagen.body()).readUInt32BE(16),4096);
   await tab.click('#volver');
 }
 await tab.selectOption('#fuente','luma');await listo();
 await tab.goto(pathToFileURL(path.join(RAIZ,'relieve','index.html')).href);
 await tab.locator('#png').evaluate(e=>e.closest('details').open=true);
 await tab.setInputFiles('#archivo',path.join(RAIZ,'personajes','iris','png','reposo.png'));await listo();
 await tab.locator('#giro').fill('22');
 await tab.setInputFiles('#archivo',{name:'iris.orbita',mimeType:'application/octet-stream',buffer:datosProyecto});
 await tab.waitForFunction(()=>document.getElementById('giro').value==='-12');
 const otra=tab.waitForEvent('download');await tab.click('#proyecto');
 const original=JSON.parse(datosProyecto),recuperado=JSON.parse(fs.readFileSync(await (await otra).path()));
 for(const k of Object.keys(original).filter(k=>k!=='png'))assert.ok(original[k]===recuperado[k],k);
 // La decodificación PNG puede redondear colores con alfa parcial. Compara la geometría
 // y todos los controles de forma exacta y el color renderizado con una tolerancia de 0,1 %.
 const color=await firma();assert.ok(Math.abs(color-efecto)/efecto<.001);
 console.log('Proyecto .orbita reabierto con la escultura original.');
 console.log('Fuentes Iris, ilustración, Luma y PNG sin servidor correctas.');
}finally{await b?.close();p.kill()}

