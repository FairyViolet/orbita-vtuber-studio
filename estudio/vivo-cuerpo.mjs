// Cuerpo del modo Vivo: prepara las capas, las monta en el motor de estudio/vivo/ y calcula la actuación.
// Lo comparten el estudio, la salida de OBS y el taller. Usa las funciones de compositor.js, que debe cargarse antes.
import {armar, media, entre} from './vivo-armado.mjs';
export const RAIZ_VIVO=new URL('vivo/',import.meta.url).href, LADO=1254;
export const mezcla=(a,b,k)=>a+(b-a)*k;
let motor=null;

// ── Imágenes ────────────────────────────────────────────────────────────
// Los recortes del pelo pueden dejar motas sueltas: quietas no se notan, pero con movimiento se separan del dibujo.
function quitarMotas(x,w,h){
  const img=x.getImageData(0,0,w,h), a=img.data, marca=new Int32Array(w*h), pila=new Int32Array(w*h), islas=[];
  for(let i=0;i<w*h;i++){
    if(marca[i] || a[i*4+3]<9) continue;
    let n=1, area=0; pila[0]=i; marca[i]=islas.length+1;
    while(n){
      const q=pila[--n], qx=q%w; area++;
      for(const r of [qx?q-1:-1,qx<w-1?q+1:-1,q-w,q+w]) if(r>=0 && r<w*h && !marca[r] && a[r*4+3]>=9){marca[r]=islas.length+1;pila[n++]=r}
    }
    islas.push(area);
  }
  const corte=Math.max(...islas)*.001;
  if(!islas.some(s=>s<corte)) return;
  for(let i=0;i<w*h;i++) if(marca[i] && islas[marca[i]-1]<corte) a[i*4+3]=0;
  x.putImageData(img,0,0);
}
// Gira y tiñe cada pieza y recorta el margen transparente: muchas capas llegan con el lienzo entero y así se sabe dónde está el dibujo.
const preparadas=new Map();
function preparar(p,img,maquillar,ajuste){
  const clave=[img.src,p.giro ?? 0,filtro(p),maquillar && p.archivo==='capas/'+p.id+'.png' ? JSON.stringify(ajuste) : ''].join('|');
  if(!preparadas.has(clave)) preparadas.set(clave,(async()=>{
    const g=(p.giro ?? 0)*Math.PI/180, w=img.naturalWidth, h=img.naturalHeight, co=Math.abs(Math.cos(g)), se=Math.abs(Math.sin(g)), W=w*co+h*se, H=w*se+h*co;
    const k=Math.min(1,4096/Math.max(W,H)), c=lienzo(Math.max(1,Math.round(W*k)),Math.max(1,Math.round(H*k))), x=c.getContext('2d',{willReadFrequently:true});
    x.translate(c.width/2,c.height/2);x.rotate(g);x.filter=filtro(p);x.drawImage(img,-w*k/2,-h*k/2,w*k,h*k);
    if(maquillar && p.archivo==='capas/'+p.id+'.png'){x.filter='none';x.scale(k,k);maquillar(x,p.id,ajuste)}
    const a=x.getImageData(0,0,c.width,c.height).data; let x0=c.width,y0=c.height,x1=-1,y1=-1;
    for(let y=0,i=3;y<c.height;y++) for(let q=0;q<c.width;q++,i+=4) if(a[i]>8){if(q<x0) x0=q;if(q>x1) x1=q;if(y<y0) y0=y;y1=y}
    if(x1<0) return null;
    x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(c.width,x1+3);y1=Math.min(c.height,y1+3);
    const r=lienzo(x1-x0,y1-y0);r.getContext('2d').drawImage(c,-x0,-y0);
    // Medidas en píxeles del archivo; dx y dy son la distancia del centro del dibujo al centro de la capa.
    return {img:await comoImagen(r),w,ancho:r.width/k,alto:r.height/k,dx:((x0+x1)/2-c.width/2)/k,dy:((y0+y1)/2-c.height/2)/k};
  })());
  return preparadas.get(clave);
}
async function comoImagen(c){
  const url=URL.createObjectURL(await new Promise(ok=>c.toBlob(ok))), n=new Image();
  n.src=url;await n.decode();URL.revokeObjectURL(url);return n;
}
// Los mechones están recortados uno junto a otro. Al girar se abriría una rendija entre ellos, así que cada uno
// guarda debajo una franja de su vecino. En reposo el dibujo es idéntico.
async function solaparPelo(piezas,imagenes,medidas,W,H,d){
  const frente=piezas.filter(p=>p.grupo==='Cabello' && p.plano!=='fondo' && p.visible && (p.opacidad ?? 1)===1);
  if(!frente.length) return;
  const pelo=lienzo(W,H), x=pelo.getContext('2d',{willReadFrequently:true}), caja=p=>{const w=medidas.get(p.id+':ancho'),h=medidas.get(p.id);return [p.x-w/2,p.y-h/2,w,h]};
  for(const p of frente) x.drawImage(imagenes.get(p.id),...caja(p));
  quitarMotas(x,W,H);
  const r=Math.round(d*.11), hechas=await Promise.all(frente.map(async p=>{
    // La franja puede salirse del marco de la pieza: el marco crece lo mismo por cada lado.
    const [bx,by,bw,bh]=caja(p), img=imagenes.get(p.id), c=lienzo(Math.round(bw)+2*r,Math.round(bh)+2*r), y=c.getContext('2d');
    for(let i=0;i<24;i++) for(const q of [r,r*.5]) y.drawImage(img,r+Math.cos(i*Math.PI/12)*q,r+Math.sin(i*Math.PI/12)*q,bw,bh);
    y.globalCompositeOperation='source-in';y.drawImage(pelo,r-bx,r-by);
    // La pieza entera encima, sin las motas que ya no están en el conjunto.
    const e=lienzo(c.width,c.height), z=e.getContext('2d');
    z.drawImage(pelo,r-bx,r-by);z.globalCompositeOperation='source-in';z.drawImage(img,r,r,bw,bh);
    y.globalCompositeOperation='source-over';y.drawImage(e,0,0);
    return [p.id,await comoImagen(c),bw+2*r,bh+2*r];
  }));
  for(const [id,img,w,h] of hechas){imagenes.set(id,img);medidas.set(id+':ancho',w);medidas.set(id,h)}
}
// Detrás del cuello la melena está vacía. Se rellena con su tono en sombra para que no asome el fondo al girar la cabeza.
async function rellenarNuca(p,cara,imagenes,medidas,[cx,cy],d){
  const img=imagenes.get(p.id), w=medidas.get(p.id+':ancho'), h=medidas.get(p.id), c=lienzo(Math.round(w),Math.round(h)), x=c.getContext('2d',{willReadFrequently:true});
  x.drawImage(img,0,0,c.width,c.height);
  const datos=x.getImageData(0,0,c.width,c.height), a=datos.data, ox=p.x-w/2, oy=p.y-h/2, tono=[0,0,0]; let n=0;
  for(let i=0;i<a.length;i+=64) if(a[i+3]>250){for(let k=0;k<3;k++) tono[k]+=a[i+k];n++}
  if(!n) return;
  // El recorte de la melena puede arrastrar un borde de piel del cuello: se trata como hueco.
  const m=lienzo(1,1).getContext('2d');m.drawImage(imagenes.get(cara.id),0,0,1,1);
  const cr=(r,g,b)=>{const u=r+g+b||1;return [r/u,g/u]}, lejos=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]), piel=cr(...m.getImageData(0,0,1,1).data), pelo=cr(...tono);
  const dePiel=k=>{if(a[k]+a[k+1]+a[k+2]<90) return false;const c=cr(a[k],a[k+1],a[k+2]);return lejos(c,piel)<lejos(c,pelo)*.6};
  const x0=Math.max(0,Math.round(cx-1.35*d-ox)), x1=Math.min(c.width-1,Math.round(cx+1.35*d-ox)), y0=Math.max(0,Math.round(cy-1.2*d-oy)), y1=Math.min(c.height-1,Math.round(cy+.95*d-oy));
  for(let fy=y0;fy<=y1;fy++){
    let i=x0,f=x1; const op=q=>{const k=(fy*c.width+q)*4;return a[k+3]>200 && !dePiel(k)};
    while(i<f && !op(i)) i++; while(f>i && !op(f)) f--;
    for(let q=i;q<f;q++){const k=(fy*c.width+q)*4, v=dePiel(k)?0:a[k+3]/255; if(v<1){for(let j=0;j<3;j++) a[k+j]=a[k+j]*v+tono[j]/n*.42*(1-v);a[k+3]=255}}
  }
  x.putImageData(datos,0,0);imagenes.set(p.id,await comoImagen(c));
}

