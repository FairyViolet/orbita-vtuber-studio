// El estudio recibe aquí las órdenes del mando y le cuenta cómo está el personaje.
function conectarEstudio(){
  let ultimo='', caducidad;
  const contar=()=>{
    const e={personaje:ui('modelo').value,pose,parpadeo:ui('auto').checked,cuadro:estadoActual()}, t=JSON.stringify(e);
    if(t===ultimo) return;
    ultimo=t; llamar('/api/pose',e).catch(()=>{ultimo=''});
  };
  document.addEventListener('pintado',contar);
  ui('auto').addEventListener('change',contar);
  const callar=()=>{clearTimeout(caducidad);if(remoto){remoto=false;pintar()}};
  const canal=new EventSource('/api/eventos?estudio=1');
  canal.onopen=()=>{ultimo='';contar()};
  canal.onerror=callar;
  canal.onmessage=e=>{
    const {op,valor}=JSON.parse(e.data);
    if(op==='pose'){pose=valor;pintar()}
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
