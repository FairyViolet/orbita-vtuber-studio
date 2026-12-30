// Malla editable en WebGL 2. El render de Cycles se pide solo desde el editor local.
(()=>{
const $=id=>document.getElementById(id), visor=$('lienzo'), gl=visor.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
const nota=t=>$('nota').textContent=t;
if(!gl){nota('Este navegador no dispone de WebGL 2. Abre la herramienta en Edge o Chrome con aceleración gráfica.');return}
const programa=gl.createProgram();
function shader(tipo,codigo){
  const s=gl.createShader(tipo);gl.shaderSource(s,codigo);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(programa,s);
}
shader(gl.VERTEX_SHADER,`#version 300 es
in vec3 pos;
in vec3 normal;
in vec2 uv;
uniform float giro,alto,zoom,inclinacion;
out vec2 tex;
out vec3 N;
void main(){
  float c=cos(giro),s=sin(giro);
  float u=cos(inclinacion),v=sin(inclinacion);
  mat3 rot=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,u,v,0.,-v,u);
  N=rot*vec3(normal.xy*alto,normal.z);
  vec3 p=rot*vec3(pos.xy,(pos.z-.22)*alto);
  gl_Position=vec4(.982*p.xy*zoom-vec2(0.,.018),-p.z*.65,1.);
  tex=uv;
}`);
shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
in vec2 tex;
in vec3 N;
uniform sampler2D dibujo;
uniform bool ilustracion;
uniform float luz,potencia,borde,suavidad;
uniform vec3 clave,perfil;
out vec4 color;
void main(){
  vec4 rgba=texture(dibujo,tex);
  if(ilustracion){color=vec4(rgba.rgb*rgba.a,rgba.a);return;}
  if(rgba.a<.035) discard;
  vec3 n=normalize(N), l=normalize(vec3(sin(luz),.45,.52+cos(luz)));
  float dif=max(dot(n,l),0.);
  float lateral=max(dot(n,normalize(vec3(luz>0.?-1.:1.,.6,.1))),0.);
  float brillo=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),mix(55.,9.,suavidad));
  vec3 tono=rgba.rgb*(vec3(.55,.54,.62)+clave*.51*potencia*dif)+.042*brillo*potencia+perfil*.23*lateral*lateral*borde;
  color=vec4(tono*rgba.a,rgba.a);
}`);
gl.linkProgram(programa);
if(!gl.getProgramParameter(programa,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(programa));
gl.useProgram(programa);gl.enable(gl.DEPTH_TEST);
const textura=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,textura);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
const buffers=[0,1,2,3].map(()=>gl.createBuffer());
let modelo,fuente,turno=0,nombre='retrato',clave='';
let acabado='2d',modo='girar',estilo='estudio',disponible=false,trabajo=null;
const antes=[],despues=[],historia=new Map();
const campos=['prof','giro','inclinacion','zoom','luz','potencia','borde','suavidad'];
const paletas={estudio:[[1,.96,.92],[.8,.64,1]],luna:[[.72,.82,1],[.35,.83,1]],atardecer:[[1,.75,.59],[1,.36,.55]]};
const valor=k=>Number($(k).value);
const uniformes=Object.fromEntries(['ilustracion','alto','giro','inclinacion','zoom','luz','potencia','borde','suavidad','clave','perfil'].map(k=>[k,gl.getUniformLocation(programa,k)]));
const rad=v=>v*Math.PI/180;
function dibujar(){
  for(const k of [...campos,'radio','fuerza']) $(k+'-v').textContent=$(k).value+(['giro','luz','inclinacion'].includes(k)?'°':' %');
  if(!modelo)return;
  gl.uniform1i(uniformes.ilustracion,acabado==='2d');
  gl.uniform1f(uniformes.alto,valor('prof')/100);
  for(const k of ['giro','luz','inclinacion'])gl.uniform1f(uniformes[k],rad(valor(k)));
  for(const k of ['zoom','potencia','borde','suavidad'])gl.uniform1f(uniformes[k],valor(k)/100);
  gl.uniform3fv(uniformes.clave,paletas[estilo][0]);gl.uniform3fv(uniformes.perfil,paletas[estilo][1]);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.drawElements(gl.TRIANGLES,modelo.ind.length,gl.UNSIGNED_INT,0);
}
// Máscara de contorno, volumen suave de cabeza y hombros y detalles del relieve.
function malla(c,id){
  const lado=193,n=lado*lado,paso=2/(lado-1);
  const mini=lienzo(lado,lado).getContext('2d');mini.drawImage(c,0,0,lado,lado);
  const pix=mini.getImageData(0,0,lado,lado).data;
  const pos=new Float32Array(n*3),normal=new Float32Array(n*3),uv=new Float32Array(n*2),caras=[];
  const alpha=i=>pix[i*4+3], z=alturasBase(c,id);
  for(let j=0,k=0;j<lado;j++)for(let i=0;i<lado;i++,k++){
    const x=i*paso-1,y=1-j*paso;
    pos.set([x,y,z[k]],3*k);uv.set([(x+1)/2,(1-y)/2],k*2);
    if(i&&j && Math.max(alpha(k),alpha(k-1),alpha(k-lado),alpha(k-lado-1))>6)
      caras.push(k-lado-1,k-1,k,k-lado-1,k,k-lado);
  }
  if(!caras.length)throw Error('La imagen está vacía.');
  const m={pos,normal,uv,ind:new Uint32Array(caras),inicial:pos.slice()};
  normales(m);
  return m;
}
const lado=193;
function normales({pos,normal}){
  const paso=2/(lado-1),n=lado*lado,z=k=>pos[3*k+2];
  for(let k=0;k<n;k++){
    const dx=(z(k%lado?k-1:k)-z(k%lado===lado-1?k:k+1))/(paso*2);
    const dy=(z(k<n-lado?k+lado:k)-z(k>=lado?k-lado:k))/(paso*2);
    const len=Math.hypot(dx,dy,1);
    normal.set([dx/len,dy/len,1/len],k*3);
  }
}
async function cargar(archivo,proyecto){
  const t=++turno,id=archivo?'archivo':$('fuente').value;
  $('resultado').hidden=true;
  const activar=si=>{$('png').disabled=$('glb').disabled=$('proyecto').disabled=!si;$('render').disabled=!si||!disponible||!!trabajo;$('directo').disabled=!si||!Object.hasOwn(personajes,nombre)};
  activar(false);nota('Preparando el relieve…');
  try{
    let dibujo;
    if(proyecto){
      dibujo=new Image();dibujo.src='data:image/png;base64,'+proyecto.png;await dibujo.decode();
      if(dibujo.width!==1254 || dibujo.height!==1254)throw Error('Tamaño de proyecto incorrecto.');
    }else if(archivo){
      if(archivo.size>25000000 || archivo.type!=='image/png') throw Error('Elige un PNG de hasta 25 MB.');
      dibujo=await createImageBitmap(archivo);
    }else if(id==='ilustracion') dibujo=await cargarImagen('iris-estilizada.png');
    else{
      const v=await leerVestuario(id), r=await componer(id,v);
      if(r.fallos.length)throw Error('Faltan archivos: '+r.fallos.join(', '));
      dibujo=r.cuadros[$('pose').selectedIndex];
    }
    const guardado=!archivo && id!=='ilustracion' ? await leerRelieve(id) : null;
    if(t!==turno)return;
    if(!dibujo)throw Error('No se pudo abrir el dibujo.');
    const c=lienzo(1254,1254), k=c.width/Math.max(dibujo.width,dibujo.height);
    c.getContext('2d').drawImage(dibujo,(1254-dibujo.width*k)/2,1254-dibujo.height*k,dibujo.width*k,dibujo.height*k);
    const m=malla(c,id);
    // Los archivos abiertos también conservan su escultura durante la sesión.
    const nueva=archivo?'archivo:'+archivo.name+':'+archivo.size:id;
    if(modelo)historia.set(clave,{pos:modelo.pos.slice(),antes:antes.slice(),despues:despues.slice()});
    const previa=historia.get(nueva), z=!previa && guardado && alturasDe(guardado);
    antes.length=despues.length=0;
    if(proyecto){
      for(let i=0;i<lado*lado;i++)m.pos[3*i+2]=proyecto.z[i];
      normales(m);estilo=proyecto.estilo;seleccionarAcabado(proyecto.acabado??'3d');
      for(const k of [...campos,'lado','muestras'])$(k).value=proyecto[k];
      for(const b of $('presets').children)b.setAttribute('aria-pressed',b.dataset.estilo===estilo);
    }else if(previa){
      for(let i=2;i<m.pos.length;i+=3)m.pos[i]=previa.pos[i];
      antes.push(...previa.antes);despues.push(...previa.despues);normales(m);
    }else if(z){
      for(let i=0;i<z.length;i++)m.pos[3*i+2]=z[i];
      normales(m);estilo=guardado.estilo;if(acabado!=='capas')seleccionarAcabado(guardado.acabado??'3d');
      for(const k of ['prof','luz','potencia','borde','suavidad'])$(k).value=guardado[k];
      for(const b of $('presets').children)b.setAttribute('aria-pressed',b.dataset.estilo===estilo);
    }
    botonesHistorial();
    ['pos','normal','uv'].forEach((campo,i)=>{
      const loc=gl.getAttribLocation(programa,campo);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.bufferData(gl.ARRAY_BUFFER,m[campo],gl.STATIC_DRAW);
      gl.vertexAttribPointer(loc,i===2?2:3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[3]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.ind,gl.STATIC_DRAW);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
    nombre=archivo?'retrato':id;clave=nueva;modelo=m;fuente=c;
    $('pose').disabled=!!archivo || id==='ilustracion';
    $('cargar').textContent=archivo?'Usar personaje seleccionado':'Recargar diseño guardado';
    $('origen').textContent=nombre+' · '+(m.ind.length/3).toLocaleString('es')+' triángulos';
    dibujar();elegirModo(modo);
    activar(true);
    abrirCapas(true);
  }catch(e){
    if(t!==turno)return;
    // El retrato anterior sigue abierto: se puede guardar y continuar.
    if(modelo)activar(true);
    nota(e.name==='InvalidStateError'||e.name==='EncodingError'?'No se pudo abrir el dibujo. El retrato anterior sigue aquí.':e.message);
  }
}
// glTF 2.0 binario. Posiciones, normales, UV, índices y textura PNG en un solo archivo.
async function exportar(){
  const {pos,normal,uv,ind}=modelo, factor=Number($('prof').value)/100;
  const p=pos.slice(),n=normal.slice();
  let maxZ=0;
  for(let i=0;i<p.length;i+=3){
    p[i+2]*=factor;maxZ=Math.max(maxZ,p[i+2]);
    n[i]*=factor;n[i+1]*=factor;
    const l=Math.hypot(n[i],n[i+1],n[i+2]);
    n[i]/=l;n[i+1]/=l;n[i+2]/=l;
  }
  const png=await new Promise(ok=>fuente.toBlob(ok));
  const partes=[p,n,uv,ind,new Uint8Array(await png.arrayBuffer())];
  let total=0;
  const vistas=partes.map(a=>{const v={buffer:0,byteOffset:total,byteLength:a.byteLength};total+=a.byteLength;return v});
  const doc={asset:{version:'2.0',generator:'Órbita · Relieve'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
   meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],
   buffers:[{byteLength:total}],bufferViews:vistas,images:[{bufferView:4,mimeType:'image/png'}],textures:[{source:0}],
   materials:[{doubleSided:true,alphaMode:'MASK',alphaCutoff:.35,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.8}}],
   accessors:[{bufferView:0,componentType:5126,type:'VEC3',count:p.length/3,min:[-1,-1,0],max:[1,1,maxZ]},
    {bufferView:1,componentType:5126,type:'VEC3',count:n.length/3},{bufferView:2,componentType:5126,type:'VEC2',count:uv.length/2},
    {bufferView:3,componentType:5125,type:'SCALAR',count:ind.length}]};
  const json=new TextEncoder().encode(JSON.stringify(doc)),pad=n=>(4-n%4)%4;
  const a=json.length+pad(json.length),b=total+pad(total);
  return new Blob([new Uint32Array([0x46546c67,2,28+a+b,a,0x4e4f534a]),json,new Uint8Array(pad(json.length)).fill(32),new Uint32Array([b,0x004e4942]),...partes,new Uint8Array(pad(total))],{type:'model/gltf-binary'});
}
function bajar(blob,ext){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nombre+'-relieve.'+ext;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('png').onclick=async()=>{
  if(acabado==='capas')return bajar(await capas2d.png(),'png');
  dibujar();visor.toBlob(b=>bajar(b,'png'))};
$('glb').onclick=async()=>bajar(await exportar(),'glb');
function serializar(){
  const alturas=new Float32Array(lado*lado);
  for(let i=0;i<alturas.length;i++)alturas[i]=modelo.pos[3*i+2];
  const datos=Object.fromEntries([...campos,'lado','muestras'].map(k=>[k,valor(k)]));
  let bytes='';
  const b=new Uint8Array(alturas.buffer);
  for(let i=0;i<b.length;i+=8192)bytes+=String.fromCharCode(...b.subarray(i,i+8192));
  return {...datos,version:1,estilo,acabado:acabado==='capas'?'2d':acabado,png:fuente.toDataURL().split(',')[1],alturas:btoa(bytes)};
}
$('proyecto').onclick=()=>bajar(new Blob([JSON.stringify(serializar())],{type:'application/octet-stream'}),'orbita');
$('directo').onclick=async()=>{
  const {png,...datos}=serializar();
  $('directo').disabled=true;
  try{
    const r=await fetch('/api/relieve',{method:'POST',headers:{'Content-Type':'application/json','X-Orbita':'1'},body:JSON.stringify({...datos,personaje:nombre})});
    if(!r.ok)throw Error((await r.json()).error);
    nota('Guardado. Elige 3D en el estudio para verlo en directo y en OBS.');
  }catch(e){nota(e instanceof TypeError?'La app no responde. Vuelve a abrirla.':e.message)}
  $('directo').disabled=false;
};
$('archivo').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value='';
  if(!/\.orbita$/i.test(f.name))return cargar(f);
  try{
    if(f.size>16000000)throw Error();
    const p=JSON.parse(await f.text());
    if(!['2d','3d'].includes(p.acabado??'3d') || p.version!==1 || !Object.hasOwn(paletas,p.estilo) || !p.png.startsWith('iVBORw0KGgo'))throw Error();
    for(const k of campos)if(!Number.isFinite(p[k])||p[k]<Number($(k).min)||p[k]>Number($(k).max))throw Error();
    if(![768,1254,2048,4096].includes(p.lado)||![8,32,64,128].includes(p.muestras))throw Error();
    p.z=new Float32Array(Uint8Array.from(atob(p.alturas),t=>t.charCodeAt(0)).buffer);
    if(p.z.length!==lado*lado||p.z.some(z=>!Number.isFinite(z)||z<0||z>1))throw Error();
    await cargar(f,p);
  }catch{nota('Proyecto no válido. Elige un archivo .orbita de este taller.')}
};
function botonesHistorial(){
  $('deshacer').disabled=!antes.length;$('rehacer').disabled=!despues.length;
}
function guardarPaso(){
  if(antes.length>=24)antes.shift();
  antes.push(modelo.pos.slice());despues.length=0;botonesHistorial();
}
function refrescar(){
  normales(modelo);
  for(const [i,buf] of [modelo.pos,modelo.normal].entries()){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf);
  }
  $('resultado').hidden=true;dibujar();botonesHistorial();
}
function recuperar(de,a){
  if(!de.length)return;
  a.push(modelo.pos.slice());modelo.pos.set(de.pop());refrescar();
}
$('deshacer').onclick=()=>recuperar(antes,despues);
$('rehacer').onclick=()=>recuperar(despues,antes);
function elegirModo(m){
  modo=m;
  for(const b of $('modos').children)b.setAttribute('aria-pressed',b.dataset.modo===m);
  $('ajuste').hidden=m==='girar';$('pincel').hidden=true;visor.style.cursor=m==='girar'?'grab':'crosshair';
  $('resultado').hidden=true;
  nota(m==='girar'?'Arrastra para girar e inclinar.':'Pinta sobre el retrato. Deshacer revierte el trazo completo.');
}
for(const b of $('modos').children)b.onclick=()=>elegirModo(b.dataset.modo);
function seleccionarAcabado(a){
  acabado=a;
  for(const b of $('acabados').children)b.setAttribute('aria-pressed',b.dataset.acabado===a);
  $('iluminacion').hidden=a==='2d';
  const capas=a==='capas';
  $('pose').parentElement.hidden=capas;$('opciones2d').hidden=$('lienzo2d').hidden=!capas;$('opciones3d').hidden=visor.hidden=capas;
  $('modos').hidden=$('deshacer').hidden=$('rehacer').hidden=capas;if(capas)elegirModo('girar');
  $('glb').hidden=$('proyecto').hidden=capas;$('directo').hidden=capas||location.protocol==='file:';
  if(!capas)globalThis.capas2d?.apagar();
  else abrirCapas();
  $('explicacion').textContent=capas?'Cada grupo es una lámina plana: posa la cara y elige el trazo. Blender guarda las láminas separadas en el archivo .blend.':a==='2d'?'Conserva los colores y las sombras del dibujo al girar. El archivo .blend incluye ambos acabados.':'La luz sigue el relieve. Ajusta la iluminación más abajo. El archivo .blend incluye ambos acabados.';
  $('resultado').hidden=true;
}
async function abrirCapas(recargar){
  if(acabado!=='capas'||!modelo)return;
  if(!globalThis.capas2d)return nota('Preparando las capas…');
  nota('Preparando las capas…');
  try{
    const id=$('fuente').value;
    if(!Object.hasOwn(personajes,nombre))throw Error('Capas 2D necesita un personaje de Órbita, no una imagen suelta.');
    await capas2d.activar(id,recargar);
    if(acabado==='capas')nota('Arrastra para girar la cabeza.');
  }catch(e){if(acabado==='capas'){seleccionarAcabado('2d');dibujar();nota(e.message)}}
}
// Las capas son el acabado inicial. Si el personaje no las tiene separadas, se queda la ilustración 2D.
if(location.protocol!=='file:')seleccionarAcabado('capas');
document.addEventListener('capas2d-lista',()=>abrirCapas());
$('lienzo2d').onpointerdown=e=>{
  if(e.button)return;
  const c=$('lienzo2d');c.setPointerCapture(e.pointerId);
  c.onpointermove=m=>capas2d.girar(m.movementX*70/c.clientWidth,m.movementY*50/c.clientHeight);
  c.onlostpointercapture=()=>{c.onpointermove=null};
};
for(const b of $('acabados').children)b.onclick=()=>{seleccionarAcabado(b.dataset.acabado);dibujar()};
function iluminar(e){
  estilo=e;
  for(const b of $('presets').children)b.setAttribute('aria-pressed',b.dataset.estilo===e);
  $('resultado').hidden=true;dibujar();
}
for(const b of $('presets').children)b.onclick=()=>iluminar(b.dataset.estilo);
for(const id of [...campos,'radio','fuerza'])$(id).oninput=()=>{$('resultado').hidden=true;dibujar()};
$('reinicio').onclick=()=>{
  for(const id of campos)$(id).value=$(id).defaultValue;
  if(modelo){guardarPaso();modelo.pos.set(modelo.inicial);refrescar()}
  iluminar('estudio');elegirModo('girar');
};
$('fondo').onchange=()=>$('visor').className=$('fondo').value;
let trazo;
function cursor(e){
  const rect=visor.getBoundingClientRect(),w=Math.min(rect.width,rect.height),r=valor('radio')/100;
  const u=e.clientX-rect.left,v=e.clientY-rect.top;
  $('pincel').hidden=modo==='girar';
  Object.assign($('pincel').style,{width:r*w+'px',height:r*w+'px',left:u+'px',top:v+'px'});
  return {x:(2*u-rect.width)/w,y:(rect.height-2*v)/w,r};
}
// Proyectar los vértices como en el shader permite esculpir sin perder el ángulo de la cámara.
function esculpir({x,y,r}){
  const {pos}=modelo,base=modo==='alisar'?pos.slice():pos;
  const a=rad(valor('giro')),b=rad(valor('inclinacion')),g=valor('zoom')*.00982,h=valor('prof')*.01;
  const c=Math.cos(a),s=Math.sin(a),u=Math.cos(b),v=Math.sin(b),f=valor('fuerza')*.01;
  for(let i=2;i<pos.length;i+=3){
    const X=pos[i-2],Y=pos[i-1],Z=(pos[i]-.22)*h;
    const dx=g*(c*X+s*(v*Y+u*Z))-x,dy=g*(u*Y-v*Z)-.018-y;
    const distancia=(dx*dx+dy*dy)/(r*r);
    if(distancia>=1)continue;
    const peso=(1-distancia)**2*f;
    if(modo==='alisar'){
      const k=(i-2)/3;
      if(k<lado||k>=lado*(lado-1)||k%lado===0||k%lado===lado-1)continue;
      const medio=.25*(base[i-3]+base[i+3]+base[i-3*lado]+base[i+3*lado]);
      pos[i]+=peso*(medio-pos[i]);
    }else pos[i]=Math.max(0,Math.min(1,pos[i]+(modo==='elevar'?1:-1)*peso*.035));
  }
}
visor.onpointerdown=e=>{
  if(!modelo||trazo||e.button!==0)return;
  visor.setPointerCapture(e.pointerId);
  trazo={id:e.pointerId,x:e.clientX,y:e.clientY,a:valor('giro'),b:valor('inclinacion'),m:cursor(e)};
  if(modo!=='girar'){guardarPaso();esculpir(trazo.m);refrescar()}
};
visor.onpointermove=e=>{
  const m=cursor(e);
  if(!trazo||trazo.id!==e.pointerId)return;
  if(modo==='girar'){
    $('giro').value=trazo.a+90*(e.clientX-trazo.x)/visor.clientWidth;
    $('inclinacion').value=trazo.b+70*(e.clientY-trazo.y)/visor.clientHeight;
    dibujar();return;
  }
  const dx=m.x-trazo.m.x,dy=m.y-trazo.m.y,dist=Math.hypot(dx,dy);
  if(dist<m.r*.09)return;
  const pasos=Math.min(12,Math.ceil(dist/(m.r*.33)));
  for(let j=1;j<=pasos;j++)esculpir({x:trazo.m.x+dx*j/pasos,y:trazo.m.y+dy*j/pasos,r:m.r});
  trazo.m=m;refrescar();
};
visor.onlostpointercapture=()=>{trazo=null;$('pincel').hidden=true};
visor.onpointerleave=()=>$('pincel').hidden=true;

const estado=t=>$('estadoGPU').textContent=t;
async function contarRenders(ruta='/api/renders',op){
  const r=await fetch(ruta,op);if(!r.ok)throw Error((await r.json()).error);
  const d=await r.json();
  $('renders-info').textContent=d.total?'Renders guardados: '+d.total+' · '+d.mb+' MB':'';
  $('limpiar').hidden=!d.sobran;$('limpiar').textContent='Borrar los '+d.sobran+' más antiguos ('+d.mbSobran+' MB)';
}
$('limpiar').onclick=async()=>{
  if(!confirm('Se borrarán para siempre los renders antiguos. Se conservan los tres últimos. ¿Continuar?'))return;
  try{await contarRenders('/api/renders/limpiar',{method:'POST',headers:{'Content-Type':'application/json','X-Orbita':'1'},body:'{}'})}catch(e){estado(e.message)}
};
async function detectar(){
  try{
    if(location.protocol==='file:')throw Error();
    const info=await (await fetch('/api/render')).json();
    $('directo').hidden=false;contarRenders().catch(()=>{});
    disponible=!!info.blender;
    estado(disponible?'Blender Cycles · OptiX / CUDA':'No se encontró Blender en este equipo.');
  }catch{estado('Para usar Cycles abre Abrir editor.cmd y entra en Capas → Relieve 3D.')}
  $('opciones').hidden=!disponible;
  $('render').disabled=!disponible || !modelo;
}
$('volver').onclick=()=>$('resultado').hidden=true;
$('cancelar').onclick=()=>trabajo?.abort();
$('render').onclick=async()=>{
  if(!modelo||trabajo||!disponible)return;
  trabajo=new AbortController();
  $('resultado').hidden=$('archivos').hidden=$('render').hidden=true;
  $('cancelar').hidden=false;
  const inicio=Date.now();let paso='Preparando textura…';
  const actualizar=()=>estado(paso+' · '+Math.floor((Date.now()-inicio)/1000)+' s');
  const reloj=setInterval(actualizar,1000);actualizar();
  try{
    const datos=acabado==='capas'?{...await capas2d.datos(valor('lado')),muestras:valor('muestras')}:serializar();
    const r=await fetch('/api/render',{method:'POST',signal:trabajo.signal,
      headers:{'Content-Type':'application/json','X-Orbita':'1'},body:JSON.stringify(datos)});
    if(!r.ok)throw Error((await r.json()).error);
    const lector=r.body.pipeThrough(new TextDecoderStream()).getReader();
    let resto='';
    for(;;){
      const {value,done}=await lector.read();
      if(done)throw Error('Se perdió la conexión con Blender.');
      const lineas=(resto+value).split('\n');resto=lineas.pop();
      for(const l of lineas)if(l){
        const info=JSON.parse(l);
        if(info.error)throw Error(info.error);
        if(info.paso){paso=info.paso;actualizar()}
        if(info.fin){
          const ruta='/api/render/'+info.carpeta+'/';
          $('imagen').href=ruta+'render.png';$('escena3d').href=ruta+'escena.blend';
          $('resultado').querySelector('img').src=$('imagen').href;
          $('resultado').hidden=$('archivos').hidden=false;
          estado(info.gpu+' · '+info.segundos+' s · renders/'+info.carpeta);
          return;
        }
      }
    }
  }catch(e){estado(e.name==='AbortError'?'Render cancelado.':e.message)}
  finally{clearInterval(reloj);trabajo=null;contarRenders().catch(()=>{});$('render').hidden=false;$('cancelar').hidden=true}
};
detectar();
dibujar();
if(location.protocol==='file:'){
  $('guardado').hidden=true;$('importar').open=true;nota('Elige un PNG exportado o abre Relieve desde la pestaña Capas del editor.');
}else{
  for(const [id,n] of Object.entries(personajes))$('fuente').add(new Option(n,id));
  $('fuente').add(new Option('Iris · ilustración 3D','ilustracion'));
  const param=new URLSearchParams(location.search).get('personaje');
  $('fuente').value=Object.hasOwn(personajes,param)?param:'iris';
  $('fuente').onchange=$('pose').onchange=$('cargar').onclick=()=>{
    $('archivo').value='';$('pose').disabled=$('fuente').value==='ilustracion';cargar();
  };
  cargar();
}
})();