// ── Actuación ───────────────────────────────────────────────────────────
export const EXPRESIONES={normal:['Normal',{}],alegre:['Alegría',{ojos:.94,sonrisa:.72,ParamBrowLY:.45,ParamBrowRY:.45,ParamMouthForm:1,ParamCheek:.85}],
  pensativo:['Pensando',{ojos:.82,ParamBrowLY:-.35,ParamBrowRY:-.35,ParamBrowLAngle:-.45,ParamBrowRAngle:-.45,ParamMouthForm:-.38,ParamEyeBallX:.35,ParamEyeBallY:.4}],
  guino:['Guiño',{ParamEyeLOpen:0,ParamEyeLSmile:1,ParamEyeRSmile:.4,ParamBrowRY:.45,ParamMouthForm:.92,ParamCheek:.72}],
  dormido:['Sueño',{ojos:.3,ParamBrowLY:-.28,ParamBrowRY:-.28,ParamBrowLAngle:.45,ParamBrowRAngle:.45,ParamMouthForm:-.1,ParamAngleY:-8}],
  timido:['Timidez',{ojos:.9,sonrisa:.25,ParamBrowLAngle:.55,ParamBrowRAngle:.55,ParamMouthForm:-.2,ParamCheek:1,ParamAngleY:-7,ParamAngleZ:7,ParamEyeBallX:-.5}],
  sorpresa:['Sorpresa',{ojos:1.2,ParamBrowLY:.9,ParamBrowRY:.9,ParamMouthForm:-.25,ParamMouthOpenY:.6,ParamMouthFunnel:.7}],
  picaro:['Picardía',{ojos:.7,sonrisa:.45,ParamBrowLY:.4,ParamBrowRY:-.22,ParamMouthForm:.85,ParamMouthX:.5,ParamAngleZ:-5}]};
