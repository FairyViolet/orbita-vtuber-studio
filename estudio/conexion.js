// El estudio recibe aquí las órdenes del mando y le cuenta cómo está el personaje.
function conectarEstudio(){
  let ultimo='', caducidad, enviando=false;
  // De uno en uno: si dos avisos se adelantaran, el mando y OBS se quedarían con un gesto viejo.
  const contar=async()=>{
    if(enviando) return;
    enviando=true;
    for(;;){
      const escena={...directo,...(vest?.modelo && {modo:'2d'}),fondo:ui('fondo-obs').checked?ui('escena').dataset.fondo:''};
      const e={personaje:ui('modelo').value,pose,parpadeo:ui('auto').checked,cuadro:estadoActual(),escena,vivo:!!globalThis.vivo?.pinta}, t=JSON.stringify(e);
      if(t===ultimo) break;
      ultimo=t;
      try{await llamar('/api/pose',e)}catch{ultimo='';break}
    }
    enviando=false;
  };
  document.addEventListener('directo',contar);
  document.addEventListener('pintado',contar);
  ui('auto').addEventListener('change',contar);
  const callar=()=>{clearTimeout(caducidad);if(remoto){remoto=false;pintar()}};
  const canal=new EventSource('/api/eventos?estudio=1');
  canal.onopen=()=>{ultimo='';contar()};
  canal.onerror=()=>{callar();cara.dato=null;globalThis.vivo?.deIphone?.(null)};
  canal.addEventListener('cara',e=>{
    const antes=estadoActual(), habia=!!cara.dato; cara.dato=JSON.parse(e.data);
    globalThis.vivo?.deIphone?.(cara.dato);
    if(habia!==!!cara.dato) contarCara();
    if(estadoActual()!==antes) pintar();
  });
  canal.onmessage=e=>{
    const {op,valor}=JSON.parse(e.data);
    if(op==='actuar') globalThis.vivo?.actuar(valor);
    if(op==='pose'){pose=valor;pintar()}
    if(op==='relieve') refrescarDirecto();
    if(op==='parpadeo'){ui('auto').checked=valor;contar()}
    // El mando repite «hablar» mientras se mantiene pulsado. Si se corta la conexión, la boca se cierra sola.
    if(op==='hablar'){
      if(!valor) return callar();
      clearTimeout(caducidad); caducidad=setTimeout(callar,1500);
      if(!remoto){remoto=true;pintar()}
    }
  };
}
let movilActivo=false;
ui('movil').onclick=async()=>{
  ui('movil').disabled=true;
  try{
    const {url}=await llamar('/api/movil',{activar:!movilActivo});
    movilActivo=!!url;
    if(url){
      const q=qrcode(0,'M'); q.addData(url); q.make();
      ui('qr').src=q.createDataURL(6,0); ui('movil-direccion').textContent=url;
    }
    ui('movil-listo').hidden=!url;
    ui('movil').textContent=url?'Desconectar móvil':'Conectar móvil';
    ui('aviso-mando').textContent=url
      ? 'Escanea el código con el móvil en el mismo wifi. Si Windows pregunta por Node.js, permítelo en el tipo de red de tu wifi de casa, pública o privada. No lo uses en un wifi compartido. Quien tenga este código puede manejar al personaje hasta que desconectes; úsalo solo en el wifi de tu casa.'
      : 'Móvil desconectado. El código anterior ya no sirve.';
  }catch(e){ui('aviso-mando').textContent=e instanceof TypeError?'La app no responde. Vuelve a abrirla.':e.message}
  ui('movil').disabled=false;
};
ui('abrir-mando').onclick=()=>{
  if(!window.open('mando.html','orbita-mando','popup,width=440,height=860')) ui('aviso-mando').textContent='Permite ventanas emergentes para abrir el mando.';
};

