// Vista 2D o 3D del escenario. Los mismos valores viajan a la salida de OBS.
const directo={modo:'2d',giro:0,inclinacion:0,movimiento:40,espejo:false,encuadre:'entero'};
const refrescarDirecto=(()=>{
  const limites={giro:25,inclinacion:15}, quieto=matchMedia('(prefers-reduced-motion:reduce)');
  try{
    const g=JSON.parse(localStorage.getItem('orbita-directo') ?? '{}');
    if(['2d','3d'].includes(g.modo)) directo.modo=g.modo;
    directo.espejo=g.espejo===true;
    if(['entero','medio','busto'].includes(g.encuadre)) directo.encuadre=g.encuadre;
    for(const k of ['giro','inclinacion','movimiento']) if(Number.isFinite(g[k])) directo[k]=g[k];
  }catch{}
  let vol, subidos=null, relieve=null, dueno='', energia=0, antes=0;
  const avisarVista=t=>{ui('aviso-vista').textContent=t};
  // Mover una pieza con el marco solo tiene sentido sobre el dibujo plano.
  const en3D=()=>directo.modo==='3d' && !vest?.modelo && vol && subidos===cuadros && !piezaMarco();
  function mostrar(){
    for(const b of document.querySelectorAll('[data-vista]')) b.setAttribute('aria-pressed',b.dataset.vista===directo.modo);
    for(const b of document.querySelectorAll('#encuadres button')) b.setAttribute('aria-pressed',b.dataset.encuadre===directo.encuadre);
    for(const k of ['giro','inclinacion','movimiento']){ui('vista-'+k).value=directo[k];ui('vista-'+k+'-v').textContent=Math.round(directo[k])+(k==='movimiento'?' %':'°')}
    for(const k of ['giro','inclinacion']) ui('vista-'+k).disabled=directo.modo==='2d' && !vest?.modelo;
    try{localStorage.setItem('orbita-directo',JSON.stringify(directo))}catch{}
    document.dispatchEvent(new Event('directo'));
  }
  async function preparar(){
    if(directo.modo!=='3d' || vest?.modelo || cuadros.length!==4) return;
    if(vol===undefined){try{vol=crearVolumen()}catch{vol=null}}
    if(!vol){directo.modo='2d';avisarVista('Este navegador no puede mostrar el 3D. Se mantiene la vista 2D.');return mostrar()}
    const id=ui('modelo').value, nuevos=cuadros;
    if(dueno!==id){const r=await leerRelieve(id);if(id!==ui('modelo').value) return;relieve=r;dueno=id}
    if(nuevos!==cuadros || subidos===nuevos) return;
    vol.cargar(nuevos,relieve,id); subidos=nuevos;
  }
  // Encuadre de los personajes de cuerpo entero, en el escenario y en la ventana de captura.
  function ajustarEncuadre(){
    const c=cuadros[0]; if(!c) return;
    const alto=esAlto(c.width,c.height), zona=ui('actor'), caja=ventana && !ventana.closed && salida?.parentNode;
    ui('encuadres').hidden=!alto;
    for(const e of [zona,caja]) if(e){
      const t=encuadrar(vest,directo.encuadre,c.width,c.height,e.clientWidth,e.clientHeight);
      if(e.dataset.encuadre!==t){e.dataset.encuadre=t;e.style.transformOrigin='50% 100%';e.style.transform=t;if(e===zona) document.dispatchEvent(new Event('encuadre'))}
    }
  }
  function paso(ms){
    requestAnimationFrame(paso);
    ajustarEncuadre();
    const dt=Math.min(.1,(ms-antes)/1000); antes=ms;
    const n=estadoActual(); energia+=((n&1)-energia)*Math.min(1,dt*7);
    const activo=!quieto.matches && directo.movimiento>0 && !piezaMarco();
    const m=piezaMarco()?null:seguirCara(activo?movimiento(ms/1000,energia,directo.movimiento):null,dt,directo.espejo), tres=en3D();
    escenario.style.visibility=tres?'hidden':'';
    if(vol){
      if(vol.lienzo.parentNode!==ui('actor')){vol.lienzo.id='volumen';vol.lienzo.setAttribute('aria-hidden','true');ui('actor').append(vol.lienzo)}
      vol.lienzo.hidden=!tres;
    }
    // El modo Vivo ya mueve la cabeza y el cuerpo: aquí no se añade otro balanceo.
    const plano=tres || globalThis.vivo?.pinta ? null : m;
    mover2D(escenario,plano);
    if(tres){
      ladear(vol.lienzo,m);
      vol.dibujar(n,{giro:directo.giro+(m?.giro??0),inclinacion:directo.inclinacion+(m?.inclinacion??0),alza:m?.alza??0});
      if(ventana && !ventana.closed && salida){
        if(salida.width!==1254 || salida.height!==1254) salida.width=salida.height=1254;
        const x=salida.getContext('2d'); x.clearRect(0,0,1254,1254); x.drawImage(vol.lienzo,0,0);
      }
    }
    if(ventana && !ventana.closed && salida) tres?ladear(salida,m):mover2D(salida,plano);
  }
  for(const b of document.querySelectorAll('[data-vista]')) b.onclick=()=>{directo.modo=b.dataset.vista;avisarVista('');mostrar();preparar();pintar()};
  for(const b of document.querySelectorAll('#encuadres button')) b.onclick=()=>{directo.encuadre=b.dataset.encuadre;mostrar()};
  for(const k of ['giro','inclinacion','movimiento']) ui('vista-'+k).oninput=e=>{directo[k]=Number(e.target.value);mostrar()};
  ui('cara-espejo').checked=directo.espejo;
  ui('cara-espejo').onchange=e=>{directo.espejo=e.target.checked;mostrar()};
  ui('vista-centrar').onclick=()=>{directo.giro=directo.inclinacion=0;mostrar()};
  ui('actor').addEventListener('pointerdown',e=>{
    const modelo=vest?.modelo && globalThis.vivo?.pinta;
    if(!en3D() && !modelo || e.button) return;
    const a={x:e.clientX,y:e.clientY,giro:directo.giro,inclinacion:directo.inclinacion}, zona=ui('actor');
    const tope=(v,k)=>modelo?(k==='giro'?(v+540)%360-180:Math.max(-40,Math.min(40,v))):Math.max(-limites[k],Math.min(limites[k],v)), paso=modelo?.45:.12;
    zona.setPointerCapture(e.pointerId);
    zona.onpointermove=m=>{directo.giro=tope(a.giro+(m.clientX-a.x)*paso,'giro');directo.inclinacion=tope(a.inclinacion+(m.clientY-a.y)*.1,'inclinacion');mostrar()};
    zona.onlostpointercapture=()=>{zona.onpointermove=null};
  });
  document.addEventListener('pintado',preparar);
  mostrar(); requestAnimationFrame(paso);
  // La llama la conexión cuando el Taller 3D guarda un relieve nuevo.
  return ()=>{dueno='';subidos=null;preparar()};
})();
