// Personaje con volumen en directo. Lo comparten el estudio, la salida para OBS y el Taller 3D.
// Usa como textura los cuatro estados ya compuestos, así que la ropa y los accesorios salen puestos.
const LADO_MALLA=193;
const LUZ_INICIAL={prof:85,luz:-36,potencia:100,borde:65,suavidad:65,estilo:'estudio'};
const PALETAS={estudio:[[1,.96,.92],[.8,.64,1]],luna:[[.72,.82,1],[.35,.83,1]],atardecer:[[1,.75,.59],[1,.36,.55]]};
globalThis.relieves ??= {};
// El relieve esculpido se lee igual que el vestuario, para que también funcione sin servidor.
function leerRelieve(id){
  return new Promise(ok=>{
    const s=document.createElement('script'), fin=v=>{s.remove();ok(v)};
    delete relieves[id];
    s.onload=()=>fin(relieves[id] ?? null); s.onerror=()=>fin(null);
    s.src='../personajes/'+id+'/relieve.js?t='+Date.now();
    document.head.append(s);
  });
}
function alturasDe(relieve){
  const z=new Float32Array(Uint8Array.from(atob(relieve.alturas),c=>c.charCodeAt(0)).buffer);
  return z.length===LADO_MALLA**2 ? z : null;
}
// Volumen estimado de cabeza y hombros cuando nadie ha esculpido el retrato.
function alturasBase(cuadro,id){
  const n=LADO_MALLA, x=lienzo(n,n).getContext('2d'); x.drawImage(cuadro,0,0,n,n);
  const pix=x.getImageData(0,0,n,n).data, z=new Float32Array(n*n);
  const nariz=id==='iris'?[.044,.11]:['ilustracion','iris-luna'].includes(id)?[-.022,.13]:[0,.025];
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const X=i*2/(n-1)-1, Y=1-j*2/(n-1);
    const bulto=(cx,cy,w,h)=>Math.exp(-(((X-cx)/w)**2+((Y-cy)/h)**2));
    z[k]=.37*bulto(0,.29,.56,.63)+.10*bulto(0,.69,.64,.32)
      +.23*bulto(0,-.85,.92,.48)+.11*bulto(0,-.34,.25,.34)
      +.058*bulto(...nariz,.075,.115)+.020*bulto(nariz[0],nariz[1]-.125,.11,.055)
      +(pix[k*4]+pix[k*4+1]+pix[k*4+2])/765*.006;
  }
  return z;
}
// Vaivén suave. «voz» sube y baja poco a poco para que el gesto no dé saltos.
function movimiento(t,voz,cuanto){
  const k=cuanto/100, s=Math.sin;
  return {giro:k*(5*s(t*.53)+2.5*s(t*1.17+1)+voz*2*s(t*4.6)), inclinacion:k*(2*s(t*.71+2)+voz*2*s(t*6.1)),
    alza:k*(.007*(1+s(t*1.9))+voz*.008*Math.abs(s(t*6.6)))};
}
// Suma el gesto del iPhone al vaivén. Se suaviza para quitar el temblor del sensor.
const cara={dato:null,fuerza:1,giro:0,inclinacion:0,ladeo:0};
function seguirCara(m,dt,espejo){
  const d=cara.dato, k=Math.min(1,dt*(d?14:4)), tope=(v,t)=>Math.max(-t,Math.min(t,v));
  const s=espejo?-1:1, meta={giro:d?tope(d.giro*s,28):0,inclinacion:d?tope(d.inclinacion,16):0,ladeo:d?tope(d.ladeo*s,16):0};
  for(const q in meta) cara[q]+=(meta[q]-cara[q])*k;
  const base=m ?? {giro:0,inclinacion:0,alza:0};
  if(!m && !d && Math.abs(cara.giro)+Math.abs(cara.inclinacion)+Math.abs(cara.ladeo)<.05) return null;
  return {alza:base.alza,giro:base.giro+cara.giro,inclinacion:base.inclinacion+cara.inclinacion,ladeo:cara.ladeo};
}
function ladear(c,m){c.style.transformOrigin='50% 100%';c.style.transform=m?.ladeo ? `rotate(${(m.ladeo*.5).toFixed(3)}deg)` : ''}
function mover2D(c,m){
  c.style.transformOrigin='50% 100%';
  c.style.transform=m ? `rotate(${(m.giro*.11+(m.ladeo??0)*.5).toFixed(3)}deg) scaleY(${(1+m.alza).toFixed(4)})` : '';
}
// Devuelve null si el equipo no tiene WebGL 2; quien llama se queda en 2D.
function crearVolumen(){
  const c=lienzo(1254,1254), gl=c.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!gl) return null;
  const n=LADO_MALLA; let programa, u, texturas=[], bufPos, bufNormal, datos=null;
  function preparar(){
    programa=gl.createProgram();
    for(const [tipo,codigo] of [[gl.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec3 pos; layout(location=1) in vec3 normal;
uniform float giro,inclinacion,alto,alza; out vec2 tex; out vec3 N;
void main(){
  float c=cos(giro),s=sin(giro),a=cos(inclinacion),b=sin(inclinacion);
  mat3 rot=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,a,b,0.,-b,a);
  N=rot*vec3(normal.xy*alto,normal.z);
  vec3 p=rot*vec3(pos.xy,(pos.z-.22)*alto);
  // Un poco más grande que el lienzo por abajo: al inclinarse no se ve el corte del torso.
  gl_Position=vec4(1.03*p.x,1.03*(p.y+1.)*(1.+alza)-1.08,-p.z*.65,1.);
  tex=vec2(pos.x+1.,1.-pos.y)*.5;
}`],[gl.FRAGMENT_SHADER,`#version 300 es
precision highp float; in vec2 tex; in vec3 N; uniform sampler2D dibujo;
uniform bool ilustracion; uniform float luz,potencia,borde,suavidad; uniform vec3 clave,perfil; out vec4 color;
void main(){
  vec4 p=texture(dibujo,tex); if(ilustracion){color=p;return;} if(p.a<.035) discard;
  vec3 n=normalize(N), l=normalize(vec3(sin(luz),.45,.52+cos(luz)));
  float dif=max(dot(n,l),0.), lateral=max(dot(n,normalize(vec3(luz>0.?-1.:1.,.6,.1))),0.);
  float brillo=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),mix(55.,9.,suavidad));
  vec3 t=p.rgb*(vec3(.55,.54,.62)+clave*.51*potencia*dif)+p.a*(.042*brillo*potencia+perfil*.23*lateral*lateral*borde);
  color=vec4(min(t,vec3(p.a)),p.a);
}`]]){
      const s=gl.createShader(tipo); gl.shaderSource(s,codigo); gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(programa,s);
    }
    gl.linkProgram(programa); gl.useProgram(programa); gl.enable(gl.DEPTH_TEST);
    u=Object.fromEntries(['ilustracion','giro','inclinacion','alto','alza','luz','potencia','borde','suavidad','clave','perfil'].map(k=>[k,gl.getUniformLocation(programa,k)]));
    [bufPos,bufNormal]=[0,1].map(i=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(i);return b});
    const ind=new Uint32Array((n-1)**2*6); let q=0;
    for(let j=1;j<n;j++)for(let i=1;i<n;i++){const k=j*n+i;ind.set([k-n-1,k-1,k,k-n-1,k,k-n],q);q+=6}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ind,gl.STATIC_DRAW);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    texturas=[0,1,2,3].map(()=>{
      const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      return t;
    });
  }
  function subir(){
    const {cuadros,z}=datos, pos=new Float32Array(n*n*3), normal=new Float32Array(n*n*3), paso=2/(n-1);
    for(let k=0;k<n*n;k++){
      const i=k%n, j=(k-i)/n;
      pos.set([i*paso-1,1-j*paso,z[k]],k*3);
      const dx=(z[i?k-1:k]-z[i<n-1?k+1:k])/(2*paso), dy=(z[j<n-1?k+n:k]-z[j?k-n:k])/(2*paso), l=Math.hypot(dx,dy,1);
      normal.set([dx/l,dy/l,1/l],k*3);
    }
    for(const [b,d] of [[bufPos,pos],[bufNormal,normal]]){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW)}
    cuadros.forEach((q,i)=>{gl.bindTexture(gl.TEXTURE_2D,texturas[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,q)});
  }
  preparar();
  c.addEventListener('webglcontextlost',e=>e.preventDefault());
  c.addEventListener('webglcontextrestored',()=>{preparar();if(datos) subir()});
  const rad=v=>v*Math.PI/180;
  return {lienzo:c,
    cargar(originales,relieve,id){const cuadros=originales.map(c=>enCuadrado(c));datos={cuadros,z:relieve && alturasDe(relieve) || alturasBase(cuadros[0],id),luz:{...LUZ_INICIAL,...relieve}};subir()},
    dibujar(estado,{giro=0,inclinacion=0,alza=0}={}){
      if(!datos || gl.isContextLost()) return;
      const l=datos.luz, [clave,perfil]=PALETAS[l.estilo] ?? PALETAS.estudio;
      gl.uniform1f(u.giro,rad(giro)); gl.uniform1f(u.inclinacion,rad(inclinacion)); gl.uniform1f(u.alza,alza);
      gl.uniform1i(u.ilustracion,l.acabado==='2d');
      gl.uniform1f(u.alto,l.prof/100); gl.uniform1f(u.luz,rad(l.luz));
      for(const k of ['potencia','borde','suavidad']) gl.uniform1f(u[k],l[k]/100);
      gl.uniform3fv(u.clave,clave); gl.uniform3fv(u.perfil,perfil);
      gl.bindTexture(gl.TEXTURE_2D,texturas[estado]);
      gl.viewport(0,0,c.width,c.height); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,(n-1)**2*6,gl.UNSIGNED_INT,0);
    }};
}