const onda=(t,n)=>Math.sin(t*Math.PI*2*n)*Math.sin(t*Math.PI);
export const GESTOS={asentir:['Asentir',1300,t=>({ParamAngleY:-15*onda(t,2)})],negar:['Negar',1500,t=>({ParamAngleX:20*onda(t,2.5)})],
  saludar:['Saludar',1800,t=>({ParamAngleZ:13*onda(t,2),ParamBodyAngleZ:4*onda(t,2),ParamAngleY:5*Math.sin(t*Math.PI),ParamArmL:Math.sin(t*Math.PI)**.5*(.8+.2*Math.sin(t*28))})],
  reir:['Reír',1700,t=>({ParamAngleY:7*Math.sin(t*Math.PI)+3*onda(t,7),ParamBodyAngleY:4*onda(t,7),ParamEyeLSmile:Math.sin(t*Math.PI),ParamEyeRSmile:Math.sin(t*Math.PI),ParamMouthForm:Math.sin(t*Math.PI),ParamMouthOpenY:Math.sin(t*Math.PI)*(.45+.3*Math.sin(t*44))})],
  'mirar-izquierda':['Mirar a la izquierda',1900,t=>({ParamAngleX:-22*Math.sin(t*Math.PI),ParamEyeBallX:-.7*Math.sin(t*Math.PI)})],
  'mirar-derecha':['Mirar a la derecha',1900,t=>({ParamAngleX:22*Math.sin(t*Math.PI),ParamEyeBallX:.7*Math.sin(t*Math.PI)})],
  suspirar:['Suspirar',2400,t=>({ParamAngleY:9*Math.sin(t*Math.PI*2),ParamBodyAngleY:4*Math.sin(t*Math.PI*2),ParamMouthOpenY:.25*Math.sin(t*Math.PI)})],
  'abrir-brazos':['Abrir los brazos',2200,t=>{const k=Math.min(1,Math.sin(t*Math.PI)*1.6);return {ParamArmL:.85*k,ParamArmR:.85*k,ParamAngleY:6*k,ParamBodyAngleY:3*k,ParamMouthForm:.8*k}}],
  bailar:['Bailar',6400,t=>{const k=Math.min(1,Math.sin(t*Math.PI)*4), s=Math.sin(t*Math.PI*16);return {ParamBodyAngleZ:5*k*s,ParamAngleZ:-8*k*s,ParamBodyPosX:.35*k*s,ParamBodyPosY:.35*k*Math.abs(s),ParamArmL:k*(.4+.4*s),ParamArmR:k*(.4-.4*s),ParamEyeLSmile:.6*k,ParamEyeRSmile:.6*k,ParamMouthForm:.9*k}}]};
