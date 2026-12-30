// Panel de ropa, edición sobre el personaje y peticiones a la IA. Guardar exige el servidor local; probarse ropa, no.
const zonas={cabeza:'Cabeza',cara:'Cara',cuello:'Cuello',torso:'Torso',detras:'Detrás'};
const ajustables={giro:['Giro',-180,180,1,0,'°'],opacidad:['Opacidad',0,1,.01,1,''],tono:['Color',-180,180,1,0,'°'],saturacion:['Intensidad',0,3,.01,1,''],brillo:['Brillo',0,2,.01,1,'']};
const pasos={agregar_capa:'Añade una capa',ajustar_capa:'Ajusta una capa',sustituir_capa:'Cambia el dibujo de una capa',ajustar_grupo:'Ajusta un grupo de capas',ver_vestuario:'Revisa el vestuario',ver_personaje:'Mira el resultado',leer_prenda:'Lee una prenda',agregar_prenda:'Crea una prenda',redibujar_prenda:'Redibuja una prenda',ajustar_prenda:'Ajusta una prenda',vestir:'Cambia la ropa',cambiar_aspecto:'Cambia el color',guardar_conjunto:'Guarda el conjunto',usar_conjunto:'Usa un conjunto',exportar_conjunto:'Exporta los PNG',deshacer:'Deshace un cambio',actuar:'Mueve al personaje',revisar_personaje:'Revisa un personaje nuevo',subir_personaje:'Sube un personaje',actualizar_modelo:'Cambia el modelo 3D',ajustar_pieza_3d:'Ajusta una pieza 3D',ajustar_luz_3d:'Cambia la luz',agregar_accesorio_3d:'Añade un accesorio',ajustar_accesorio_3d:'Ajusta un accesorio'};
let servidor=null, elegida=null, charla=[], seleccionCapa=null;
const avisar=t=>{
  ui('aviso-ropa').textContent=t;
  ui('aviso-tocador').textContent=t;
  if(!ui('panel-capas').hidden) ui('info-capa').textContent=t;
};
const idActual=()=>ui('modelo').value;
function crear(tipo,props={},...hijos){const e=Object.assign(document.createElement(tipo),props);e.append(...hijos);return e}

async function llamar(ruta,dato){
  const r=await fetch(ruta,{method:'POST',headers:{'Content-Type':'application/json','X-Orbita':'1'},body:JSON.stringify(dato)});
  const j=await r.json();
  if(!r.ok) throw new Error(j.error);
  return j;
}
// Sin servidor solo se puede probar ropa y conjuntos; el archivo no cambia.
function probar(op,d){
  const v=structuredClone(vest);
  if(op==='maquillaje'){
    const {original,quitar,...m}=d;
    if(original) delete v.maquillaje;
    else v.maquillaje=m;
    if(quitar) for(const p of v.piezas??[]) if(p.grupo==='Maquillaje')p.visible=false;
  }
  if(op==='ajustar-grupo') for(const p of v.piezas??[]) if(p.grupo===d.grupo)p.visible=d.visible;
  if(op==='quitar-accesorios'){
    for(const p of v.piezas??[]) if(p.grupo==='Accesorios')p.visible=false;
    v.puesto=v.puesto.filter(id=>v.prendas[id]?.zona==='torso');
  }
  if(op==='quitar') v.puesto=v.puesto.filter(p=>p!==d.prenda);
  if(op==='poner') v.puesto=[...v.puesto.filter(p=>p!==d.prenda && (v.prendas[d.prenda].zona!=='torso' || v.prendas[p]?.zona!=='torso')),d.prenda];
  if(op==='usar-conjunto'){
    const c=v.conjuntos[d.conjunto];if(c.modelo && v.modelo) Object.assign(v.modelo,structuredClone(c.modelo));v.puesto=c.prendas.filter(p=>v.prendas[p]);v.aspecto=structuredClone(c.aspecto ?? {});
    if(c.maquillaje)v.maquillaje=structuredClone(c.maquillaje);
    else delete v.maquillaje;
    if(c.piezas){v.piezas=structuredClone(c.piezas);v.ocultarBase=c.ocultarBase}
  }
  if(op==='ajustar-capa') Object.assign(v.piezas.find(p=>p.id===d.capa),{visible:d.visible});
  return usarVestuario(v,false);
}
let cola=Promise.resolve(), pendientes=0;
const soltarEdicion=()=>{if(!pendientes) editando=false};
function cambiar(op,datos={}){
  const id=idActual();
  avisar('');
  if(!servidor) return probar(op,datos);
  editando=true; pendientes++;
  const tarea=cola.then(async()=>{
    try{
      const r=await llamar('/api/cambio',{personaje:id,op,datos});
      if(id===idActual() && r.prenda) elegida=r.prenda;
      if(id===idActual() && r.capa) seleccionCapa=r.capa;
      if(id===idActual()) await usarVestuario(r.vestuario);
      if(r.avisos?.length) avisar(r.avisos.join(' '));
      return r;
    }catch(e){
      avisar(e instanceof TypeError ? 'El editor no responde. Comprueba que su ventana siga abierta.' : e.message);
      const v=await leerVestuario(id);
      if(v && id===idActual()) await usarVestuario(v);
    }
  });
  cola=tarea.finally(()=>{pendientes--;soltarEdicion()});
  return tarea;
}

