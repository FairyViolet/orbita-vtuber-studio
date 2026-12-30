// Taller · Capas 2D. Posa al personaje con el motor del modo Vivo y separa el dibujo en láminas planas para Blender.
import {faltaPara} from '../estudio/vivo-armado.mjs';
import {Actor, EXPRESIONES, montarCuerpo} from '../estudio/vivo-cuerpo.mjs';
const $=id=>document.getElementById(id), tela=$('lienzo2d'), x=tela.getContext('2d');
const TINTAS={ciruela:'#2a0f2b',negra:'#0b070d',blanca:'#ffffff',rosa:'#ff8fc4'};
// [nombre, mínimo, máximo, valor de frente, unidad]
const CONTROLES={cabeza:{giro2d:['Girar',-30,30,0,'°'],altura2d:['Subir o bajar',-20,20,0,'°'],ladeo2d:['Ladear',-20,20,0,'°'],cuerpo2d:['Cuerpo',-10,10,0,'°']},
  rasgos:{mirax:['Mirada a los lados',-100,100,0,' %'],miray:['Mirada arriba o abajo',-100,100,0,' %'],ojoD:['Ojo derecho',0,120,100,' %'],ojoI:['Ojo izquierdo',0,120,100,' %'],boca2d:['Abrir la boca',0,100,0,' %'],sonrisa2d:['Sonrisa',-100,100,25,' %']},
  trazo:{contorno:['Contorno',0,100,30,' %'],sombra2d:['Sombra entre capas',0,100,45,' %']}};
const todos=Object.assign({},...Object.values(CONTROLES)), valor=k=>Number($(k).value);
let cuerpo=null, vest=null, id='', expresion='normal', tinta='ciruela', activo=false, turno=0, pendientes=0, reloj, laminas=[];

for(const [zona,lista] of Object.entries(CONTROLES)) $(zona).replaceChildren(...Object.entries(lista).map(([k,[n,min,max,v]])=>{
  const l=document.createElement('label'), o=document.createElement('output'), i=Object.assign(document.createElement('input'),{type:'range',id:k});
  Object.assign(i,{min,max,value:v});i.defaultValue=v;o.id=k+'-v';l.append(n+' ',o,i);i.oninput=mover;return l;
}));
const chip=(texto,v,grupo,hacer)=>{const b=Object.assign(document.createElement('button'),{textContent:texto,value:v,onclick:()=>{hacer(v);marcar();mover()}});grupo.append(b)};
for(const [k,[n]] of Object.entries(EXPRESIONES)) chip(n,k,$('caras2d'),v=>{expresion=v});
for(const k in TINTAS){chip(k[0].toUpperCase()+k.slice(1),k,$('tintas'),v=>{tinta=v});$('tintas').lastChild.style.setProperty('--tono',TINTAS[k])}
function marcar(){for(const [g,v] of [['caras2d',expresion],['tintas',tinta]]) for(const b of $(g).children) b.setAttribute('aria-pressed',b.value===v)}
marcar();
$('frente2d').onclick=()=>{for(const k in {...CONTROLES.cabeza,...CONTROLES.rasgos}) $(k).value=$(k).defaultValue;expresion='normal';marcar();mover()};

