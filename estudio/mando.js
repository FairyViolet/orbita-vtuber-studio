// Mando: enseña lo que está pasando en el estudio y le envía órdenes. Sirve en el PC y en el móvil.
const ui=id=>document.getElementById(id);
const nombres=['Reposo','Habla','Ojos cerrados','Habla y ojos cerrados'];
const cortos=['Reposo','Habla','Parpadeo','Ambos'];
let estado={}, vest=null, vestLeido='', cuadros=[], personaje='', turno=0;
async function enviar(ruta,dato){
  const r=await fetch(ruta,{method:'POST',headers:{'Content-Type':'application/json','X-Orbita':'1'},body:JSON.stringify(dato)});
  if(!r.ok) throw new Error((await r.json().catch(()=>({}))).error ?? 'Sin conexión.');
  return r.json();
}
function avisar(t=''){ui('aviso').textContent=t;ui('aviso').hidden=!t}
const fallo=e=>avisar(e instanceof TypeError?'No llego al PC. Comprueba que Órbita siga abierta y que estés en el mismo wifi.':e.message);
const ordenar=(op,valor)=>enviar('/api/mando',{op,valor}).catch(fallo);

const botones=cortos.map((t,i)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>ordenar('pose',i);return b});
ui('poses').append(...botones);
ui('parpadeo').onchange=()=>ordenar('parpadeo',ui('parpadeo').checked);

function pintar(){
  const abierto=!!estado.estudio, c=cuadros[estado.cuadro ?? 0], e=ui('espejo');
  ui('estado').textContent=abierto?nombres[estado.cuadro ?? 0]:'En pausa';
  botones.forEach((b,i)=>{b.setAttribute('aria-pressed',abierto && estado.pose===i);b.disabled=!abierto});
  ui('hablar').disabled=ui('parpadeo').disabled=!abierto;
  ui('parpadeo').checked=!!estado.parpadeo;
  if(!c) return;
  if(e.width!==c.width || e.height!==c.height){e.width=c.width;e.height=c.height}
  const x=e.getContext('2d'); x.clearRect(0,0,e.width,e.height); x.drawImage(c,0,0);
}
function chip(texto,activo,orden){
  const b=document.createElement('button'); b.textContent=texto; b.setAttribute('aria-pressed',activo);
  b.onclick=()=>cambiar(...orden);
  return b;
}
async function usar(nuevo){
  vest=nuevo; vestLeido=JSON.stringify(nuevo);
  const puesto=vest?.puesto ?? [];
  ui('conjuntos').replaceChildren(...Object.entries(vest?.conjuntos ?? {}).map(([id,c])=>
    chip(c.nombre,conjuntoIgual(vest,c) && c.prendas.length===puesto.length && c.prendas.every(p=>puesto.includes(p)) && JSON.stringify(c.aspecto ?? {})===JSON.stringify(vest.aspecto ?? {}),['usar-conjunto',{conjunto:id}])));
  ui('prendas').replaceChildren(...Object.entries(vest?.prendas ?? {}).map(([id,p])=>chip(p.nombre,puesto.includes(id),[puesto.includes(id)?'quitar':'poner',{prenda:id}])));
  const mio=++turno, r=await componer(personaje,vest);
  if(mio===turno){cuadros=r.cuadros;pintar()}
}
async function cambiar(op,datos={}){
  avisar();
  try{await usar((await enviar('/api/cambio',{personaje,op,datos})).vestuario)}catch(e){fallo(e)}
}
ui('deshacer').onclick=()=>cambiar('deshacer');
async function vigilar(){
  if(personaje && !document.hidden){
    const id=personaje, v=await leerVestuario(id);
    if(id===personaje && (v || !vest) && (JSON.stringify(v)!==vestLeido || !cuadros.length)) await usar(v);
  }
  setTimeout(vigilar,1500);
}

// Hablar: se repite la orden mientras se pulsa para que el estudio sepa que el mando sigue ahí.
let pulso, cola=Promise.resolve();
const boca=v=>{cola=cola.then(()=>ordenar('hablar',v))};
function callar(){if(!pulso) return;clearInterval(pulso);pulso=0;ui('hablar').classList.remove('activo');boca(false)}
function hablar(){if(pulso || ui('hablar').disabled) return;ui('hablar').classList.add('activo');boca(true);pulso=setInterval(()=>boca(true),500)}
ui('hablar').onpointerdown=e=>{ui('hablar').setPointerCapture(e.pointerId);hablar()};
ui('hablar').onpointerup=ui('hablar').onpointercancel=ui('hablar').onblur=callar;
ui('hablar').oncontextmenu=e=>e.preventDefault();
ui('hablar').onkeydown=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();hablar()}};
ui('hablar').onkeyup=callar;
document.addEventListener('visibilitychange',()=>{if(document.hidden) callar()});

const canal=new EventSource('/api/eventos');
canal.onmessage=e=>{
  estado=JSON.parse(e.data);
  if(estado.personaje && estado.personaje!==personaje){personaje=estado.personaje;cuadros=[];vest=null;vestLeido='';ui('titulo').textContent=personaje+'.exe'}
  avisar(estado.estudio?'':'Abre Órbita en el PC para manejar al personaje.');
  if(!estado.estudio) callar();
  pintar();
};
canal.onerror=()=>{
  callar(); estado={...estado,estudio:false}; pintar(); ui('estado').textContent='Sin conexión';
  avisar('Se cortó la conexión con el PC. Si se desconectó el móvil, escanea el código nuevo.');
};
vigilar();
