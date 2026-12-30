// Modo Vivo: mueve las capas del personaje con el motor Live2D de estudio/vivo/.
// El modo PNG no depende de este archivo. Necesita la app (servidor local), porque el navegador no deja usar la gráfica con archivos sueltos.
import {faltaPara, entre} from './vivo-armado.mjs';
import {CaraIphone} from './vivo-iphone.mjs';
import {Actor, EXPRESIONES, GESTOS, RAIZ_VIVO, cargarMotor, firmar, mezcla, montarCuerpo} from './vivo-cuerpo.mjs';

let motor=null, cuerpo=null, firma='', encendido=false, reloj, antes=0, montando=null, repetir=false;
let frase=null, pesoCamara=0, datosCamara=null, camara=null, raton=[0,0], imagenViva=false;
const actor=new Actor(), iphone=new CaraIphone();
const decir=t=>{ui('aviso-vivo').textContent=t};

function bocaDe(t){
  // El micrófono abre la boca según el volumen; la barra espaciadora, el mando y las poses la mueven como antes.
  let y=0, forma=null;
  if(voz) y=entre(.22+(nivelVoz-Number(ui('umbral').value)/100)*9,.2,1);
  if(tecla||remoto) y=Math.max(y,.38+.3*Math.sin(t*17)+.18*Math.sin(t*29.3));
  if(pose&1) y=Math.max(y,.6);
  if(frase){
    const ms=t*1000-frase.inicio;
    while(frase.n<frase.segmentos.length-1 && ms>=frase.segmentos[frase.n+1].startMs) frase.n++;
    if(ms<frase.total){forma=motor.VOWEL_PRESETS.find(v=>v.id===frase.segmentos[frase.n].viseme)?.params;y=Math.max(y,(forma?.ParamMouthOpenY ?? 0)*.85)}
    else if(frase.voz) y=Math.max(y,.35+.25*Math.sin(t*19)); // la voz del sistema aún no termina
    else frase=null;
  }
  return [y,forma];
}
// ── Montaje ─────────────────────────────────────────────────────────────
async function montar(){
  if(montando){repetir=true;return montando}
  montando=(async()=>{
    do{
      repetir=false;
      const v=vest, id=ui('modelo').value;
      if(!encendido || !v) break;
      if(faltaPara(v).length){imagenViva=false;firma='';break}
      const f=firmar(id,v);
      if(f!==firma){
        // Cada montaje estrena lienzo: el anterior sigue en pantalla hasta que el nuevo está listo.
        const nuevo=await montarCuerpo(id,v,cuadros[0]?.width,cuadros[0]?.height);
        if(repetir || !encendido){nuevo.soltar();continue}
        cuerpo?.soltar();cuerpo=nuevo;firma=f;
      }
      imagenViva=true;
    }while(repetir);
  })().catch(e=>{console.error(e);imagenViva=false;decir('No pude dar vida a este personaje: '+e.message)}).finally(()=>{montando=null;pintar()});
  return montando;
}
function copiar(destino,origen){
  if(!destino) return;
  if(destino.width!==origen.width || destino.height!==origen.height){destino.width=origen.width;destino.height=origen.height}
  const x=destino.getContext('2d');x.clearRect(0,0,destino.width,destino.height);x.drawImage(origen,0,0);
}
// Un cuerpo entero mide el triple que la pantalla: se pinta al tamaño en que se ve, más nítido y con menos gasto.
function finuraDe({w,h}){
  if(h<=1300 || ventana && !ventana.closed) return 1;
  const alto=ui('actor').getBoundingClientRect().height*(devicePixelRatio||1);
  return entre(Math.ceil(alto*1.25/h*10)/10,.2,1);
}
// La salida de OBS repite estos valores. Si nadie los escucha, solo se pregunta una vez por segundo.
let contado=0, oyen=true, contando=false;
async function contarVivo(v){
  const ahora=performance.now();
  if(contando || ahora-contado<(oyen?30:1000)) return;
  contando=true;contado=ahora;
  try{oyen=(await llamar('/api/vivo',Object.fromEntries(Object.entries(v).map(([k,x])=>[k,Math.round(x*1000)/1000])))).oyen>0}catch{oyen=false}
  contando=false;
}
// setTimeout y no requestAnimationFrame: la ventana puede quedar tapada por un juego mientras OBS captura la salida.
function cuadro(){
  clearTimeout(reloj);
  if(!encendido) return;
  reloj=setTimeout(cuadro,15);
  // Al cambiar de personaje, el cuerpo anterior no entiende el vestuario nuevo: se espera al montaje.
  if(!imagenViva || !cuerpo || !vest || !firma.startsWith('["'+ui('modelo').value+'"')) return;
  const t=performance.now()/1000, dt=entre(t-antes,0,.1);antes=t;
  try{
    // Si el iPhone y la cámara siguen la cara a la vez, manda el iPhone, que es más preciso.
    const delTelefono=cara.dato?iphone.leer(cara.fuerza,!directo.espejo):null;
    if(delTelefono){datosCamara=delTelefono;pesoCamara=mezcla(pesoCamara,1,1-Math.exp(-6*dt));camara?.step(AJUSTES_CAMARA)}
    else if(camara){
      const r=camara.step(AJUSTES_CAMARA), visto=!!r.params && r.telemetry.faceDetected!==false;
      // Acercarse agranda al personaje: se modera para que el pelo no toque el borde del lienzo.
      if(visto) datosCamara={...r.params,ParamBodyPosZ:(r.params.ParamBodyPosZ ?? 0)*.35};
      pesoCamara=mezcla(pesoCamara,visto?1:0,1-Math.exp(-4*dt));
      const s=visto?'Cámara encendida: sigo tu cara. La imagen no se muestra, no se graba ni sale de este PC.':'Cámara encendida, pero no encuentro tu cara. Colócate de frente y con luz.';
      if(t%1<.02 || !visto!==camara.perdida){camara.perdida=!visto;ui('aviso-camara').textContent=s}
    }else pesoCamara=mezcla(pesoCamara,0,1-Math.exp(-4*dt));
    cuerpo.sincronizar(vest,estadoActual());
    const valores=actor.calcular(t,dt,{boca:bocaDe(t),cerrados:blink||(pose&2),camara:datosCamara,peso:pesoCamara,raton:ui('seguir-raton').checked?raton:null});
    if(vest.modelo) Object.assign(valores,{ParamGiroModelo:directo.giro,ParamInclinaModelo:directo.inclinacion});
    cuerpo.finura=finuraDe(cuerpo);cuerpo.pintar(valores,dt,t);contarVivo(valores);
    // Mientras colocas una prenda ves el dibujo quieto, para acertar con el sitio. La salida sigue viva.
    const quieto=!vest.modelo && (editando || !ui('marco').hidden);
    copiar(escenario,quieto && cuadros[estadoActual()] ? cuadros[estadoActual()] : cuerpo.tela);
    if(ventana && !ventana.closed && (directo.modo!=='3d' || vest.modelo)) copiar(salida,cuerpo.tela);
  }catch(e){console.error(e);encender(false);decir('El modo Vivo se detuvo: '+e.message)}
}
async function encender(si,recordar=true){
  if(si===encendido) return;
  if(!si){
    encendido=false;imagenViva=false;firma='';clearTimeout(reloj);apagarCamara();callarFrase();actor.gestos=[];
    cuerpo?.soltar();cuerpo=null;
  }else{
    ui('vivo').disabled=true;
    try{
      motor=await cargarMotor();
      encendido=true;antes=performance.now()/1000;await montar();
      if(encendido) cuadro();
    }catch(e){encendido=false;decir('No pude encender el modo Vivo: '+e.message)}
    ui('vivo').disabled=false;
  }
  if(recordar) try{localStorage.setItem('orbita-vivo',encendido?'1':'')}catch{}
  mostrar();pintar();
}
function mostrar(){
  const faltan=vest?faltaPara(vest):[];
  ui('vivo').setAttribute('aria-pressed',encendido);ui('vivo').textContent=encendido?'Apagar modo Vivo':'Encender modo Vivo';
  ui('opciones-vivo').hidden=!encendido || !!faltan.length;
  if(encendido && faltan.length) apagarCamara();
  decir(!vest?'':faltan.length?`${personajes[ui('modelo').value]} todavía no puede moverse así. Le faltan capas separadas: ${faltan.join(', ')}. Se sigue viendo como siempre.`:encendido?'Se mueve por su cuenta, con tu voz y con tu cámara si la enciendes. La salida de OBS muestra lo mismo.':'Da movimiento a la cabeza, el pelo, los ojos y la boca. El modo de siempre no cambia.');
}