const SUMAN=/Angle[XYZ]$/;   // giros de cabeza y cuerpo: se suman al reposo; lo demás se sustituye

const nadaMas=matchMedia('(prefers-reduced-motion: reduce)');
// Convierte voz, gestos, cámara y reposo en los valores del personaje. No depende de los botones: la usan el estudio y la salida de OBS.
export class Actor{
  valor={};expresion='normal';gestos=[];boca=0;abierto=1;mira=[0,0];proximaMira=0;
  gesto(id){if(GESTOS[id]) this.gestos.push({id,inicio:performance.now()})}
  calcular(t,dt,{boca:[y,forma]=[0,null],cerrados=false,camara=null,peso=0,raton=null}={}){
  const {valor}=this;
  const q={ParamAngleX:0,ParamAngleY:0,ParamAngleZ:0,ParamBodyAngleX:0,ParamBodyAngleY:0,ParamBodyAngleZ:0,ParamEyeBallX:0,ParamEyeBallY:0,ParamMouthForm:.25,ParamMouthOpenY:0,ParamEyeLSmile:0,ParamEyeRSmile:0,ParamBrowLY:0,ParamBrowRY:0,ParamBrowLAngle:0,ParamBrowRAngle:0,ParamCheek:.22,ParamMouthX:0,ParamMouthFunnel:0,ParamMouthPucker:0,ParamEyeLOpen:1,ParamEyeROpen:1,ParamArmL:0,ParamArmR:0,ParamBodyPosX:0,ParamBodyPosY:0};
  const calma=nadaMas.matches?0:1-peso;
  q.ParamAngleX=calma*(3.2*Math.sin(t*.47)+1.6*Math.sin(t*1.13+1));q.ParamAngleY=calma*(1.8*Math.sin(t*.61+2)+1.1*Math.sin(t*1.37));q.ParamAngleZ=calma*(2.2*Math.sin(t*.39+.6));
  q.ParamBodyAngleX=calma*1.6*Math.sin(t*.47-.5);q.ParamBodyAngleZ=calma*1.1*Math.sin(t*.39);
  q.ParamArmL=calma*(.05+.05*Math.sin(t*.9));q.ParamArmR=calma*(.05+.05*Math.sin(t*.9+.7));
  if(calma && t>this.proximaMira){this.proximaMira=t+1.4+Math.random()*3;this.mira=Math.random()<.5?[0,0]:[Math.random()*.5-.25,Math.random()*.3-.15]}
  q.ParamEyeBallX=calma*this.mira[0];q.ParamEyeBallY=calma*this.mira[1];
  if(raton){q.ParamAngleX+=raton[0]*20;q.ParamAngleY+=raton[1]*15;q.ParamEyeBallX+=raton[0]*.7;q.ParamEyeBallY+=raton[1]*.6;q.ParamBodyAngleX+=raton[0]*5}
  if(camara) for(const k in camara) q[k]=mezcla(q[k] ?? 0,camara[k],peso);
  const poner=e=>{for(const k in e){const v=e[k];if(k==='ojos') {q.ParamEyeLOpen*=v;q.ParamEyeROpen*=v} else if(k==='sonrisa') q.ParamEyeLSmile=q.ParamEyeRSmile=Math.max(v,q.ParamEyeLSmile);else if(SUMAN.test(k) && !k.includes('Brow')) q[k]=(q[k] ?? 0)+v;else if(k==='ParamMouthOpenY') q[k]=Math.max(q[k],v);else if(k==='ParamEyeLOpen') q[k]*=v;else q[k]=v}};
  poner(EXPRESIONES[this.expresion][1]);
  this.gestos=this.gestos.filter(g=>{const s=(t*1000-g.inicio)/GESTOS[g.id][1];if(s<1) poner(GESTOS[g.id][2](Math.max(0,s)));return s<1});
  if(forma) for(const k of ['ParamMouthForm','ParamMouthFunnel','ParamMouthPucker']) q[k]=mezcla(q[k],forma[k],.7);
  // Cada valor va hacia su meta sin saltos: la boca y los párpados rápido, los giros despacio.
  // La cámara y el iPhone ya llegan suavizados: con ellos se responde antes, para que no se note retraso.
  const pronto=1+2.5*peso, paso=r=>dt?1-Math.exp(-r*pronto*dt):1;
  this.boca=mezcla(this.boca,Math.max(y,q.ParamMouthOpenY),paso(26));this.abierto=mezcla(this.abierto,cerrados?0:1,paso(38));
  for(const k in q) if(k!=='ParamMouthOpenY') valor[k]=mezcla(valor[k] ?? q[k],q[k],paso(/Eye(L|R)Open/.test(k)?30:/Mouth/.test(k)?20:/EyeBall/.test(k)?16:11));
  valor.ParamMouthOpenY=this.boca;
  return {...valor,ParamEyeLOpen:valor.ParamEyeLOpen*this.abierto,ParamEyeROpen:valor.ParamEyeROpen*this.abierto};
}
}