// Conexión con OBS. La contraseña se envía al servidor local y se borra del formulario.
const direccionObs=()=>location.origin+'/estudio/salida.html';
function mostrarObs(e){
  ui('obs-entrar').hidden=e.conectado; ui('obs-listo').hidden=!e.conectado;
  if(!e.conectado) return;
  ui('obs-instalar').textContent=e.fuente?'Actualizar Órbita en OBS':'Añadir Órbita a la escena actual';
  ui('obs-escenas').replaceChildren(...e.escenas.map(n=>{
    const b=crear('button',{textContent:n,onclick:()=>ordenObs({op:'escena',escena:n})});
    b.setAttribute('aria-pressed',n===e.escena); return b;
  }));
}
async function ordenObs(d,listo=''){
  const botones=[...ui('panel-obs').querySelectorAll('button')]; botones.forEach(b=>b.disabled=true);
  try{mostrarObs(await llamar('/api/obs',d));ui('aviso-obs').textContent=listo}
  catch(e){
    ui('aviso-obs').textContent=e instanceof TypeError?'La app no responde. Vuelve a abrirla.':e.message;
    mostrarObs(await fetch('/api/obs').then(r=>r.json()).catch(()=>({conectado:false})));
  }
  botones.forEach(b=>b.disabled=false);
}
ui('obs-entrar').onsubmit=e=>{
  e.preventDefault();
  const clave=ui('obs-clave').value; ui('obs-clave').value='';
  ordenObs({op:'conectar',puerto:Number(ui('obs-puerto').value),clave},'Conectado con OBS.');
};
ui('obs-instalar').onclick=()=>ordenObs({op:'instalar'},'Listo. Busca la fuente «Órbita» en la escena actual de OBS. Puedes moverla y cambiar su tamaño allí.');
ui('obs-salir').onclick=()=>ordenObs({op:'desconectar'},'Desconectado. La fuente sigue en OBS.');
ui('obs-copiar').onclick=async()=>{
  try{await navigator.clipboard.writeText(direccionObs());ui('aviso-obs').textContent='Dirección copiada.'}
  catch{ui('aviso-obs').textContent='Selecciona la dirección y cópiala con Ctrl + C.'}
};
// Seguimiento facial con iPhone
let caraActiva=false, relojCara;
const appCara=()=>ui('cara-app').selectedOptions[0].text;
// Dice qué está pasando de verdad: sin señal, teléfono sin cara delante o recibiendo, y a qué ritmo.
async function contarCara(){
  clearTimeout(relojCara);
  if(!caraActiva) return;
  try{
    const e=await fetch('/api/cara').then(r=>r.json());
    if(!caraActiva) return;
    if(!e.activo){mostrarCara(e);ui('aviso-cara').textContent='El seguimiento se detuvo. Vuelve a pulsar «Seguir mi cara».';return}
    ui('aviso-cara').textContent=e.cara?`Recibiendo tu cara, ${e.ritmo||'…'} veces por segundo.`+(e.ritmo && e.ritmo<20?' Va lento: acerca el iPhone al router.':'')+(globalThis.vivo?.pinta?'':' Enciende el modo Vivo para ver mirada, cejas y sonrisa.')
      :e.recibiendo?'El iPhone responde, pero no ve tu cara. Ponte delante y con luz.':`Buscando el iPhone… Deja ${appCara()} abierta y comprueba la dirección y el wifi.`;
  }catch{ui('aviso-cara').textContent='La app no responde. Vuelve a abrirla.'}
  relojCara=setTimeout(contarCara,2000);
}
function mostrarCara(e){
  caraActiva=e.activo;
  ui('cara-boton').textContent=e.activo?'Detener seguimiento':'Seguir mi cara'; ui('cara-centrar').hidden=!e.activo; ui('cara-app').disabled=ui('cara-ip').disabled=e.activo;
}
function guiaCara(){
  const vts=ui('cara-app').value==='vts';
  ui('cara-guia').textContent=vts?'En el iPhone abre VTube Studio y entra en Ajustes. Al final de la primera pestaña activa «3rd Party PC Clients» y copia aquí la dirección que aparece en «Show IP List».':'En el iPhone abre iFacialMocap y copia aquí la dirección que aparece arriba.';
}
async function ordenCara(d){
  try{
    if(d.op==='activar') globalThis.vivo?.olvidarIphone?.();
    if(d.op==='centrar') globalThis.vivo?.centrarIphone?.();
    const e=await llamar('/api/cara',d); mostrarCara(e);
    if(d.op!=='centrar') ui('aviso-cara').textContent=e.activo?`Buscando el iPhone… Deja ${appCara()} abierta y mira al frente.`:'Seguimiento apagado.';
    clearTimeout(relojCara);if(e.activo) relojCara=setTimeout(contarCara,1500);
    if(!e.activo && cara.dato){cara.dato=null;pintar()}
  }catch(e){ui('aviso-cara').textContent=e instanceof TypeError?'La app no responde. Vuelve a abrirla.':e.message}
}
ui('cara').onsubmit=e=>{
  e.preventDefault();
  const ip=ui('cara-ip').value.trim();
  if(!caraActiva) try{localStorage.setItem('orbita-iphone',ip);localStorage.setItem('orbita-iphone-app',ui('cara-app').value)}catch{}
  ordenCara(caraActiva?{op:'parar'}:{op:'activar',ip,app:ui('cara-app').value});
};
ui('cara-centrar').onclick=()=>ordenCara({op:'centrar'});
ui('cara-app').onchange=guiaCara;
try{ui('cara-ip').value=localStorage.getItem('orbita-iphone')??'';ui('cara-app').value=localStorage.getItem('orbita-iphone-app')??'vts'}catch{}
guiaCara();
function ponerFuerza(v){cara.fuerza=v/100;ui('cara-fuerza').value=v;ui('cara-fuerza-v').textContent=v+' %'}
ui('cara-fuerza').oninput=e=>{const v=Number(e.target.value);ponerFuerza(v);try{localStorage.setItem('orbita-iphone-fuerza',v)}catch{}};
{let v=100;try{v=Number(localStorage.getItem('orbita-iphone-fuerza'))||100}catch{}ponerFuerza(Math.min(180,Math.max(60,v)))}
document.addEventListener('editor-listo',()=>{
  ui('obs-falta').hidden=!!servidor;
  if(!servidor) return;
  ui('obs-direccion').textContent=direccionObs();
  // Si se recarga la ventana, el seguimiento sigue encendido en la app: los botones deben decirlo.
  fetch('/api/cara').then(r=>r.json()).then(e=>{if(!e.activo) return;ui('cara-app').value=e.app;ui('cara-ip').value=e.ip;guiaCara();mostrarCara(e);contarCara()}).catch(()=>{});
  fetch('/api/obs').then(r=>r.json()).then(mostrarObs).catch(()=>{});
});