// ── Cámara ──────────────────────────────────────────────────────────────
const AJUSTES_CAMARA={mode:'webcam',mirror:true,privacyMode:true,smoothing:.35,headSensitivity:1.1,eyeSensitivity:1.1,mouthSensitivity:1.1,micLipSpeed:.75,showLandmarks:false,audioLipSync:false,webcamFpsLimit:30};
const video=Object.assign(document.createElement('video'),{muted:true,playsInline:true});
let pidiendo=0;
function apagarCamara(texto='Cámara apagada.'){
  pidiendo++;camara?.stop();camara=null;video.srcObject=null;
  ui('camara').textContent='Encender cámara';ui('camara').disabled=false;ui('centrar').hidden=true;ui('aviso-camara').textContent=texto;
}
ui('camara').onclick=async()=>{
  if(camara) return apagarCamara();
  const mio=++pidiendo, nueva=new motor.WebcamFaceTracker({wasmPath:RAIZ_VIVO+'mediapipe',modelAssetPath:RAIZ_VIVO+'mediapipe/face_landmarker.task'});
  ui('camara').disabled=true;ui('aviso-camara').textContent='Preparando la cámara…';
  try{
    await nueva.start(video,'este navegador no da acceso a la cámara',()=>apagarCamara('La cámara se desconectó.'));
    if(mio!==pidiendo) return nueva.stop();
    camara=nueva;ui('camara').textContent='Apagar cámara';ui('centrar').hidden=false;
  }catch(e){nueva.stop();if(mio===pidiendo) apagarCamara(e.name==='NotAllowedError'?'No diste permiso para la cámara. Puedes cambiarlo en el candado de la barra de direcciones.':e.name==='NotFoundError'?'No encuentro ninguna cámara conectada.':e.name==='NotReadableError'?'Otra aplicación está usando la cámara. Ciérrala y vuelve a intentarlo.':'No pude usar la cámara: '+e.message)}
  if(mio===pidiendo) ui('camara').disabled=false;
};
ui('centrar').onclick=()=>{camara?.calibrateNeutral();ui('aviso-camara').textContent='Listo: esta es tu posición de frente.'};

