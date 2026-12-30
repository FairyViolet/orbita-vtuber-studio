// Cuerpo 3D del modo Vivo. Ofrece lo mismo que el cuerpo por capas (vivo-cuerpo.mjs): recibe los mismos valores de voz, cámara, iPhone y gestos.
// Usa compositor.js (filtro, lienzo, cargarImagen), que debe cargarse antes.
import * as T from './modelo3d/three-vrm.mjs';
import {leerGlb, piezasDe, esqueletoDe, canalDe, PAREJAS, hayPareja} from './modelo-datos.mjs';
const G=Math.PI/180, entre=(v,a,b)=>Math.min(b,Math.max(a,v)), num=(v,n)=>Number.isFinite(v)?v:n;
const X=new T.Vector3(1,0,0), Y=new T.Vector3(0,1,0), Z=new T.Vector3(0,0,1);
export const LUCES={estudio:['#ffffff','#b9a7d6',1.05,'#fff4ea',1.55,[-1.2,1.6,2.4]],luna:['#a9b8ff','#2b1740',.95,'#c9d6ff',1.9,[1.8,2,1.4]],atardecer:['#ffd9c2','#5a2348',.95,'#ffb27d',1.9,[-2,.9,1.6]]};

async function abrir(ruta){
  const r=await fetch(ruta); if(!r.ok) throw new Error('No encuentro el modelo 3D '+ruta.split('/').pop());
  const datos=await r.arrayBuffer(), json=leerGlb(new Uint8Array(datos)), lector=new T.GLTFLoader();
  lector.register(p=>new T.VRMLoaderPlugin(p));
  const gltf=await lector.parseAsync(datos,'');
  return {json,gltf,nodo:i=>gltf.parser.getDependency('node',i)};
}
function liberar(raiz){
  raiz.traverse(o=>{
    o.geometry?.dispose();o.skeleton?.dispose();
    for(const m of [o.material].flat()) if(m){for(const k in m) if(m[k]?.isTexture) m[k].dispose();m.dispose()}
  });
}
// Color: gira el tono de la textura y del color base con el mismo filtro que las capas 2D. «color» los tiñe.
const lienzoColor=lienzo(1,1).getContext('2d',{willReadFrequently:true});
function tenir(material,a){
  const o=material.userData.original??={color:material.color?.clone(),sombra:material.shadeColorFactor?.clone(),map:material.map,sombraMapa:material.shadeMultiplyTexture};
  const f=filtro(a), llave=f+(a.color ?? '');
  if(material.userData.llave===llave) return;
  material.userData.llave=llave;
  const girar=c=>{
    if(f==='none') return c.clone();
    lienzoColor.filter='none';lienzoColor.fillStyle='#'+c.getHexString();lienzoColor.fillRect(0,0,1,1);
    const p=lienzo(1,1);p.getContext('2d').drawImage(lienzoColor.canvas,0,0);
    lienzoColor.clearRect(0,0,1,1);pintarTenido(lienzoColor,a,p,0,0,1,1);
    const [r,g,b]=lienzoColor.getImageData(0,0,1,1).data;return new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace);
  };
  const mapa=t=>{
    if(!t?.image || f==='none') return t;
    const w=t.image.width, h=t.image.height, c=lienzo(w,h);pintarTenido(c.getContext('2d'),a,t.image,0,0,w,h);
    const n=new T.CanvasTexture(c);
    for(const k of ['wrapS','wrapT','flipY','colorSpace','channel','magFilter','minFilter','anisotropy','rotation']) n[k]=t[k];
    n.offset.copy(t.offset);n.repeat.copy(t.repeat);n.center.copy(t.center);return n;
  };
  for(const [k,origen] of [['map',o.map],['shadeMultiplyTexture',o.sombraMapa]]) if(origen){
    if(material[k]!==origen) material[k].dispose();
    material[k]=mapa(origen);
  }
  const mezclar=c=>{const n=o.map?girar(new T.Color(1,1,1)).multiply(c):girar(c);return a.color?(o.map?n.multiply(new T.Color(a.color)):new T.Color(a.color)):n};
  if(o.color) material.color.copy(mezclar(o.color));
  if(o.sombra) material.shadeColorFactor.copy(a.color && !o.map?new T.Color(a.color).multiplyScalar(.7):mezclar(o.sombra));
  material.needsUpdate=true;
}
const rampa=()=>{const t=new T.DataTexture(new Uint8Array([120,120,205,255]),4,1,T.RedFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t};
// Acabado «dibujo»: sombra dura en vez de degradado. Los VRM ya suelen traerlo y no se tocan.
function aDibujo(m){
  if(!m.isMeshStandardMaterial) return m;
  const n=new T.MeshToonMaterial({color:m.color,map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity,side:m.side,vertexColors:m.vertexColors,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,gradientMap:rampa()});
  n.name=m.name;return n;
}
function contorno(malla,grosor){
  const m=new T.MeshBasicMaterial({color:'#150a1c',side:T.BackSide});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed+=normalize(normal)*${grosor.toFixed(6)};`)};
  m.customProgramCacheKey=()=>'contorno'+grosor.toFixed(6);
  const c=malla.isSkinnedMesh?new T.SkinnedMesh(malla.geometry,m):new T.Mesh(malla.geometry,m);
  if(malla.isSkinnedMesh) c.bind(malla.skeleton,malla.bindMatrix);
  c.morphTargetInfluences=malla.morphTargetInfluences;c.morphTargetDictionary=malla.morphTargetDictionary;
  c.frustumCulled=false;c.raycast=()=>{};return c;
}

export async function montarModelo(id,v,w,h){
  const raiz='../personajes/'+id+'/', {json,gltf,nodo}=await abrir(raiz+v.modelo.archivo), vrm=gltf.userData.vrm ?? null, figura=vrm?.scene ?? gltf.scene;
  if(vrm){vrm.humanoid.autoUpdateHumanBones=false;T.VRMUtils.rotateVRM0(vrm);if(vrm.lookAt) vrm.lookAt.autoUpdate=false}
  const escena=new T.Scene(), giro=new T.Group();giro.add(figura);escena.add(giro);escena.updateMatrixWorld(true);
  // Piezas: mismo reparto que en la revisión, con material propio para poder cambiar una sin tocar otra.
  const piezas=new Map(), mallas=[], dibujo=v.modelo.acabado==='dibujo';
  for(const p of piezasDe(json)){
    const n=await nodo(p.nodo); let malla=null;
    n.traverse(o=>{if(!malla && o.isMesh && (o===n || o.parent===n) && (gltf.parser.associations.get(o)?.primitives ?? 0)===p.parte) malla=o});
    if(!malla) continue;
    malla.material=Array.isArray(malla.material)?malla.material.map(m=>m.clone()):malla.material.clone();
    if(dibujo && !Array.isArray(malla.material)) malla.material=aDibujo(malla.material);
    malla.frustumCulled=false;mallas.push(malla);piezas.set(p.id,{malla});
  }
  const canales={};
  figura.traverse(o=>{if(o.morphTargetDictionary) for(const [n,i] of Object.entries(o.morphTargetDictionary)){const c=canalDe(n);if(c) (canales[c]??=[]).push([o,i])}});
  const {huesos,sueltos}=esqueletoDe(json), h3={};
  const guardar=async i=>{const b=await nodo(i), P=new T.Quaternion();b.parent.getWorldQuaternion(P);return {b,P,Pi:P.clone().invert(),L:b.quaternion.clone(),pos:b.position.clone(),lag:new T.Vector3(),vel:new T.Vector3()}};
  for(const [k,i] of Object.entries(huesos)) h3[k]=await guardar(i);
  const blandos=vrm?.springBoneManager?.joints?.size?[]:await Promise.all(sueltos.map(guardar));
  const c=new Cuerpo3D({escena,giro,figura,vrm,piezas,mallas,canales,huesos:h3,blandos,vest:v,raiz});
  c.posar({},0,0);escena.updateMatrixWorld(true);
  for(const m of mallas) if(m.boundingBox!==undefined) m.boundingBox=null;
  c.caja=new T.Box3();for(const m of mallas) if(c.verPieza(m)) c.caja.expandByObject(m,true);
  if(c.caja.isEmpty()) c.caja.setFromObject(figura,true);
  const t=c.caja.getSize(new T.Vector3());
  if(!w || !h) [w,h]=t.y/Math.max(t.x,.001)>1.55?[1254,2200]:[1254,1254];
  if(dibujo) for(const m of [...mallas]) if(!m.material.isMToonMaterial && !m.material.transparent){const s=m.getWorldScale(new T.Vector3()).x || 1, o=contorno(m,t.y*.0016/s);m.add(o);o.matrixAutoUpdate=false}
  // La tela trabaja fuera de la vista, como la del modo Vivo por capas.
  const tela=lienzo(w,h);tela.className='tela-viva';
  try{c.motor=new T.WebGLRenderer({canvas:tela,alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'})}
  catch{liberar(escena);throw new Error('este navegador no puede usar la gráfica para mostrar 3D.')}
  document.body.append(tela);
  Object.assign(c,{tela,w,h});c.motor.outputColorSpace=T.SRGBColorSpace;c.motor.toneMapping=T.NoToneMapping;c.motor.setClearColor(0,0);
  const pm=new T.PMREMGenerator(c.motor), sala=new T.RoomEnvironment();c.entorno=pm.fromScene(sala,.04);escena.environment=c.entorno.texture;escena.environmentIntensity=.22;pm.dispose();
  c.encuadrar();
  await c.ponerAccesorios(v.modelo.accesorios ?? []);
  c.sincronizar(v,0);return c;
}

export class Cuerpo3D{
  finura=1;t3=0;estadoCara=0;suave=new T.Vector3();luzPuesta='';pieza0='';
  constructor(x){Object.assign(this,x);this.hemi=new T.HemisphereLight();this.foco=new T.DirectionalLight();this.contra=new T.DirectionalLight('#d9c2ff',.9);this.contra.position.set(1.5,1.6,-2.5);this.escena.add(this.hemi,this.foco,this.contra);this.accesorios=new Map()}
  verPieza(m){for(const [id,p] of this.piezas) if(p.malla===m) return this.vest.modelo.piezas?.[id]?.visible!==false;return true}
  // Lente larga y quieta: como un retrato, sin deformar la cara.
  encuadrar(){
    const s=this.caja.getSize(new T.Vector3()), c=this.caja.getCenter(new T.Vector3()), campo=16, a=this.w/this.h, alto=Math.max(s.y*1.07,s.x*1.08/a), lejos=alto/2/Math.tan(campo/2*G)+s.z/2;
    this.camara=new T.PerspectiveCamera(campo,a,lejos*.02,lejos*6);
    this.mira=new T.Vector3(c.x,this.caja.min.y-s.y*.012+alto/2,c.z);this.lejos=lejos;this.alto=s.y;
    this.escena.remove(this.giro);const eje=this.eje=new T.Group();eje.position.set(c.x,0,c.z);this.giro.position.set(-c.x,0,-c.z);eje.add(this.giro);this.escena.add(eje);
    this.camara.position.set(c.x,this.mira.y,c.z+lejos);this.camara.lookAt(this.mira);this.escena.updateMatrixWorld(true);this.camara.updateMatrixWorld(true);
  }
  // Dónde quedan ojos y boca en el lienzo, para los encuadres Medio y Busto.
  marcas(){
    this.camara.position.set(this.mira.x,this.mira.y,this.mira.z+this.lejos);this.camara.lookAt(this.mira);this.camara.updateMatrixWorld(true);
    const q=new T.Vector3(), punto=(x,y,z)=>{q.set(x,y,z).project(this.camara);return [Math.round((q.x+1)/2*this.w),Math.round((1-q.y)/2*this.h)]};
    const {cabeza:k,ojoI,ojoD}=this.huesos, top=this.caja.max.y, p=k?k.b.getWorldPosition(new T.Vector3()):new T.Vector3(this.mira.x,top-this.alto*.15,this.mira.z), H=Math.max(this.alto*.03,top-p.y);
    const oy=ojoI && ojoD?ojoI.b.getWorldPosition(new T.Vector3()).y:p.y+H*.42;
    return {ojos:punto(p.x,oy,p.z),boca:punto(p.x,oy-Math.min(H*.3,this.alto*.05),p.z)};
  }
  async ponerAccesorios(lista){
    const lugar={cuerpo:this.figura,...Object.fromEntries(Object.entries(this.huesos).map(([k,x])=>[k,x.b]))};
    for(const a of lista) try{
      const cosa=new T.Group();
      if(/\.png$/i.test(a.archivo)){
        const img=await cargarImagen(this.raiz+a.archivo); if(!img) throw new Error('falta '+a.archivo);
        const t=new T.CanvasTexture(img);t.colorSpace=T.SRGBColorSpace;const W=img.naturalWidth,H=img.naturalHeight,m=Math.max(W,H);
        cosa.add(new T.Mesh(new T.PlaneGeometry(W/m,H/m),new T.MeshStandardMaterial({map:t,side:T.DoubleSide,alphaTest:.35,roughness:.8})));
      }else{
        const {gltf}=await abrir(this.raiz+a.archivo), o=gltf.scene, b=new T.Box3().setFromObject(o,true), s=b.getSize(new T.Vector3()), c=b.getCenter(new T.Vector3()), k=1/Math.max(s.x,s.y,s.z,1e-6);
        const dentro=new T.Group();dentro.add(o);o.position.sub(c);dentro.scale.setScalar(k);cosa.add(dentro);
      }
      cosa.traverse(o=>{if(o.isMesh) o.frustumCulled=false});
      const padre=lugar[a.hueso] ?? this.huesos.cabeza?.b ?? this.figura, P=new T.Quaternion(), S=new T.Vector3();
      // Los ejes del accesorio son los del personaje visto de frente, no los del hueso.
      padre.getWorldQuaternion(P);padre.getWorldScale(S);
      const soporte=new T.Group();soporte.quaternion.copy(P.invert());soporte.scale.setScalar(this.alto/100/(Math.abs(S.x) || 1));soporte.add(cosa);padre.add(soporte);
      this.accesorios.set(a.id,cosa);
    }catch(e){console.error('Accesorio',a.nombre,e)}
  }
  // Colores, visibilidad y sitio de accesorios se cambian al vuelo, sin volver a cargar el modelo.
  sincronizar(v,n){
    if(!v?.modelo) return; // Al cambiar de personaje, durante un instante llega el vestuario del siguiente.
    this.vest=v;this.cuadro=n;
    const m=v.modelo, k=JSON.stringify([m.piezas,m.accesorios,m.luz]);
    if(k===this.pieza0) return;
    this.pieza0=k;
    for(const [id,p] of this.piezas) for(const mat of [p.malla.material].flat()) tenir(mat,m.piezas?.[id] ?? {});
    for(const a of m.accesorios ?? []){
      const o=this.accesorios.get(a.id); if(!o) continue;
      o.visible=a.visible!==false;o.position.set(num(a.x,0),num(a.y,0),num(a.z,0));o.rotation.set(num(a.giroX,0)*G,num(a.giroY,0)*G,num(a.giroZ,0)*G);o.scale.setScalar(num(a.tamano,12));
      o.traverse(x=>{if(x.material) tenir(x.material,a)});
    }
    const [cielo,suelo,f,color,fuerza,pos]=LUCES[m.luz] ?? LUCES.estudio;
    this.hemi.color.set(cielo);this.hemi.groundColor.set(suelo);this.hemi.intensity=f;this.foco.color.set(color);this.foco.intensity=fuerza;this.foco.position.set(...pos);
  }
  // Gira un hueso con los ejes del personaje en reposo, venga como venga orientado en su programa de origen.
  girar(k,x=0,y=0,z=0){
    const h=typeof k==='string'?this.huesos[k]:k; if(!h) return;
    const R=new T.Quaternion().setFromEuler(new T.Euler(x*G,y*G,z*G,'YXZ'));
    h.b.quaternion.copy(h.Pi).multiply(R).multiply(h.P).multiply(h.L);
  }
  brazo(lado,subir){
    const a=this.huesos['brazo'+lado], b=this.huesos['antebrazo'+lado] ?? this.huesos['mano'+lado], s=lado==='I'?1:-1; if(!a) return;
    if(a.angulo===undefined){
      a.angulo=0;
      if(b){const d=b.b.getWorldPosition(new T.Vector3()).sub(a.b.getWorldPosition(new T.Vector3()));a.angulo=Math.atan2(d.y,d.x*s)/G}
    }
    const meta=Math.min(a.angulo,-70)+subir*118;
    this.girar(a,0,0,s*(meta-a.angulo));this.girar('antebrazo'+lado,subir*-12,0,s*(6+subir*38));
  }
  posar(q,dt,t){
    const v=k=>num(q[k],0), cab=this.huesos.cabeza, cx=v('ParamAngleX'), cy=v('ParamAngleY'), cz=v('ParamAngleZ'), bx=v('ParamBodyAngleX'), by=v('ParamBodyAngleY'), bz=v('ParamBodyAngleZ'), cuello=this.huesos.cuello?.35:0;
    this.brazo('I',v('ParamArmL'));this.brazo('D',v('ParamArmR'));
    const respira=Math.sin(t*1.7)*.7;
    this.girar('columna',-by*.4,bx*.5,-bz*.5);this.girar('pecho',-by*.4-respira,bx*.5,-bz*.5);
    if(cab){this.girar('cuello',-cy*cuello,cx*cuello,-cz*cuello);this.girar('cabeza',-cy*(1-cuello),cx*(1-cuello),-cz*(1-cuello))}
    else this.giro.rotation.set(-cy*.3*G,cx*.5*G,-cz*.3*G,'YXZ');
    for(const l of ['I','D']) this.girar('ojo'+l,-v('ParamEyeBallY')*9,v('ParamEyeBallX')*13,0);
    const c=this.huesos.cadera; if(c && this.alto){const s=this.figura.getWorldScale(new T.Vector3()).x || 1, m=new T.Vector3(v('ParamBodyPosX'),v('ParamBodyPosY'),0).multiplyScalar(this.alto*.03/s).applyQuaternion(c.Pi);c.b.position.copy(c.pos).add(m)}
    // Pelo, falda y abrigo llegan tarde: siguen a la cabeza y al cuerpo con un muelle.
    if(this.blandos.length){
      const meta=new T.Vector3(cx+bx*2,cy+by*2,cz+bz*2+v('ParamBodyPosX')*14), d=Math.min(dt,.05);
      this.suave.lerp(meta,1-Math.exp(-5*d));const dif=meta.sub(this.suave);
      this.blandos.forEach((b,i)=>{
        const o=new T.Vector3(entre(dif.y*.5,-14,14)+Math.sin(t*1.1+i*.7)*.6,0,entre((dif.x+dif.z)*.5,-16,16)+Math.sin(t*.9+i*.5)*.8);
        b.vel.addScaledVector(o.sub(b.lag),70*d).multiplyScalar(Math.exp(-7*d));b.lag.addScaledVector(b.vel,d);
        this.girar(b,b.lag.x,0,b.lag.z);
      });
    }
  }
  cara(q){
    const v=(k,n=0)=>num(q[k],n), boca=entre(v('ParamMouthOpenY'),0,1), ci=1-entre(v('ParamEyeLOpen',1),0,1), cd=1-entre(v('ParamEyeROpen',1),0,1);
    const sonrisa=entre((v('ParamMouthForm',.25)-.25)/.75,0,1), cejas=entre(Math.max(v('ParamBrowLY'),v('ParamBrowRY')),0,1), redonda=entre(Math.max(v('ParamMouthFunnel'),v('ParamMouthPucker')),0,1), triste=entre(-v('ParamMouthForm',.25),0,1);
    const lados=!!(this.canales.parpadeoI && this.canales.parpadeoD), valores={parpadeo:lados?0:Math.min(ci,cd),parpadeoI:lados?ci:0,parpadeoD:lados?cd:0,boca:boca*(1-redonda*.5),redonda:redonda*.7,sonrisa:sonrisa*(1-boca*.4),cejas,sorpresa:entre(v('ParamEyeLOpen',1)-1,0,.2)*3,triste:triste*.7,rubor:entre((v('ParamCheek',.22)-.3)/.6,0,1)};
    const e=this.vrm?.expressionManager;
    if(e){
      const hay=n=>!!e.getExpression(n), dos=hay('blinkLeft') && hay('blinkRight');
      for(const [n,x] of Object.entries({blink:dos?0:valores.parpadeo || Math.min(ci,cd),blinkLeft:dos?ci:0,blinkRight:dos?cd:0,aa:valores.boca,ou:valores.redonda,happy:sonrisa*.6*(1-Math.max(ci,cd)),surprised:cejas*.5,sad:valores.triste})) if(hay(n)) e.setValue(n,entre(x,0,1));
    }else{
      const suma=new Map();
      for(const [c,lista] of Object.entries(this.canales)) for(const [o,i] of lista){const m=suma.get(o) ?? suma.set(o,new Map()).get(o);m.set(i,Math.max(m.get(i) ?? 0,valores[c] ?? 0))}
      for(const [o,m] of suma) for(const [i,x] of m) o.morphTargetInfluences[i]=x;
    }
    // Sin formas de cara se alternan dos piezas, igual que en los PNG.
    const ids=[...this.piezas.keys()].map(id=>({id})), alterna={ojos:hayPareja(ids,'ojos') && ci+cd>1,boca:hayPareja(ids,'boca') && boca>.15};
    for(const [id,p] of this.piezas){
      let ver=this.vest.modelo.piezas?.[id]?.visible!==false;
      for(const k of ['ojos','boca']) if(hayPareja(ids,k)) PAREJAS[k].forEach((r,i)=>{if(r.test(id) && !!i!==alterna[k]) ver=false});
      p.malla.visible=ver;
    }
  }
  medir(){const d=Math.min(2,devicePixelRatio||1);this.tela.style.width=this.w*this.finura/d+'px';this.tela.style.height=this.h*this.finura/d+'px'}
  pintar(q,dt=0,t=0){
    this.medir();
    const d=Math.min(2,devicePixelRatio||1), W=Math.round((this.tela.clientWidth || this.w/d)*d), H=Math.round((this.tela.clientHeight || this.h/d)*d);
    if(this.W!==W || this.H!==H){this.W=W;this.H=H;this.motor.setSize(W,H,false)}
    this.posar(q,dt,t);this.cara(q);
    this.eje.rotation.y=num(q.ParamGiroModelo,0)*G;
    const i=num(q.ParamInclinaModelo,0)*G;
    this.camara.position.set(this.mira.x,this.mira.y+Math.sin(i)*this.lejos,this.mira.z+Math.cos(i)*this.lejos);this.camara.lookAt(this.mira);
    this.vrm?.update(Math.min(dt,.05));
    this.motor.render(this.escena,this.camara);
  }
  soltar(){liberar(this.escena);this.entorno?.dispose();this.motor.dispose();this.motor.forceContextLoss();this.tela.remove()}
}

// Los cuatro dibujos del personaje, o vistas alrededor. Lo usa la captura.
const QUIETO={ParamEyeLOpen:1,ParamEyeROpen:1,ParamMouthForm:.3,ParamCheek:.2};
export async function fotografiar(id,v,vistas=null){
  const c=await montarModelo(id,v), copiar=q=>{c.pintar({...QUIETO,...q});const l=lienzo(c.w,c.h);l.getContext('2d').drawImage(c.tela,0,0,c.w,c.h);return l};
  try{
    c.sincronizar(v,0);
    const cuadros=(vistas ?? [0,1,2,3]).map(n=>vistas?copiar({ParamGiroModelo:n}):copiar({ParamMouthOpenY:n&1?.8:0,...(n&2 && {ParamEyeLOpen:0,ParamEyeROpen:0})}));
    return {cuadros,encuadre:c.marcas()};
  }finally{c.soltar()}
}
