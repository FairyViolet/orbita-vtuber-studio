const ui = id => document.getElementById(id);
const archivos = ['reposo','habla','parpadeo','habla-parpadeo'];
const nombres = ['Reposo','Habla','Parpadeo','Habla + ojos cerrados'];
let pose=0, tecla=false, voz=false, blink=false, ventana, audio, flujo, frame;
let imagenes=[], botones=[], salida=[];
function pintar(){
  const n = (voz || tecla || (pose & 1) ? 1 : 0) + (blink || (pose & 2) ? 2 : 0);
  imagenes.forEach((img,i)=>{
    img.hidden=i!==n;
    if(ventana && !ventana.closed && salida[i]) salida[i].hidden=i!==n;
    botones[i].setAttribute('aria-pressed',i===pose);
  });
  ui('estado').textContent='●  '+nombres[n];
}
function prepararSalida(){
  if(!ventana || ventana.closed) return;
  const doc=ventana.document;
  doc.title='Órbita · Captura';
  doc.body.style='margin:0;background:#00ff00;overflow:hidden';
  salida=imagenes.map(img=>{
    const copia=doc.createElement('img');
    copia.src=img.src;
    copia.style='position:absolute;width:100%;height:100%;object-fit:contain;object-position:bottom';
    return copia;
  });
  doc.body.replaceChildren(...salida);
}
function cargar(){
  pose=0;
  imagenes=archivos.map((nombre,i)=>{
    const img=new Image();
    img.alt=nombres[i];
    img.onerror=()=>ui('aviso').textContent='Falta la imagen: '+nombre+'.png';
    img.src='../personajes/'+ui('modelo').value+'/png/'+nombre+'.png';
    return img;
  });
  botones=imagenes.map((img,i)=>{
    const b=document.createElement('button');
    const mini=img.cloneNode(); mini.alt='';
    b.append(mini,nombres[i]);
    b.onclick=()=>{pose=i;pintar()};
    return b;
  });
  ui('actor').replaceChildren(...imagenes);
  ui('poses').replaceChildren(...botones);
  prepararSalida(); pintar();
}
for(const [id,nombre] of Object.entries(personajes)) ui('modelo').add(new Option(nombre,id));
ui('modelo').onchange=cargar;
cargar();
ui('salida').onclick=()=>{
  if(ventana && !ventana.closed) return ventana.focus();
  ventana=window.open('','_blank','popup,width=720,height=720');
  if(!ventana) {ui('aviso').textContent='Permite ventanas emergentes para abrir la salida.';return}
  prepararSalida(); pintar();
};
function parpadear(){
  if(ui('auto').checked && pose<2){
    blink=true; pintar();
    setTimeout(()=>{blink=false;pintar()},145);
  }
  setTimeout(parpadear,2700+Math.random()*3400);
}
setTimeout(parpadear,3500);
document.addEventListener('keydown',e=>{
  if(e.code==='Space' && !['INPUT','SELECT'].includes(e.target.tagName)){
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
  audio?.close(); audio=flujo=null; voz=false;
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
      ui('nivel').value=rms;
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
