// Cola de un solo trabajo. El cliente no elige rutas, comandos, scripts ni archivos de Blender.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {RAIZ} from './vestuario.mjs';

const programa=fileURLToPath(new URL('./render.py',import.meta.url));
const raiz=path.join(RAIZ,'renders');
let activo;
export function blender(){
  const dir=path.join(process.env.ProgramFiles??'C:/Program Files','Blender Foundation');
  const versiones=fs.existsSync(dir)?fs.readdirSync(dir).filter(n=>/^Blender \d+\.\d+$/.test(n)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true})):[];
  return [process.env.ORBITA_BLENDER,...versiones.map(v=>path.join(dir,v,'blender.exe')),'/usr/bin/blender','/Applications/Blender.app/Contents/MacOS/Blender'].find(f=>f && fs.existsSync(f));
}
export function validarAlturas(base64){
  const alturas=Buffer.from(String(base64),'base64');
  if(alturas.length!==193*193*4) throw Error('Tamaño de malla incorrecto.');
  for(let i=0;i<alturas.length;i+=4){
    const z=alturas.readFloatLE(i);
    if(!Number.isFinite(z)||z<0||z>1) throw Error('Altura fuera de rango.');
  }
  return alturas;
}
// Carpetas de trabajos terminados, de la más nueva a la más vieja. Lo demás que haya en renders/ no se toca.
const GUARDAR=3;
function trabajos(){
  if(!fs.existsSync(raiz))return [];
  return fs.readdirSync(raiz,{withFileTypes:true}).filter(d=>d.isDirectory()&&/^\d{13}-[a-zA-Z0-9_-]{6}$/.test(d.name)).map(d=>d.name).sort().reverse();
}
export function resumenRenders(){
  const lista=trabajos(),mb=n=>Math.round(n.flatMap(d=>fs.readdirSync(path.join(raiz,d)).map(f=>fs.statSync(path.join(raiz,d,f)).size)).reduce((s,x)=>s+x,0)/1e6);
  return {total:lista.length,mb:mb(lista),sobran:Math.max(0,lista.length-GUARDAR),mbSobran:mb(lista.slice(GUARDAR))};
}
export function limpiarRenders(){
  if(activo)throw Error('Espera a que termine el render.');
  for(const d of trabajos().slice(GUARDAR))fs.rmSync(path.join(raiz,d),{recursive:true,force:true});
  return resumenRenders();
}
export function validarAcabado(valor='3d'){
  if(!['2d','3d'].includes(valor))throw Error('Acabado no válido.');
  return valor;
}
const esPng=(b,lado)=>b.length>=33 && b.subarray(0,8).toString('hex')==='89504e470d0a1a0a' && b.readUInt32BE(16)===lado && b.readUInt32BE(20)===lado && b[25]===6;
// Láminas planas del modo Capas 2D, de atrás hacia delante. Los archivos se numeran aquí: el nombre solo se usa dentro de Blender.
function validarCapas(d){
  if(!Array.isArray(d.hojas) || !d.hojas.length || d.hojas.length>80)throw Error('Número de capas no válido.');
  const lado=Math.min(2048,d.lado);
  const hojas=d.hojas.map(h=>{
    if(typeof h?.nombre!=='string' || !/^[\p{L}\d ·-]{1,60}$/u.test(h.nombre))throw Error('Nombre de capa no válido.');
    const png=Buffer.from(String(h.png),'base64');
    if(!esPng(png,lado))throw Error('Capa PNG incorrecta.');
    return {nombre:h.nombre,png};
  });
  return {ajustes:{acabado:'capas',lado:d.lado,muestras:d.muestras,hojas:hojas.map((h,i)=>({nombre:h.nombre,archivo:'capa-'+String(i+1).padStart(2,'0')+'.png'}))},hojas};
}
export function validar(d){
  if(d.acabado==='capas'){
    if(![768,1254,2048,4096].includes(d.lado)||![8,32,64,128].includes(d.muestras)) throw Error('Resolución o muestras no válidas.');
    return validarCapas(d);
  }
  const ajustes={acabado:validarAcabado(d.acabado)};
  for(const [k,[min,max]] of Object.entries({giro:[-30,30],inclinacion:[-18,18],zoom:[60,155],luz:[-90,90],potencia:[0,180],borde:[0,200],prof:[0,150],suavidad:[10,100]})){
    if(!Number.isFinite(d[k]) || d[k]<min || d[k]>max) throw Error('Valor incorrecto de '+k);
    ajustes[k]=d[k];
  }
  if(![768,1254,2048,4096].includes(d.lado)||![8,32,64,128].includes(d.muestras)) throw Error('Resolución o muestras no válidas.');
  if(!['estudio','luna','atardecer'].includes(d.estilo)) throw Error('Estilo no válido.');
  const alturas=validarAlturas(d.alturas);
  const png=Buffer.from(String(d.png),'base64');
  if(png.length<33||png.length>10000000||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||png.readUInt32BE(16)!==1254||png.readUInt32BE(20)!==1254||png[25]!==6)throw Error('Textura PNG incorrecta.');
  return {ajustes:{...ajustes,lado:d.lado,muestras:d.muestras,estilo:d.estilo},alturas,png};
}
export function pararRender(){activo?.kill()}
export function resultado(ruta,res){
  const m=ruta.match(/^\/api\/render\/([0-9]{13}-[a-zA-Z0-9_-]{6})\/(render.png|escena.blend)$/);
  if(!m || !['render.png','escena.blend'].includes(m[2]))return res.writeHead(404).end();
  const f=path.join(raiz,m[1],m[2]);
  if(!fs.existsSync(f)) return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':m[2]==='render.png'?'image/png':'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
  fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res);
}
export function renderizar(d,res){
  if(activo)throw Error('Ya hay un render en marcha. Espera a que termine.');
  const exe=blender();
  if(!exe)throw Error('No se encuentra Blender. Revisa ORBITA_BLENDER.');
  const {ajustes,alturas,png,hojas}=validar(d);
  fs.mkdirSync(raiz,{recursive:true});
  const dir=fs.mkdtempSync(path.join(raiz,Date.now()+'-'));
  if(hojas)hojas.forEach((h,i)=>fs.writeFileSync(path.join(dir,ajustes.hojas[i].archivo),h.png));
  else{
    fs.writeFileSync(path.join(dir,'textura.png'),png);
    fs.writeFileSync(path.join(dir,'altura.bin'),alturas);
  }
  fs.writeFileSync(path.join(dir,'ajustes.json'),JSON.stringify(ajustes,null,2));
  const p=spawn(exe,['--background','--factory-startup','--disable-autoexec','--python-exit-code','1','--python',programa,'--',dir],{windowsHide:true,stdio:['ignore','pipe','pipe']});
  activo=p;
  res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store'});
  const enviar=obj=>{if(!res.destroyed)res.write(JSON.stringify(obj)+'\n')};
  enviar({paso:'Iniciando Blender…'});
  const inicio=Date.now();
  let log='',resto='',gpu='',error='';
  p.stderr.on('data',b=>{log=(log+b).slice(-5000)});
  p.stdout.setEncoding('utf8');
  p.stdout.on('data',s=>{
    log=(log+s).slice(-5000);
    const lineas=(resto+s).split(/[\r\n]/);resto=lineas.pop();
    for(const l of lineas){
      if(l.startsWith('GPU_ORBITA ')){gpu=l.slice(11);enviar({paso:gpu+' · preparando escena'})}
      const muestras=l.match(/Sample (\d+)\/(\d+)/);
      if(muestras)enviar({paso:gpu+' · muestra '+muestras[1]+' de '+muestras[2]});
      if(l.startsWith('ERROR_ORBITA '))error=l.slice(13);
    }
  });
  res.once('close',()=>{if(!res.writableEnded)p.kill()});
  p.once('error',e=>{error=e.message});
  p.once('close',code=>{
    activo=null;
    if(code===0 && gpu && ['render.png','escena.blend'].every(f=>fs.existsSync(path.join(dir,f)))){
      enviar({fin:true,gpu,carpeta:path.basename(dir),segundos:Math.round((Date.now()-inicio)/1000)});
    }else{
      fs.writeFileSync(path.join(dir,'diagnostico.txt'),log);
      enviar({error:error||'Blender no completó el render. Revisa renders/'+path.basename(dir)+'/diagnostico.txt'});
    }
    res.end();
  });
}