function deslizador(clave,texto,min,max,paso,valor,unidad,alMover,alSoltar){
  const salidaValor=crear('output',{textContent:valor+unidad});
  const e=crear('input',{type:'range',min,max,step:paso}); e.value=valor;
  e.oninput=()=>{salidaValor.textContent=e.value+unidad;editando=true;alMover(Number(e.value))};
  e.onchange=()=>alSoltar(Number(e.value));
  e.onpointerup=()=>setTimeout(soltarEdicion,50);
  e.dataset.clave=clave;
  return crear('label',{},texto,salidaValor,e);
}
let reloj;
const refrescar=()=>{clearTimeout(reloj);reloj=setTimeout(recomponer,20)};

function dibujarPanel(){
  // El panel se rehace entero; se devuelve el foco al mismo control para poder usar el teclado.
  const foco=document.activeElement, clave=foco?.closest?.('#panel-ropa') && foco.dataset.clave;
  if(!vest?.prendas?.[elegida] || !vest.puesto.includes(elegida)) elegida=null;
  const conjuntos=Object.entries(vest?.conjuntos ?? {});
  const iguales=c=>conjuntoIgual(vest,c) && c.prendas.length===vest.puesto.length && c.prendas.every(p=>vest.puesto.includes(p)) && JSON.stringify(c.aspecto ?? {})===JSON.stringify(vest.aspecto ?? {});
  ui('conjuntos').replaceChildren(...conjuntos.map(([id,c])=>{
    const b=crear('button',{textContent:c.nombre,onclick:()=>cambiar('usar-conjunto',{conjunto:id})});
    b.dataset.clave='c-'+id; b.setAttribute('aria-pressed',iguales(c)); return b;
  }));
  if(!conjuntos.length) ui('conjuntos').textContent='Todavía no hay conjuntos.';
  const filas=[];
  for(const [zona,titulo] of Object.entries(zonas)){
    const lista=Object.entries(vest?.prendas ?? {}).filter(([,p])=>p.zona===zona);
    if(lista.length) filas.push(crear('div',{className:'zona',textContent:titulo}));
    for(const [id,p] of lista){
      const puesta=vest.puesto.includes(id);
      const b=crear('button',{textContent:(puesta?'✓ ':'')+p.nombre,onclick:()=>{if(!puesta && directo.modo!=='3d') elegida=id;cambiar(puesta?'quitar':'poner',{prenda:id})}});
      b.dataset.clave='p-'+id; b.setAttribute('aria-pressed',puesta);
      const fila=crear('div',{className:'prenda'},b);
      if(servidor && puesta){
        const editar=crear('button',{textContent:'Ajustar',onclick:()=>{elegida=elegida===id?null:id;dibujarPanel()}});
        editar.dataset.clave='a-'+id; editar.setAttribute('aria-pressed',elegida===id); editar.setAttribute('aria-label','Ajustar '+p.nombre);
        fila.append(editar);
      }
      filas.push(fila);
    }
  }
  ui('prendas').replaceChildren(...filas);
  if(!filas.length) ui('prendas').textContent=servidor?'Agrega la primera prenda.':'Este personaje no tiene ropa guardada.';

  const p=servidor && elegida && vest.prendas[elegida];
  ui('ajustes').hidden=!p;
  if(p){
    const id=elegida;
    ui('ajustes-titulo').textContent='Ajustar: '+p.nombre;
    ui('controles').replaceChildren(...Object.entries(ajustables).map(([k,[t,min,max,paso,normal,u]])=>
      deslizador('prenda-'+k,t,min,max,paso,p[k]??normal,u,v=>{vest.prendas[id][k]=v;refrescar();colocarMarco()},v=>cambiar('ajustar',{prenda:id,[k]:v}))));
  }
  const partes=servidor?Object.keys(vest?.capas?.tintes ?? {}):[];
  ui('colores').replaceChildren(...partes.flatMap(parte=>[
    crear('h2',{textContent:'Color de '+parte}),
    ...['tono','saturacion','brillo'].map(k=>{
      const [t,min,max,paso,normal,u]=ajustables[k];
      return deslizador(parte+'-'+k,t,min,max,paso,vest.aspecto?.[parte]?.[k]??normal,u,v=>{((vest.aspecto??={})[parte]??={})[k]=v;refrescar()},v=>cambiar('aspecto',{parte,[k]:v}));
    })]));
  if(clave) [...document.querySelectorAll('#panel-ropa [data-clave]')].find(e=>e.dataset.clave===clave)?.focus({preventScroll:true});
  colocarMarco();
}
document.addEventListener('vestuario',dibujarPanel);

