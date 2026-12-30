// El estudio recibe aquí las órdenes del mando y le cuenta cómo está el personaje.
function conectarEstudio(){
  let ultimo='', caducidad, enviando=false;
  // De uno en uno: si dos avisos se adelantaran, el mando y OBS se quedarían con un gesto viejo.
  const contar=async()=>{
    if(enviando) return;
    enviando=true;
    for(;;){
      const escena={...directo,fondo:ui('fondo-obs').checked?ui('escena').dataset.fondo:''};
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
  canal.onerror=()=>{callar();cara.dato=null};
  canal.addEventListener('cara',e=>{
    const antes=estadoActual(), habia=!!cara.dato; cara.dato=JSON.parse(e.data);
    if(habia!==!!cara.dato) ui('aviso-cara').textContent=cara.dato?'Recibiendo tu cara.':'Se perdió la señal del iPhone. Se reintenta solo.';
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
      ? 'Escanea el código con el móvil en el mismo wifi. Si Windows pregunta, permite solo redes privadas; tu wifi de casa debe figurar como red privada en Windows. Quien tenga este código puede manejar al personaje hasta que desconectes; úsalo solo en el wifi de tu casa.'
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
let caraActiva=false;
async function ordenCara(d){
  try{
    const e=await llamar('/api/cara',d); caraActiva=e.activo;
    ui('cara-boton').textContent=e.activo?'Detener seguimiento':'Seguir mi cara'; ui('cara-centrar').hidden=!e.activo;
    if(d.op!=='centrar') ui('aviso-cara').textContent=e.activo?'Buscando el iPhone… Mantén iFacialMocap abierta y mira al frente.':'Seguimiento apagado.';
    if(!e.activo && cara.dato){cara.dato=null;pintar()}
  }catch(e){ui('aviso-cara').textContent=e instanceof TypeError?'La app no responde. Vuelve a abrirla.':e.message}
}
ui('cara').onsubmit=e=>{
  e.preventDefault();
  const ip=ui('cara-ip').value.trim();
  if(!caraActiva) try{localStorage.setItem('orbita-iphone',ip)}catch{}
  ordenCara(caraActiva?{op:'parar'}:{op:'activar',ip});
};
ui('cara-centrar').onclick=()=>ordenCara({op:'centrar'});
try{ui('cara-ip').value=localStorage.getItem('orbita-iphone')??''}catch{}
document.addEventListener('editor-listo',()=>{
  ui('obs-falta').hidden=!!servidor;
  if(!servidor) return;
  ui('obs-direccion').textContent=direccionObs();
  fetch('/api/obs').then(r=>r.json()).then(mostrarObs).catch(()=>{});
});
