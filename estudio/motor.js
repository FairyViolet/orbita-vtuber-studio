const ui = id => document.getElementById(id);
const nombres = ['Reposo','Habla','Parpadeo','Habla + ojos cerrados'];
let pose=0, tecla=false, remoto=false, voz=false, nivelVoz=0, blink=false, ventana, audio, flujo, frame;
let cuadros=[], botones=[], salida, escenario;
let vest=null, vestLeido='', turno=0;
const estadoActual=()=>(voz || tecla || remoto || cara.dato?.boca || (pose & 1) ? 1 : 0) + (blink || cara.dato?.ojos || (pose & 2) ? 2 : 0);
function pintar(){
  const n=estadoActual();
  botones.forEach((b,i)=>b.setAttribute('aria-pressed',i===pose));
  ui('estado').textContent=nombres[n];
  document.dispatchEvent(new Event('pintado'));
  const cuadro=cuadros[n];
  if(!cuadro || globalThis.vivo?.pinta) return; // el modo Vivo dibuja por su cuenta
  for(const c of [escenario, ventana && !ventana.closed ? salida : null]) if(c){
    if(c.width!==cuadro.width || c.height!==cuadro.height){c.width=cuadro.width;c.height=cuadro.height}
    const x=c.getContext('2d');
    x.clearRect(0,0,c.width,c.height); x.drawImage(cuadro,0,0);
  }
}
function aplicarFondo(){
  document.dispatchEvent(new Event('directo'));
  if(!ventana || ventana.closed) return;
  const incluir=ui('fondo-obs').checked;
  ventana.document.body.style.background=incluir ? getComputedStyle(ui('escena')).background : '#00ff00';
  salida.style.height=incluir ? '94%' : '100%';
}
const fondos=document.querySelectorAll('.fondos button');
for(const b of fondos) b.onclick=()=>{
  ui('escena').dataset.fondo=b.dataset.fondo;
  for(const otro of fondos) otro.setAttribute('aria-pressed',otro===b);
  aplicarFondo();
};
ui('fondo-obs').onchange=aplicarFondo;
function prepararSalida(){
  if(!ventana || ventana.closed) return;
  const doc=ventana.document;
  doc.title='Órbita · Captura';
  doc.body.style='margin:0;overflow:hidden';
  salida=doc.createElement('canvas');
  salida.style='position:absolute;bottom:0;width:100%;object-fit:contain;object-position:bottom';
  const caja=doc.createElement('div');
  caja.style='position:absolute;inset:0'; caja.append(salida);
  doc.body.replaceChildren(caja);
  aplicarFondo();
}
// Recalcula los cuatro estados con la ropa actual. Si llega otro cambio antes de terminar, gana el último.
async function recomponer(){
  const mio=++turno, r=await componer(ui('modelo').value,vest);
  if(mio!==turno) return;
  cuadros=r.cuadros;
  botones.forEach((b,i)=>{
    const m=b.querySelector('canvas').getContext('2d');
    const c=cuadros[i], lado=esAlto(c.width,c.height)?c.width*.44:Math.min(c.width,c.height);
    m.clearRect(0,0,120,120); m.drawImage(c,(c.width-lado)/2,0,lado,lado,0,0,120,120);
  });
  if(r.fallos.length) ui('aviso').textContent='Falta o no se puede abrir: '+r.fallos.join(', ');
  pintar();
}
// vestLeido recuerda lo último que se vio en el archivo; una prueba sin guardar no lo cambia.
function usarVestuario(nuevo,guardado=true){
  vest=nuevo;
  if(guardado) vestLeido=JSON.stringify(nuevo);
  document.dispatchEvent(new Event('vestuario'));
  return recomponer();
}
async function cargar(){
  const id=ui('modelo').value;
  ++turno; pose=0; vest=null;
  ui('titulo-escena').textContent=id+'.exe';
  escenario=document.createElement('canvas');
  escenario.setAttribute('role','img');
  escenario.setAttribute('aria-label',personajes[id]);
  botones=nombres.map((nombre,i)=>{
    const b=document.createElement('button'), mini=lienzo(120,120);
    b.append(mini,nombre);
    b.onclick=()=>{pose=i;pintar()};
    return b;
  });
  cuadros=[];
  ui('actor').replaceChildren(escenario);
  ui('poses').replaceChildren(...botones);
  prepararSalida(); pintar();
  const v=await leerVestuario(id);
  if(id===ui('modelo').value) await usarVestuario(v);
}
// Una IA o el editor pueden cambiar el archivo: se relee sin recargar la página.
let editando=false;
async function vigilar(){
  const id=ui('modelo').value;
  if(vest && !editando){
    const v=await leerVestuario(id);
    if(v && !editando && id===ui('modelo').value && JSON.stringify(v)!==vestLeido) await usarVestuario(v);
  }
  setTimeout(vigilar,1200);
}
for(const [id,nombre] of Object.entries(personajes)) ui('modelo').add(new Option(nombre,id));
ui('modelo').onchange=cargar;
cargar(); vigilar();
ui('salida').onclick=()=>{
  if(ventana && !ventana.closed) return ventana.focus();
  ventana=window.open('','_blank',ui('fondo-obs').checked ? 'popup,width=1152,height=648' : 'popup,width=720,height=720');
  if(!ventana) {ui('aviso').textContent='Permite ventanas emergentes para abrir la salida.';return}
  prepararSalida(); pintar();
};
function parpadear(){
  if(ui('auto').checked && pose<2 && !cara.dato){
    blink=true; pintar();
    setTimeout(()=>{blink=false;pintar()},145);
  }
  setTimeout(parpadear,2700+Math.random()*3400);
}
setTimeout(parpadear,3500);
// Con el tabulador, Espacio pulsa el botón enfocado. Tras un clic de ratón sigue sirviendo para hablar.
let conTabulador=false;
document.addEventListener('pointerdown',()=>{conTabulador=false},true);
document.addEventListener('keydown',e=>{if(e.code==='Tab') conTabulador=true},true);
document.addEventListener('keydown',e=>{
  const control=conTabulador && ['BUTTON','SUMMARY'].includes(e.target.tagName);
  if(e.code==='Space' && !control && !['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){
    e.preventDefault(); tecla=true; pintar();
  }
});
function soltar(){tecla=false;pintar()}
window.addEventListener('keyup',e=>{if(e.code==='Space') soltar()});
window.addEventListener('blur',soltar);
ui('umbral').oninput=()=>ui('valor').textContent=ui('umbral').value+' %';
function detener(){
  clearTimeout(frame);
  flujo?.getTracks().forEach(t=>t.stop());
  audio?.close(); audio=flujo=null; voz=false; nivelVoz=0;
  ui('nivel').value=0; ui('mic').textContent='Activar micrófono';
  ui('aviso').textContent='Micrófono apagado. Usa la barra espaciadora.';
  pintar();
}
ui('mic').onclick=async()=>{
  if(flujo) return detener();
  ui('mic').disabled=true;
  try{
    audio=new AudioContext(); await audio.resume();
    flujo=await navigator.mediaDevices.getUserMedia({audio:true});
    flujo.getAudioTracks()[0].onended=detener;
    const analizador=audio.createAnalyser();
    analizador.fftSize=1024;
    audio.createMediaStreamSource(flujo).connect(analizador);
    const datos=new Float32Array(analizador.fftSize);
    let hasta=0;
    pose=0;pintar();
    ui('mic').textContent='Apagar micrófono';
    ui('aviso').textContent='Audio local, sin grabación. Selecciona Reposo para seguir la voz.';
    function medir(){
      analizador.getFloatTimeDomainData(datos);
      const rms=Math.sqrt(datos.reduce((s,x)=>s+x*x,0)/datos.length);
      ui('nivel').value=nivelVoz=rms;
      if(rms>Number(ui('umbral').value)/100) hasta=performance.now()+140;
      const activa=performance.now()<hasta;
      if(activa!==voz){voz=activa;pintar()}
      frame=setTimeout(medir,32);
    }
    medir();
  }catch{
    detener();ui('aviso').textContent='No se pudo abrir el micrófono. Revisa el permiso en Chrome o Edge.';
  }finally{ui('mic').disabled=false}
};
window.addEventListener('pagehide',()=>{detener();ventana?.close()});
