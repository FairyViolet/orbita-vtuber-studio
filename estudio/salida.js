// Fuente de navegador para OBS: fondo transparente, sin croma y sin controles. Sigue lo que hace el estudio.
const actor=document.getElementById('actor'), escena=document.getElementById('escena');
let estado={}, personaje='', vest, leido='', cuadros=[], turno=0, vol, relieve=null, version=0, energia=0, antes=0;
const plano=lienzo(1254,1254); actor.append(plano);
const vista=()=>estado.escena ?? {modo:'2d',giro:0,inclinacion:0,movimiento:0,espejo:false,fondo:'',encuadre:'entero'};
// Si se cierra el estudio, el personaje se queda en reposo con la boca cerrada.
const cuadroActual=()=>estado.estudio ? estado.cuadro : 0;
function subir(){if(vol && cuadros.length===4) vol.cargar(cuadros,relieve,personaje)}
function pintar(){
  const c=cuadros[cuadroActual()]; if(!c) return;
  if(plano.width!==c.width || plano.height!==c.height){plano.width=c.width;plano.height=c.height}
  const x=plano.getContext('2d'); x.clearRect(0,0,plano.width,plano.height); x.drawImage(c,0,0);
}
async function revisar(){
  const id=personaje; if(!id) return;
  const v=await leerVestuario(id), t=JSON.stringify(v);
  if(id!==personaje || (cuadros.length && (t===leido || !v))) return;
  const mio=++turno, r=await componer(id,v);
  if(mio!==turno || id!==personaje) return;
  vest=v; leido=t; cuadros=r.cuadros; subir(); pintar();
}
async function vigilar(){try{await revisar()}catch{} setTimeout(vigilar,1200)}
async function traerRelieve(){const id=personaje, r=await leerRelieve(id);if(id===personaje){relieve=r;subir()}}
const canal=new EventSource('/api/eventos?salida=1');
canal.onmessage=e=>{
  estado=JSON.parse(e.data);
  const f=vista().fondo; f ? escena.dataset.fondo=f : delete escena.dataset.fondo;
  if(vista().modo==='3d' && vol===undefined){
    try{vol=crearVolumen()}catch{vol=null}
    if(vol){actor.append(vol.lienzo);subir()}
  }
  if(estado.personaje && estado.personaje!==personaje){
    personaje=estado.personaje; version=estado.relieve; leido=''; cuadros=[]; relieve=null; ++turno;
    traerRelieve(); revisar();
  }else if(estado.relieve!==version){version=estado.relieve;traerRelieve()}
  pintar();
};
canal.addEventListener('cara',e=>{cara.dato=JSON.parse(e.data)});
canal.onerror=()=>{cara.dato=null;estado={...estado,estudio:false};pintar()};
function paso(ms){
  requestAnimationFrame(paso);
  const base=cuadros[0], marco=base?encuadrar(vest,vista().encuadre,base.width,base.height,actor.clientWidth,actor.clientHeight):'';
  if(actor.dataset.encuadre!==marco){actor.dataset.encuadre=marco;actor.style.transformOrigin='50% 100%';actor.style.transform=marco}
  const dt=Math.min(.1,(ms-antes)/1000), v=vista(), n=cuadroActual(); antes=ms;
  energia+=((n&1)-energia)*Math.min(1,dt*7);
  const m=seguirCara(v.movimiento?movimiento(ms/1000,energia,v.movimiento):null,dt,v.espejo), tres=v.modo==='3d' && !!vol && cuadros.length===4;
  const vivo=!!globalThis.salidaViva?.pintar(ms/1000,dt,tres);
  plano.style.visibility=tres||vivo?'hidden':''; if(vol) vol.lienzo.hidden=!tres;
  if(tres){vol.dibujar(n,{giro:v.giro+(m?.giro??0),inclinacion:v.inclinacion+(m?.inclinacion??0),alza:m?.alza??0});ladear(vol.lienzo,m)}
  else mover2D(plano,vivo?null:m);
}
requestAnimationFrame(paso); vigilar();
