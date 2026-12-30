// Adaptación local de un vestuario al formato 2 de banana-live2d-player.
// Las transformaciones y tintes se aplican a copias de las texturas en memoria.
const opciones=new URLSearchParams(location.search);
const id=Object.hasOwn(personajes,opciones.get('char'))?opciones.get('char'):Object.keys(personajes)[0];
const nombre=personajes[id], raiz='../personajes/'+id+'/';
const url=archivo=>new URL(raiz+archivo,location.href).href;
const blob=datos=>URL.createObjectURL(new Blob([JSON.stringify(datos)],{type:'application/json'}));
const textura=c=>new Promise((ok,mal)=>c.toBlob(b=>b?ok(URL.createObjectURL(b)):mal(Error('Textura vacía'))));
const grupos={Cabello:'hair',Cuerpo:'body',Ropa:'body',Rostro:'face',Ojos:'face',Cejas:'face',Boca:'face'};
const local=(id,n)=>Object.hasOwn(id,n)?id[n]:undefined;

async function convertir(v){
 const partes=[], cambios=new Map(), muestras=await componer(id,v);
 if(muestras.fallos.length)throw Error('Faltan dibujos de '+nombre);
 const {width:w,height:h}=muestras.cuadros[0];
 const ficha=local(globalThis.anclasOrbita??{},id)??{};
 const rig={schema:2,modelName:nombre,canvasWidth:w,canvasHeight:h,
   headPivot:ficha.cabeza??[w*.5,h*.56],neckPivot:ficha.cuello??[w*.5,h*.65],
   eyeLCenter:ficha.ojoL??[w*.56,h*.36],eyeRCenter:ficha.ojoR??[w*.42,h*.36],
   mouthCenter:ficha.boca??[w*.5,h*.5],parts:partes,blends:[]};
 function alternar(p,param,activo){
   // El primer valor de cada curva representa la pose base del parámetro.
   const voz=param==='ParamMouthOpenY';
   if(!cambios.has(param))cambios.set(param,{id:'orbita_'+param,param,keys:voz?[0,.075,.25]:[0,.32,.61],parts:{}});
   cambios.get(param).parts[p.id]={2:{opacity:activo?1:-1}};
   p.opacity=activo?0:1;
 }
 function declarar(p,src,bounds,lado){
   const group=grupos[p.grupo]??'accessory',role=local(ficha.roles??{},p.id)??(group==='body'?'fallback_body':'fallback_head');
   const parte={id:p.id,name:p.nombre,src,bounds,role,group,side:lado,zIndex:partes.length,
    pivot:[bounds.x+bounds.w/2,bounds.y+bounds.h*.18],meshCols:Math.max(3,Math.ceil(bounds.w/56)),meshRows:Math.max(3,Math.ceil(bounds.h/56)),visible:true,opacity:1};
   partes.push(parte);
   if(p.estado==='abiertos'||p.estado==='cerrados')alternar(parte,'ParamEye'+lado+'Open',p.estado==='abiertos');
   if(p.estado==='hablando'||p.estado==='silencio')alternar(parte,'ParamMouthOpenY',p.estado==='hablando');
 }
 async function agregar(p){
   const img=await cargarImagen(url(p.archivo));
   if(!img)throw Error('No se pudo abrir '+p.nombre);
   const alto=p.ancho*img.naturalHeight/img.naturalWidth;
   const lado=p.x<w/2?'R':'L';
   const doble=['abiertos','cerrados'].includes(p.estado)&&p.ancho>w*.55;
   if(!doble && !p.giro && filtro(p)==='none' && (p.opacidad??1)===1){
     declarar(p,img.src,{x:p.x-p.ancho/2,y:p.y-alto/2,w:p.ancho,h:alto},lado);
     return;
   }
   const c=lienzo(w,h);dibujarPieza(c.getContext('2d'),p,img);
   if(!doble)return declarar(p,await textura(c),{x:0,y:0,w,h},lado);
   const centro=Math.round((rig.eyeLCenter[0]+rig.eyeRCenter[0])/2);
   for(const [s,x,ancho] of [['R',0,centro],['L',centro,w-centro]]){
     const mitad=lienzo(ancho,h);mitad.getContext('2d').drawImage(c,-x,0);
     declarar({...p,id:p.id+'_'+s,nombre:p.nombre+' '+s},await textura(mitad),{x,y:0,w:ancho,h},s);
   }
 }
 const visibles=(v?.piezas??[]).filter(p=>p.visible);
 if(v?.ocultarBase && visibles.length && !visibles.some(p=>posesCapa[p.estado]?.length===1)){
   for(const [plano,zonas] of [['fondo',zonasDetras],['cuerpo',zonasMedio],['rostro',zonasFrente],['frente',[]]]){
     for(const pieza of visibles.filter(p=>p.plano===plano))await agregar(pieza);
     for(const zona of zonas)for(const clave of v.puesto){
       const p=v.prendas[clave];
       if(p.zona===zona)await agregar({...p,id:'ropa-'+clave,grupo:'Accesorios',estado:'siempre'});
     }
   }
 }else{
   // Para personajes clásicos conservar la composición de ropa y las dos zonas de expresión.
   const limite=ficha.corte??Math.round(h*.44);
   for(const [n,estado] of ['siempre','hablando','cerrados'].entries()){
     const y=n===1?limite:0,alto=n===2?limite:h-y,c=lienzo(w,alto);
     c.getContext('2d').drawImage(muestras.cuadros[n],0,-y);
     declarar({id:estado,nombre:estado,grupo:'Rostro',estado},await textura(c),{x:0,y,w,h:alto},'L');
   }
 }
 rig.blends=[...cambios.values()];
 return rig;
}
try{
 const v=await leerVestuario(id), rig=await convertir(v);
 const copy={name:nombre,studioTitle:'Órbita · '+nombre,tagline:'Mi Mundo Nix',featureHint:'Órbita · '+rig.parts.length+' piezas',keywords:'orbita '+id};
 window.paquetesOrbita={local:{schema:1,id,order:0,accent:'#b83e80',assetBase:url('png'),avatar:{candidates:['reposo.png']},license:'Uso local · Órbita',
   i18n:{en:copy,'zh-CN':copy},extraOutfitAccessoryIds:rig.parts.filter(p=>p.group==='accessory').map(p=>p.id)}};
 window.modeloOrbita=blob(rig);
 await import('./langcore-app/studio.js');
}catch(e){
 console.error(e);
 document.querySelector('#inicio span').textContent='No se pudo abrir LangCore. '+e.message;
}
