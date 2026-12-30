// Recorrido opcional del directo: 2D, 3D, salida para OBS, relieve guardado, teclado y color sin filtros.
// Trabaja en una copia temporal con Playwright y un navegador local. No abre ningún micrófono real.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import dgram from 'node:dgram';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {RAIZ} from './vestuario.mjs';
import {navegador} from './captura.mjs';
const pw=createRequire(import.meta.url)(process.env.ORBITA_PLAYWRIGHT||'playwright');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'orbita-directo-'));
for(const dir of ['personajes','estudio','relieve']) fs.cpSync(path.join(RAIZ,dir),path.join(tmp,dir),{recursive:true,filter:f=>!/historial|exportados|\.editando|arte$|\.glb$/.test(f)});
const p=spawn(process.execPath,[path.join(RAIZ,'herramientas','servidor.mjs')],{env:{...process.env,ORBITA_RAIZ:tmp,ORBITA_PUERTO:'4366',ORBITA_CARA_PUERTO:'4367',ORBITA_CARA_DESTINO:'4368'},windowsHide:true});
let b;
try{
  const url=String((await once(p.stdout,'data'))[0]).match(/http:\/\/[^\s]+/)[0], errores=[];
  b=await pw.chromium.launch({executablePath:navegador(),args:['--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
  const contexto=await b.newContext({viewport:{width:1280,height:860}});contexto.setDefaultTimeout(15000);
  const abrir=async r=>{const t=await contexto.newPage();t.on('pageerror',e=>errores.push(e.message));await t.goto(new URL(r,url).href);return t};
  const foto=async(t,n)=>{if(process.env.ORBITA_VISTAS) await t.screenshot({path:path.join(process.env.ORBITA_VISTAS,n+'.png'),omitBackground:true})};
  const e=await abrir('/estudio/index.html');
  await e.waitForFunction(()=>servidor && cuadros.length===4);
  await e.selectOption('#modelo','luma');await e.waitForFunction(()=>vest?.prendas?.['gafas-doradas'] && cuadros.length===4);
  await e.uncheck('#auto');
  const o=await abrir('/estudio/salida.html');
  await o.waitForFunction(()=>personaje==='luma' && cuadros.length===4);

  // 2D: transparente, sigue la voz y la ropa.
  const pixel=(t,x,y,sel='canvas:first-child')=>t.locator('#actor '+sel).evaluate((c,[x,y])=>Array.from(c.getContext('2d').getImageData(x,y,1,1).data),[x,y]);
  assert.equal((await pixel(o,2,2))[3],0);
  assert.equal(await o.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor+getComputedStyle(document.getElementById('escena')).backgroundImage),'rgba(0, 0, 0, 0)none');
  await e.click('#poses button:nth-child(2)');await o.waitForFunction(()=>cuadroActual()===1);
  await e.click('#poses button:nth-child(1)');await o.waitForFunction(()=>cuadroActual()===0);
  await e.bringToFront();
  await e.keyboard.down('Space');await o.waitForFunction(()=>cuadroActual()===1);
  await e.keyboard.up('Space');await o.waitForFunction(()=>cuadroActual()===0);
  await e.check('#fondo-obs');await o.waitForFunction(()=>escena.dataset.fondo==='radio');
  await e.uncheck('#fondo-obs');await o.waitForFunction(()=>!escena.dataset.fondo);
  await foto(o,'obs-2d');

  // Teclado: tras el ratón, Espacio habla; con el tabulador, pulsa el botón.
  await e.locator('#poses button').nth(1).click();await e.locator('#poses button').first().click();
  await e.keyboard.press('Tab');
  assert.equal(await e.evaluate(()=>document.activeElement===botones[1]),true);
  await e.keyboard.press('Space');assert.equal(await e.evaluate(()=>pose),1);
  await e.locator('#poses button').first().click();

  // 3D con ropa puesta.
  const firma=t=>t.evaluate(()=>{const v=document.querySelector('#actor canvas:nth-child(2)'),c=lienzo(300,300),x=c.getContext('2d');x.drawImage(v,0,0,300,300);return Array.from(x.getImageData(0,0,300,300).data)});
  const distinto=(a,b)=>a.reduce((s,v,i)=>s+(Math.abs(v-b[i])>24),0);
  // La captura se hace justo después de dibujar, dentro del mismo cuadro de animación.
  const captura=(t,estado,giro=0)=>t.evaluate(([n,giro])=>{const v=vol;v.dibujar(n,{giro});const c=lienzo(300,300),x=c.getContext('2d');x.drawImage(v.lienzo,0,0,300,300);return Array.from(x.getImageData(0,0,300,300).data)},[estado,giro]);
  await e.click('[data-vista="3d"]');
  await e.waitForFunction(()=>document.getElementById('volumen') && !document.getElementById('volumen').hidden && escenario.style.visibility==='hidden');
  await o.waitForFunction(()=>vol && !vol.lienzo.hidden && cuadros.length===4);
  const frente=await captura(o,0);
  assert.equal(frente[3],0,'la esquina 3D es transparente');
  assert.ok(frente.filter((v,i)=>i%4===3 && v>200).length>20000,'el personaje ocupa la escena');
  assert.ok(distinto(frente,await captura(o,1))>60,'la boca cambia');
  assert.ok(distinto(frente,await captura(o,0,20))>3000,'gira');
  await e.click('[data-panel=ropa]');await e.click('[data-clave="p-gafas-doradas"]');
  await o.waitForFunction(()=>vest?.puesto.includes('gafas-doradas') && leido===JSON.stringify(vest));
  await o.waitForTimeout(300);
  assert.ok(distinto(frente,await captura(o,0))>200,'las gafas aparecen en 3D');
  await foto(e,'estudio-3d');await foto(o,'obs-3d');
  await e.click('[data-clave="a-gafas-doradas"]');
  await e.waitForFunction(()=>escenario.style.visibility==='');
  await e.click('[data-clave="a-gafas-doradas"]');await e.waitForFunction(()=>escenario.style.visibility==='hidden');
  const caja=await e.locator('#actor').boundingBox(), cx=caja.x+caja.width/2, cy=caja.y+caja.height/2;
  await e.mouse.move(cx,cy);await e.mouse.down();await e.mouse.move(cx+100,cy);await e.mouse.up();
  await o.waitForFunction(()=>Math.abs(vista().giro-12)<1.5);

  // El Taller guarda el relieve y el directo lo recibe sin recargar.
  const sinEsculpir=await captura(o,0,15);
  const t=await abrir('/relieve/index.html?personaje=luma');
  await t.waitForSelector('#directo:enabled');
  await t.click('[data-modo=elevar]');await t.locator('#fuerza').fill('100');
  const a=await t.locator('#lienzo').boundingBox();
  for(let i=0;i<14;i++) await t.mouse.click(a.x+a.width/2,a.y+a.height*.5);
  await t.click('[data-acabado="3d"]');await t.click('[data-estilo=luna]');await t.click('#directo');
  await t.waitForFunction(()=>document.getElementById('nota').textContent.startsWith('Guardado'));
  await o.waitForFunction(()=>relieve?.estilo==='luna');
  assert.ok(distinto(sinEsculpir,await captura(o,0,15))>300,'el relieve esculpido llega a OBS');
  // Un archivo dañado no bloquea ni pierde la escultura abierta.
  const png=fs.readFileSync(path.join(tmp,'personajes/luma/png/reposo.png'));
  const alturas=()=>t.evaluate(async()=>{const d=new Promise(ok=>{const v=URL.createObjectURL;URL.createObjectURL=b=>{URL.createObjectURL=v;ok(b.text());return v(b)}});document.getElementById('proyecto').click();return JSON.parse(await d).alturas});
  const cargado=n=>t.waitForFunction(n=>document.getElementById('origen').textContent.startsWith(n) && !document.getElementById('proyecto').disabled,n);
  await t.setInputFiles('#archivo',{name:'mio.png',mimeType:'image/png',buffer:png});await cargado('retrato');
  await t.click('[data-modo=elevar]');await t.mouse.click(a.x+a.width/2,a.y+a.height*.5);
  const mia=await alturas();
  await t.setInputFiles('#archivo',{name:'roto.png',mimeType:'image/png',buffer:Buffer.from('no es un png')});
  await t.waitForFunction(()=>/No se pudo abrir/.test(document.getElementById('nota').textContent));
  assert.ok(await t.locator('#proyecto').isEnabled());assert.equal(await alturas(),mia);
  await t.click('#cargar');await cargado('luma');
  await t.setInputFiles('#archivo',{name:'mio.png',mimeType:'image/png',buffer:png});await cargado('retrato');
  assert.equal(await alturas(),mia);
  await t.close();

  // Micrófono simulado por el navegador, por el mismo camino que uno físico.
  await e.bringToFront();await e.click('[data-panel=directo]');await e.locator('#umbral').fill('0.3');
  await e.click('#mic');await o.waitForFunction(()=>cuadroActual()===1);
  await e.click('#mic');await o.waitForFunction(()=>cuadroActual()===0);
  // iPhone simulado: espera el saludo y responde con gestos en el formato de iFacialMocap.
  const tel=dgram.createSocket('udp4');await new Promise(ok=>tel.bind(4368,'127.0.0.1',ok));
  let gesto=[0,0,0,0,0];
  const saludo=once(tel,'message');
  await e.selectOption('#cara-app','ifacial');await e.locator('#cara-ip').fill('127.0.0.1');await e.click('#cara-boton');
  assert.match(String((await saludo)[0]),/^iFacialMocap_sahuasouryya/);
  const reloj=setInterval(()=>{const [x,y,z,b,j]=gesto;tel.send(`mouthSmile_R&0|eyeBlink_L&${j}|eyeBlink_R&${j}|jawOpen&${b}|=head#${x},${y},${z},0,0,-.6|rightEye#0,0,0|leftEye#0,0,0|`,4367,'127.0.0.1')},16);
  await o.waitForFunction(()=>cara.dato && cuadroActual()===0);
  gesto=[6,20,8,50,0];await o.waitForFunction(()=>cuadroActual()===1 && cara.giro>18 && cara.inclinacion>5 && cara.ladeo>7);
  gesto=[0,0,0,0,90];await o.waitForFunction(()=>cuadroActual()===2 && Math.abs(cara.giro)<2);
  clearInterval(reloj);await o.waitForFunction(()=>!cara.dato && cuadroActual()===0);
  await e.click('#cara-boton');tel.close();
  await foto(e,'panel-directo');
  await e.click('[data-panel=obs]');await foto(e,'panel-obs');
  assert.match(await e.innerText('#obs-direccion'),/127\.0\.0\.1:\d+\/estudio\/salida\.html/);
  await e.locator('#obs-puerto').fill('9');await e.click('#obs-entrar button');
  await e.waitForFunction(()=>/No encuentro OBS|no respondió/.test(document.getElementById('aviso-obs').textContent));

  // Safari: el color calculado a mano debe parecerse al filtro del navegador.
  const dif=await e.evaluate(()=>{
    const img=cuadros[0], pinta=()=>{const c=lienzo(400,400);pintarTenido(c.getContext('2d'),{tono:80,saturacion:1.4,brillo:.9},img,0,0,400,400);return c.getContext('2d').getImageData(0,0,400,400).data};
    const x=pinta(), d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'filter');
    delete CanvasRenderingContext2D.prototype.filter;
    const y=pinta();Object.defineProperty(CanvasRenderingContext2D.prototype,'filter',d);
    let s=0,n=0;for(let i=0;i<x.length;i+=4) if(x[i+3]===255 && y[i+3]===255){n++;s+=Math.max(...[0,1,2].map(k=>Math.abs(x[i+k]-y[i+k])))}
    return s/n;
  });
  assert.ok(dif<3,'diferencia media '+dif);
  // Al cerrar el estudio, OBS conserva al personaje con la boca cerrada.
  await e.close();await o.waitForFunction(()=>!estado.estudio && cuadroActual()===0);
  const f=await contexto.newPage();f.on('pageerror',x=>errores.push(x.message));
  await f.goto(pathToFileURL(path.join(tmp,'estudio/index.html')).href);await f.waitForFunction(()=>cuadros.length===4);
  await f.setViewportSize({width:390,height:800});
  assert.ok(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'ancho móvil');
  assert.deepEqual(errores,[]);
  console.log('Correcto: 2D y 3D, salida transparente, ropa en 3D, relieve, archivo dañado, teclado, micrófono e iPhone simulados, panel OBS y color sin filtros. Diferencia de color '+dif.toFixed(2)+'.');
}finally{await b?.close();p.kill();await new Promise(r=>setTimeout(r,300));fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5})}