// Marco para mover y cambiar el tamaño de la prenda con el ratón o el dedo.
function medida(){
  const r=ui('actor').getBoundingClientRect(), e=ui('escena').getBoundingClientRect();
  const W=cuadros[0]?.width||1254, H=cuadros[0]?.height||1254, k=Math.min(r.width/W,r.height/H);
  return {k,x0:r.left-e.left+(r.width-W*k)/2,y0:r.top-e.top+r.height-H*k};
}
function piezaMarco(){
  if(!ui('panel-capas').hidden) return vest?.piezas?.find(p=>p.id===seleccionCapa && p.visible);
  if(!ui('panel-ropa').hidden) return vest?.prendas?.[elegida];
}
async function colocarMarco(){
  const p=servidor && piezaMarco(), visible=!!p;
  if(!visible){ui('marco').hidden=true;return}
  const img=await cargarImagen('../personajes/'+idActual()+'/'+p.archivo);
  if(!img || piezaMarco()!==p) return;
  const {k,x0,y0}=medida(), w=p.ancho*k, h=w*img.naturalHeight/img.naturalWidth;
  ui('marco').hidden=false;
  Object.assign(ui('marco').style,{left:x0+p.x*k-w/2+'px',top:y0+p.y*k-h/2+'px',width:w+'px',height:h+'px',transform:`rotate(${p.giro??0}deg)`});
}
window.addEventListener('resize',colocarMarco);
document.addEventListener('encuadre',()=>colocarMarco());
ui('marco').onpointerdown=e=>{
  const id=elegida, p=piezaMarco(), {k}=medida(), tamano=e.target.tagName==='I';
  if(!p) return;
  const ini={x:p.x,y:p.y,ancho:p.ancho}, caja=ui('marco').getBoundingClientRect(), cx=caja.left+caja.width/2, cy=caja.top+caja.height/2;
  const lejos=Math.max(10,Math.hypot(e.clientX-cx,e.clientY-cy));
  editando=true; let movido=false;
  ui('marco').setPointerCapture(e.pointerId); e.preventDefault();
  ui('marco').onpointermove=m=>{
    movido=true;
    const q=p;
    if(tamano) q.ancho=Math.round(Math.min(4000,Math.max(10,ini.ancho*Math.hypot(m.clientX-cx,m.clientY-cy)/lejos)));
    else{q.x=Math.round(ini.x+(m.clientX-e.clientX)/k);q.y=Math.round(ini.y+(m.clientY-e.clientY)/k)}
    refrescar(); colocarMarco();
  };
  ui('marco').onpointerup=ui('marco').onpointercancel=()=>{
    ui('marco').onpointermove=ui('marco').onpointerup=ui('marco').onpointercancel=null;
    const q=p;
    if(movido && piezaMarco()===q) cambiar(p.id?'ajustar-capa':'ajustar',{...(p.id?{capa:p.id}:{prenda:id}),x:q.x,y:q.y,ancho:q.ancho}); else soltarEdicion();
  };
};

function preguntar(texto,valor=''){
  const d=ui('dialogo'); ui('dialogo-texto').textContent=texto; ui('dialogo-valor').value=valor; d.returnValue='no'; d.showModal();
  return new Promise(ok=>d.onclose=()=>ok(d.returnValue==='si' ? ui('dialogo-valor').value.trim() : ''));
}
ui('retirar').onclick=()=>cambiar('retirar',{prenda:elegida}).then(()=>avisar('Fuera del vestuario. El dibujo sigue en la carpeta ropa y puedes deshacer.'));
ui('deshacer').onclick=()=>cambiar('deshacer');
ui('guardar-conjunto').onclick=async()=>{
  const nombre=await preguntar('Nombre del conjunto');
  if(nombre && await cambiar('guardar-conjunto',{nombre})) avisar('Conjunto guardado: '+nombre+'.');
};
ui('exportar').onclick=async()=>{
  const nombre=await preguntar('Nombre de la carpeta para los PNG','directo');
  if(!nombre) return;
  ui('exportar').disabled=true; avisar('Creando los cuatro PNG…');
  try{await cola;avisar('Listo: '+(await llamar('/api/exportar',{personaje:idActual(),nombre})).carpeta)}catch(e){avisar(e.message)}
  ui('exportar').disabled=false;
};
ui('nueva').onsubmit=async e=>{
  e.preventDefault();
  const f=e.target, d=new FormData(f), archivo=d.get('imagen');
  const base64=await new Promise((ok,mal)=>{const l=new FileReader();l.onload=()=>ok(l.result);l.onerror=mal;l.readAsDataURL(archivo)});
  if(await cambiar('agregar',{nombre:d.get('nombre'),zona:d.get('zona'),procedencia:d.get('procedencia')||undefined,base64})){f.reset();f.closest('details').open=false}
};