// ── Órdenes: botones de Órbita, Claude y Codex ─────────────────────────
function callarFrase(){frase=null;globalThis.speechSynthesis?.cancel()}
function hablarFrase(texto){
  callarFrase();
  const {segments,totalMs}=motor.buildVisemeTimelineSync(texto), empezar=voz=>{frase={segmentos:segments,total:totalMs,inicio:performance.now(),n:0,voz}};
  // Solo voces instaladas en Windows: las voces en línea enviarían el texto a otra empresa.
  const locutor=ui('en-voz-alta').checked && speechSynthesis.getVoices().filter(v=>v.localService && /^es/i.test(v.lang))[0];
  if(!locutor){if(segments.length) empezar(false);return}
  const u=Object.assign(new SpeechSynthesisUtterance(texto),{voice:locutor,lang:locutor.lang}), fin=()=>{if(frase?.u===u) frase=null};
  u.onstart=()=>{empezar(true);frase.u=u};u.onend=u.onerror=fin;speechSynthesis.speak(u);
}
export function actuar({expresion:e,gesto,frase:f,callar}){
  if(!encendido || !imagenViva) return;
  if(callar) callarFrase();
  if(EXPRESIONES[e]){actor.expresion=e;marcar()}
  actor.gesto(gesto);
  if(f) hablarFrase(String(f));
}
function marcar(){for(const b of ui('expresiones-vivo').children) b.setAttribute('aria-pressed',b.value===actor.expresion)}
const boton=(id,texto,hacer)=>Object.assign(document.createElement('button'),{value:id,textContent:texto,onclick:hacer});
ui('expresiones-vivo').replaceChildren(...Object.entries(EXPRESIONES).map(([id,[t]])=>boton(id,t,()=>actuar({expresion:id}))));
ui('gestos-vivo').replaceChildren(...Object.entries(GESTOS).map(([id,[t]])=>boton(id,t,()=>actuar({gesto:id}))));
marcar();
ui('vivo').onclick=()=>encender(!encendido);
addEventListener('pointermove',e=>{const r=ui('escena').getBoundingClientRect();raton=[entre((e.clientX-r.left-r.width/2)/(r.width/2),-1,1),entre(-(e.clientY-r.top-r.height*.4)/(r.height/2),-1,1)]});
document.documentElement.addEventListener('pointerleave',()=>{raton=[0,0]});
addEventListener('pagehide',()=>encender(false,false));

globalThis.vivo={get pinta(){return encendido && imagenViva},get encendido(){return encendido},actuar,centrarIphone(){iphone.centrar()},olvidarIphone(){iphone.olvidar()},
  // Los ocho botones de pantalla de VTube Studio en el teléfono eligen las ocho caras, en el mismo orden que aquí.
  deIphone(dato){const n=iphone.recibir(dato?.fino);if(n) actuar({expresion:Object.keys(EXPRESIONES)[n-1]})}};
let espera;
document.addEventListener('vestuario',()=>{mostrar();clearTimeout(espera);if(encendido) espera=setTimeout(montar,firma?180:0)});
document.addEventListener('editor-listo',()=>{if(servidor) iniciar()});
let iniciado=false;
function iniciar(){
  if(iniciado) return; iniciado=true;
  ui('zona-vivo').hidden=false;mostrar();
  let antesEncendido=false;try{antesEncendido=!!localStorage.getItem('orbita-vivo')}catch{}
  if(antesEncendido) encender(true);
}
if(servidor) iniciar();