// ── Montaje ─────────────────────────────────────────────────────────────
export async function cargarMotor(){
  motor??=await import(RAIZ_VIVO+'motor-live2d.mjs');
  if(!lienzo(1,1).getContext('webgl2')) throw new Error('este navegador no puede usar la gráfica. Actualiza Edge o Chrome.');
  return motor;
}
// Lo que obliga a montar de nuevo. Visibilidad y opacidad se cambian al vuelo, salvo en el pelo, que se solapa.
export const firmar=(id,v)=>v.modelo?JSON.stringify([id,v.modelo.archivo,v.modelo.acabado,(v.modelo.accesorios ?? []).map(a=>[a.id,a.archivo,a.hueso])]):JSON.stringify([id,v.maquillaje,v.piezas.map(({visible,opacidad,nombre,procedencia,...p})=>p.grupo==='Cabello'?[p,visible,opacidad]:p),(v.puesto ?? []).map(p=>v.prendas[p])]);
export async function montarCuerpo(id,v,w=LADO,h=LADO){
  await cargarMotor();
  if(v.modelo) return (await import('./modelo3d.mjs')).montarModelo(id,v,w,h);
  const maquillar=v.maquillaje && await perfilMaquillaje(id);
  const raiz='../personajes/'+id+'/', imagenes=new Map(), medidas=new Map();
  const todas=[...v.piezas,...(v.puesto ?? []).map(p=>v.prendas[p] && {...v.prendas[p],id:'prenda:'+p}).filter(Boolean)];
  const listas=new Map((await Promise.all(todas.map(async p=>{
    const img=await cargarImagen(raiz+p.archivo), r=img && await preparar(p,img,maquillar,v.maquillaje); if(!r) return;
    const e=p.ancho/r.w, q={...p,x:p.x+r.dx*e,y:p.y+r.dy*e,ancho:r.ancho*e,giro:0};
    imagenes.set(p.id,r.img);medidas.set(p.id,r.alto*e);medidas.set(p.id+':ancho',q.ancho);return [p.id,q];
  }))).filter(Boolean));
          const piezas=v.piezas.map(p=>listas.get(p.id)).filter(Boolean), ojos=media(piezas.filter(p=>p.grupo==='Ojos' && p.estado==='abiertos')), labios=media(piezas.filter(p=>p.grupo==='Boca')), d=Math.max(40,labios[1]-ojos[1]), cara=piezas.filter(p=>p.grupo==='Rostro').sort((a,b)=>b.ancho-a.ancho)[0];
  await Promise.all([solaparPelo(piezas,imagenes,medidas,w,h,d),...piezas.filter(p=>p.grupo==='Cabello' && p.plano==='fondo').map(p=>rellenarNuca(p,cara,imagenes,medidas,[labios[0],labios[1]+.75*d],d))]);
  const armado=armar({...v,piezas,prendas:Object.fromEntries((v.puesto ?? []).map(p=>[p,listas.get('prenda:'+p)]).filter(x=>x[1]))},medidas,w,h,{detras:zonasDetras,medio:zonasMedio,frente:zonasFrente});
  const opciones={manifest:armado.rig,autoPlay:false,autoBlink:false,cursorFollow:false,resolveAssetUrl:s=>s,loadImage:async s=>imagenes.get(s),renderOptions:{backgroundStyle:'transparent'},view:{zoom:1,panX:0,panY:0},onError:e=>console.error(e)};
  const tela=lienzo(w,h);tela.className='tela-viva';medirTela(tela,w,h);document.body.append(tela);
  let jugador; try{jugador=await motor.createPlayer(tela,opciones)}catch(e){soltarTela(tela);throw e}
  return new Cuerpo(jugador,tela,armado.capas,w,h);
}
function medirTela(c,w,h){const d=Math.min(2,devicePixelRatio||1);c.style.width=w/d+'px';c.style.height=h/d+'px'}
function soltarTela(c){if(!c) return;c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();c.remove()}
export class Cuerpo{
  plano='';
  finura=1;   // parte de la resolución del dibujo que se pinta: 1 es entera
  constructor(jugador,tela,capas,w,h){Object.assign(this,{jugador,tela,capas,w,h})}
  // Visibilidad, opacidad y estados se cambian sin volver a montar nada.
  sincronizar(v,n){
    const clave=n+JSON.stringify(v.piezas.map(p=>[p.id,p.visible,p.opacidad]));
    if(clave===this.plano) return;
    this.plano=clave;
    const ahora=new Map(v.piezas.map(p=>[p.id,p]));
    for(const c of this.capas){
      const p=ahora.get(c.pieza.id) ?? c.pieza;
      this.jugador.setPartState(c.id,{visible:!!p.visible && (c.propio || posesCapa[p.estado].includes(n)),opacity:p.opacidad ?? 1});
    }
  }
  medir(){medirTela(this.tela,this.w*this.finura,this.h*this.finura)}
  pintar(valores,dt,t){this.medir();this.jugador.setParams(valores);this.jugador.step(dt,t)}
  soltar(){this.jugador.destroy();soltarTela(this.tela)}
}
