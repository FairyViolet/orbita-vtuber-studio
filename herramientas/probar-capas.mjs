// Prueba de integración opcional en una copia temporal, con Playwright y navegador local.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {RAIZ} from './vestuario.mjs';
import {navegador} from './captura.mjs';
const pw=createRequire(import.meta.url)(process.env.ORBITA_PLAYWRIGHT||'playwright');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'orbita-interfaz-'));
for(const dir of ['personajes','estudio']) fs.cpSync(path.join(RAIZ,dir),path.join(tmp,dir),{recursive:true,filter:f=>!/historial|exportados|\.editando/.test(f)});
const p=spawn(process.execPath,[path.join(RAIZ,'herramientas','servidor.mjs')],{env:{...process.env,ORBITA_RAIZ:tmp,ORBITA_PUERTO:'4377'},windowsHide:true});
let browser;
try{
 const url=String((await once(p.stdout,'data'))[0]).match(/http:\/\/[^\s]+/)[0];
 browser=await pw.chromium.launch({executablePath:navegador()});
 const tab=await browser.newPage({viewport:{width:1280,height:860}});
 tab.setDefaultTimeout(12000);
 const errores=[];
 tab.on('pageerror',e=>{errores.push(e.message);console.error(e.message)});
 const click=s=>tab.locator(s).click();
 const esperar=f=>tab.waitForFunction(f);
 const foto=async n=>{if(process.env.ORBITA_VISTAS) await tab.screenshot({path:path.join(process.env.ORBITA_VISTAS,n+'.png')})};
 async function radioLunar(){
   await tab.uncheck('#auto');
   await esperar(()=>!blink && cuadros.length===4);
   assert.equal(await tab.inputValue('#modelo'),'iris-luna');
   assert.equal(await tab.locator('#escena').getAttribute('data-fondo'),'radio');
   assert.ok(await tab.evaluate(()=>cuadros.every(c=>c.width===1254 && c.height===1254)));
   const local=tab.url().startsWith('file:');
   await tab.evaluate(()=>window.scrollTo(0,0));
   await foto(local?'luna-movil':'luna');
   await tab.check('#fondo-obs');
   const popup=tab.waitForEvent('popup');
   await click('#salida');
   const captura=await popup;
   const fondo=()=>captura.evaluate(()=>getComputedStyle(document.body).background);
   assert.match(await fondo(),/radio-lunar\.webp/);
   await captura.evaluate(async()=>{
     const img=new Image();
     img.src=getComputedStyle(document.body).backgroundImage.split('"')[1];
     await img.decode();
   });
   if(!local && process.env.ORBITA_VISTAS) await captura.screenshot({path:path.join(process.env.ORBITA_VISTAS,'radio.png')});
   await click('button[data-fondo=clasico]');
   assert.match(await fondo(),/radial-gradient/);
   await tab.uncheck('#fondo-obs');
   assert.match(await fondo(),/rgb\(0, 255, 0\)/);
   await click('button[data-fondo=radio]');
   assert.match(await fondo(),/rgb\(0, 255, 0\)/);
   await click('#escena');
   await tab.keyboard.down('Space');await esperar(()=>estadoActual()===1);
   await tab.keyboard.up('Space');await esperar(()=>estadoActual()===0);
   if(local){await captura.close();return}
   const muestras=await tab.evaluate(()=>{
     const regiones=[[460,444,98,55],[655,420,95,49],[570,598,130,80],[689,868,96,96],[710,641,7,7]];
     return regiones.map(r=>{
       const colores=cuadros.map(c=>c.getContext('2d').getImageData(...r).data.join());
       return colores.map(t=>colores.indexOf(t));
     });
   });
   assert.deepEqual(muestras,[[0,0,2,2],[0,0,2,2],[0,1,0,1],[0,0,0,0],[0,0,0,0]]);
   await click('#poses button:last-child');
   await esperar(()=>estadoActual()===3 && salida.width===1254);
   // El estudio solicita una pista sintética. No se abre ningún dispositivo.
   await tab.evaluate(()=>{
     navigator.mediaDevices.getUserMedia=async()=>{
       const tono=audio.createOscillator(), volumen=audio.createGain(), destino=audio.createMediaStreamDestination();
       tono.connect(volumen).connect(destino);tono.start();
       window.volumenPrueba=volumen.gain;
       window.pistaPrueba=destino.stream.getAudioTracks()[0];
       return destino.stream;
     };
   });
   await click('#mic');await esperar(()=>voz && estadoActual()===1);
   await captura.bringToFront();
   await tab.evaluate(()=>{volumenPrueba.value=0});await esperar(()=>estadoActual()===0);
   await tab.evaluate(()=>{volumenPrueba.value=1});await esperar(()=>estadoActual()===1);
   await tab.bringToFront();await click('#mic');
   await esperar(()=>pistaPrueba.readyState==='ended' && estadoActual()===0);
   await tab.evaluate(()=>{delete navigator.mediaDevices.getUserMedia});
   await tab.selectOption('#modelo','luma');
   await esperar(()=>cuadros.length===4 && estadoActual()===0 && salida.width===1254);
   await captura.close();
 }
 async function iris(conGafas=false){
   await tab.selectOption('#modelo','iris');
   await esperar(()=>vest?.piezas?.length>=40 && cuadros.length===4 && !pendientes);
   await tab.uncheck('#auto');
   await tab.waitForTimeout(180);
   if(tab.url().startsWith('file:')){
     assert.ok(await tab.evaluate(()=>cuadros.every(c=>c.width===1254 && c.height===1254)));
     await foto('sin-servidor');
     return;
   }
   const cambios=await tab.evaluate(()=>{
     const muestra=(c,x,y,w,h)=>Array.from(c.getContext('2d').getImageData(x,y,w,h).data).join();
     return [[510,440,60,60],[620,608,80,54],[420,925,50,80]].map(r=>{
       const colores=cuadros.map(c=>muestra(c,...r));return colores.map(t=>colores.indexOf(t));
     });
   });
   assert.deepEqual(cambios,[conGafas?[0,1,2,3]:[0,0,2,2],[0,1,0,1],[0,0,0,0]]);
 }
 await tab.goto(url);await esperar(()=>servidor && cuadros.length===4);
 await radioLunar();
 await iris();
 await click('#escena');
 await tab.keyboard.down('Space');await esperar(()=>estadoActual()===1);
 await tab.keyboard.up('Space');await esperar(()=>estadoActual()===0);
 const popup=tab.waitForEvent('popup');await click('#salida');const ventana=await popup;
 await click('#poses button:nth-child(4)');await esperar(()=>estadoActual()===3 && salida.width===1254);
 await click('#poses button:first-child');await ventana.close();
 await click('[data-panel=capas]');
 await foto('editor');
 await tab.selectOption('#grupo-capa','Accesorios');
 await click('#todo-grupo');await esperar(()=>!pendientes && !vest.piezas.some(p=>p.grupo==='Accesorios'&&p.visible));
 await tab.selectOption('#grupo-capa','Ropa');await click('#todo-grupo');await esperar(()=>!pendientes);
 await tab.selectOption('#grupo-capa','Cabello');await tab.check('#tinte-grupo');
 await click('[data-clave="sel-flequillo"]');
 await tab.locator('[data-clave=capa-tono]').focus();await tab.keyboard.press('End');
 await esperar(()=>!pendientes && vest.piezas.filter(p=>p.grupo==='Cabello').every(p=>p.tono===180));
 await click('#editar-capa .barra-capas button:last-child');await foto('variante');
 await click('[data-panel=ropa]');await click('#conjuntos button:first-child');
 await esperar(()=>!pendientes && vest.piezas.every(p=>p.visible));
 await click('[data-panel=capas]');await click('#alta-capa summary');
 await tab.locator('#crear-capa [name=imagen]').setInputFiles(['iris/capas/pasador-azul.png','luma/ropa/gafas-doradas.svg'].map(n=>path.join(tmp,'personajes',n)));
 await tab.selectOption('#crear-capa [name=grupo]','Efectos');
 await tab.selectOption('#crear-capa [name=estado]','hablando');
 await click('#crear-capa button');
 await esperar(()=>!pendientes && vest.piezas.filter(p=>p.grupo==='Efectos').length===2);
 await click('#editar-capa [aria-label="Enviar hacia atrás"]');
 await esperar(()=>!pendientes && vest.piezas.at(-2).id==='gafas-doradas');
 const marco=await tab.locator('#marco').boundingBox();
 const x=marco.x+marco.width/2,y=marco.y+marco.height/2;
 await tab.mouse.move(x,y);await tab.mouse.down();await tab.mouse.move(x+20,y+14);await tab.mouse.up();
 await esperar(()=>!pendientes && vest.piezas.at(-2).x>631);
 await tab.reload();await esperar(()=>servidor && cuadros.length===4);await iris(true);
 await esperar(()=>vest.piezas.at(-2).x>631);
 await click('[data-panel=capas]');await click('#atras-capa');
 await esperar(()=>!pendientes && vest.piezas.at(-2).x===631);
 await tab.setViewportSize({width:390,height:850});
 assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await tab.goto(pathToFileURL(path.join(tmp,'estudio','index.html')).href);
 await esperar(()=>cuadros.length===4);await radioLunar();
 assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await iris(true);await click('[data-panel=capas]');
 await click('[data-clave=ver-auriculares]');await esperar(()=>!vest.piezas.find(p=>p.id==='auriculares').visible);
 assert.deepEqual(errores,[]);
 console.log('Correcto: Radio lunar, croma, voz simulada, 4 poses, Espacio, salida, capas, color, conjuntos, subir PNG y SVG, ordenar, arrastrar, persistencia, deshacer, ancho móvil y modo local.');
}finally{
 await browser?.close();p.kill();
 fs.rmSync(tmp,{recursive:true,force:true,maxRetries:4});
}