function valores(){
  const [ax,ay,az,b]=['giro2d','altura2d','ladeo2d','cuerpo2d'].map(valor), a=new Actor();
  a.expresion=expresion;a.proximaMira=Infinity;
  const q=a.calcular(0,0,{peso:1}), suma=(k,v)=>{q[k]=(q[k] ?? 0)+v};
  suma('ParamAngleX',ax);suma('ParamAngleY',ay);suma('ParamAngleZ',az);suma('ParamBodyAngleX',b);suma('ParamBodyAngleZ',b*.4);
  suma('ParamEyeBallX',valor('mirax')/100);suma('ParamEyeBallY',valor('miray')/100);
  // Derecha e izquierda son las que se ven en pantalla.
  q.ParamEyeLOpen*=valor('ojoD')/100;q.ParamEyeROpen*=valor('ojoI')/100;
  q.ParamMouthOpenY=Math.max(q.ParamMouthOpenY,valor('boca2d')/100);suma('ParamMouthForm',(valor('sonrisa2d')-25)/100);
  for(const k of ['ParamMouthForm','ParamEyeBallX','ParamEyeBallY']) q[k]=Math.max(-1,Math.min(1,q[k]));
  return q;
}
function mover(){
  for(const [k,c] of Object.entries(todos)) $(k+'-v').textContent=$(k).value+c[4];
  $('resultado').hidden=true;pendientes=34;if(!reloj) paso();
}
// Mientras el pelo se asienta se ve el dibujo entero; al quedar quieto se separan las láminas con contorno y sombras.
function paso(){
  reloj=null;
  if(!cuerpo || !activo) return;
  try{
    const q=valores();cuerpo.sincronizar(vest,0);
    for(let i=0;i<2;i++) cuerpo.pintar(q,1/30,0);
    if(--pendientes>0){x.clearRect(0,0,tela.width,tela.height);x.drawImage(cuerpo.tela,0,0,tela.width,tela.height);reloj=setTimeout(paso,15);return}
    laminas=separar(tela.width);componerEn(x,laminas);
    document.dispatchEvent(new Event('capas2d'));
  }catch(e){console.error(e);aviso('No pude preparar las capas: '+e.message)}
}
const componerEn=(y,lista)=>{y.clearRect(0,0,y.canvas.width,y.canvas.height);for(const l of lista) y.drawImage(l.lienzo,0,0)};
const tenir=(c,color)=>{const y=c.getContext('2d');y.globalCompositeOperation='source-in';y.fillStyle=color;y.fillRect(0,0,c.width,c.height);y.globalCompositeOperation='source-over';return c};
function separar(lado,paraBlender){
  const {jugador,capas,tela:gl}=cuerpo, params=jugador.getParams(), partes=jugador.getManifest().parts;
  const visibles=capas.filter(c=>jugador.partStates[c.id]?.visible), grupos=[];
  const nombre=p=>p.grupo ?? 'Ropa', deCara=n=>['Ojos','Boca','Cejas','Maquillaje'].includes(n);
  // Se unen las piezas seguidas del mismo grupo, sin alterar el orden del dibujo.
  for(const c of visibles){const n=nombre(c.pieza), u=grupos.at(-1);u?.nombre===n?u.ids.push(c.id):grupos.push({nombre:n,plano:c.pieza.plano,ids:[c.id]})}
  const medida={width:lado,height:lado}, hojas=[];
  try{
    for(const g of grupos){
      jugador.renderer.updatePartState(Object.fromEntries(partes.map(p=>[p.id,{...jugador.partStates[p.id],visible:g.ids.includes(p.id)}])));
      jugador.renderer.render(params,{...jugador.renderOptions,timeSec:0},medida);
      const c=lienzo(lado,lado);c.getContext('2d').drawImage(gl,0,0,lado,lado);hojas.push({...g,lienzo:c});
    }
  }finally{jugador.renderer.updatePartState(Object.fromEntries(partes.map(p=>[p.id,jugador.partStates[p.id]])))}
  const salida=[], fuerza=valor('sombra2d')/100, s=lado/1254, suma=lienzo(lado,lado), y=suma.getContext('2d'), base=partes.find(p=>p.role==='face_base')?.id;
  hojas.forEach((h,i)=>{
    const proyecta=i && fuerza && !deCara(h.nombre) && h.plano!=='fondo' && (h.nombre!=='Rostro' || h.ids.includes(base)) && !['Cuerpo','Efectos'].includes(h.nombre);
    if(proyecta){
      // Sombra de borde duro, como en la animación: cae hacia abajo y solo sobre lo que ya hay dibujado.
      const c=tenir((()=>{const c=lienzo(lado,lado);c.getContext('2d').drawImage(h.lienzo,4*s,(h.nombre==='Rostro'?30:13)*s);return c})(),'#3b1038'), z=c.getContext('2d');
      z.globalCompositeOperation='destination-in';z.drawImage(suma,0,0);
      const t=lienzo(lado,lado), w=t.getContext('2d');// Blender mezcla la luz de otra forma: con más opacidad la sombra se ve igual que aquí.
      w.globalAlpha=paraBlender?1-(1-fuerza*.6)**1.6:fuerza*.6;w.drawImage(c,0,0);
      salida.push({nombre:'Sombra de '+h.nombre,lienzo:t});
    }
    y.drawImage(h.lienzo,0,0);salida.push(h);
  });
  const g=valor('contorno')/100*14*s;
  if(g>.2){
    const c=lienzo(lado,lado), z=c.getContext('2d');
    for(let i=0;i<32;i++) z.drawImage(suma,Math.cos(i*Math.PI/16)*g,Math.sin(i*Math.PI/16)*g);
    salida.unshift({nombre:'Contorno',lienzo:tenir(c,TINTAS[tinta])});
  }
  const veces={};
  for(const l of salida){const n=veces[l.nombre]=(veces[l.nombre] ?? 0)+1;if(n>1) l.nombre+=' '+n}
  return salida;
}
const aviso=t=>{$('nota').textContent=t};
async function preparar(nuevo){
  const mio=++turno, v=await leerVestuario(nuevo).catch(()=>null), faltan=faltaPara(v);
  if(mio!==turno) return false;
  if(v?.modelo) throw new Error(`${personajes[nuevo] ?? nuevo} es un modelo 3D: Capas 2D es para personajes dibujados por capas`);
  if(!v || faltan.length){id='';throw new Error((personajes[nuevo] ?? 'Este dibujo')+' no tiene las capas necesarias'+(faltan.length?': faltan '+faltan.join(', '):'')+'. Usa Ilustración 2D.')}
  const b=await cargarImagen('../personajes/'+nuevo+'/png/reposo.png'), W=b?.naturalWidth ?? 1254, H=b?.naturalHeight ?? 1254, k=1254/Math.max(W,H), dx=(1254-W*k)/2, dy=1254-H*k;
  // Los personajes de cuerpo entero se encajan en el cuadrado del taller, apoyados abajo.
  const encajar=p=>({...p,x:p.x*k+dx,y:p.y*k+dy,ancho:p.ancho*k});
  const c=await montarCuerpo(nuevo,W===1254 && H===1254?v:{...v,piezas:v.piezas.map(encajar),prendas:Object.fromEntries(Object.entries(v.prendas ?? {}).map(([n,p])=>[n,encajar(p)]))},1254,1254);
  if(mio!==turno){c.soltar();return false}
  // Sin respiración: la pose del render es exactamente la que se ve.
  c.jugador.setPhysicsConfig({breathEnabled:false});
  cuerpo?.soltar();cuerpo=c;vest=v;id=nuevo;return true;
}
globalThis.capas2d={
  async activar(personaje,recargar){
    activo=true;
    if((personaje!==id || recargar || !cuerpo) && !await preparar(personaje)) return;
    mover();
  },
  apagar(){activo=false;turno++;clearTimeout(reloj);reloj=null},
  girar(dx,dy){for(const [k,d] of [['giro2d',dx],['altura2d',-dy]]) $(k).value=valor(k)+d;mover()},
  png:()=>new Promise(ok=>tela.toBlob(ok)),
  async datos(lado){
    if(!cuerpo) throw new Error('El personaje todavía se está preparando.');
    if(reloj){clearTimeout(reloj);while(pendientes-->0) cuerpo.pintar(valores(),1/30,0);reloj=null}
    const L=Math.min(2048,lado), lista=separar(L,true), hojas=[];
    for(const l of lista) hojas.push({nombre:l.nombre,png:l.lienzo.toDataURL().split(',')[1]});
    mover();return {acabado:'capas',lado,hojas};
  }
};
document.dispatchEvent(new Event('capas2d-lista'));