// Conversación con Claude o Codex
function anotar(clase,texto){const p=crear('p',{className:clase,textContent:texto});ui('charla').append(p);p.scrollIntoView({block:'nearest'});return p}
ui('pedido').onsubmit=async e=>{
  e.preventDefault();
  const mensaje=ui('mensaje').value.trim(); if(!mensaje) return;
  const anteriores=charla.slice(), motor=ui('motor').value;
  anotar('yo',mensaje); charla.push({de:'yo',texto:mensaje});
  ui('mensaje').value=''; ui('enviar').disabled=true; ui('parar').disabled=false;
  let paso=anotar('paso',(motor==='claude'?'Claude':'Codex')+' está empezando…'), ultimo='';
  const recibir=a=>{
    if(a.paso) paso.textContent=(pasos[a.paso]??a.paso)+'…';
    if(a.texto){ultimo=a.texto;paso.before(crear('p',{textContent:a.texto}))}
    if(a.error){charla.push({de:'ia',texto:a.error});paso.before(crear('p',{className:'error',textContent:a.error}))}
  };
  try{
    const r=await fetch('/api/ia',{method:'POST',headers:{'Content-Type':'application/json','X-Orbita':'1'},body:JSON.stringify({motor,mensaje,personaje:idActual(),anteriores})});
    if(!r.ok) throw new Error((await r.json()).error);
    const lector=r.body.pipeThrough(new TextDecoderStream()).getReader(); let resto='';
    for(;;){
      const {value,done}=await lector.read(); if(done) break;
      const lineas=(resto+value).split('\n'); resto=lineas.pop();
      for(const l of lineas) if(l) recibir(JSON.parse(l));
    }
    if(ultimo) charla.push({de:'ia',texto:ultimo});
  }catch(err){recibir({error:err instanceof TypeError ? 'El editor no responde. Comprueba que su ventana siga abierta.' : err.message})}
  paso.remove(); ui('enviar').disabled=false; ui('parar').disabled=true;
};
ui('mensaje').onkeydown=e=>{if(e.key==='Enter' && !e.shiftKey && !e.isComposing){e.preventDefault();if(!ui('enviar').disabled) ui('pedido').requestSubmit()}};
ui('parar').onclick=()=>llamar('/api/ia/parar',{}).catch(()=>{});

for(const b of document.querySelectorAll('[role=tab]')) b.onclick=()=>{
  for(const o of document.querySelectorAll('[role=tab]')){o.setAttribute('aria-selected',o===b);ui('panel-'+o.dataset.panel).hidden=o!==b}
  ui('titulo-panel').textContent=b.textContent.trim()+'.exe';
  colocarMarco();
};
document.querySelector('[data-panel=directo]').click();
(async()=>{
  if(location.protocol.startsWith('http')) servidor=await fetch('/api/estado').then(r=>r.json()).then(j=>j.orbita?j:null).catch(()=>null);
  ui('sin-servidor').hidden=ui('mando-falta').hidden=!!servidor;
  if(servidor) conectarEstudio();
  for(const e of document.querySelectorAll('.con-servidor')) e.hidden=!servidor;
  for(const e of document.querySelectorAll('[data-sin-servidor]')) e.hidden=!!servidor;
  ui('pedido').hidden=!servidor;
  const hay=servidor?.ia ?? {};
  for(const o of ui('motor').options) if(!hay[o.value]){o.disabled=true;o.textContent+=' (no encontrado)'}
  ui('motor').value=hay.claude?'claude':hay.codex?'codex':'';
  ui('ia-falta').hidden=hay.claude||hay.codex;
  ui('ia-falta').textContent=servidor?'No encuentro Claude Code ni Codex en este equipo. Instala uno, inicia sesión y vuelve a abrir el editor.':'Para pedir cambios a la IA, abre "Abrir editor.cmd" en la carpeta del proyecto.';
  ui('enviar').disabled=!(hay.claude||hay.codex);
  dibujarPanel();
  document.dispatchEvent(new Event('editor-listo'));
})();
