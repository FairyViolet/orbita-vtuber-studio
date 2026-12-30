// Convierte las capas de Órbita en el personaje animable que entiende el motor de estudio/vivo/.
const limpio=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const entre=(v,a,b)=>Math.min(b,Math.max(a,v));
// La función de cada capa sale de su grupo, su plano, su estado y su nombre. No hay nada escrito a la medida de un personaje.
const NOMBRES={
  Ojos:[[/escler|blanco/,'eye_sclera'],[/pupila/,'eye_pupil'],[/iris/,'eye_iris'],[/brillo|reflejo/,'eye_highlight_main'],[/pestan/,'eye_lashes_upper'],[/parpado|cerrad/,'eye_closed']],
  Boca:[[/interior|cavidad/,'mouth_cavity'],[/lengua/,'mouth_tongue'],[/diente/,'mouth_teeth']],
};
const CUERPO=[[/^brazo/,'arm_limb'],[/^pierna|^zapato/,'lower_body'],[/^falda/,'cloth_sway'],[/^lazo/,'ribbon']];
const MALLA={face_base:[20,20],hair_bangs:[14,12],hair_side:[10,14],back_hair_warp:[16,14],body_inner:[16,36],eye_lashes_upper:[24,10],eye_iris:[6,6],eye_pupil:[4,4],mouth_cavity:[12,8],mouth_closed:[12,6]};
const IDS={eye_sclera:'sclera',eye_pupil:'pupil',eye_iris:'iris',eye_highlight_main:'highlight_main',eye_lashes_upper:'lashes_upper',eye_closed:'closed',eye_generic:'extra'};
export const media=lista=>[0,1].map(i=>lista.reduce((s,p)=>s+[p.x,p.y][i],0)/lista.length);

export function faltaPara(v){
  if(v?.modelo) return []; // un personaje 3D se mueve entero (modelo3d.mjs); lo que le falte lo explica modelo-datos.mjs
  const p=v?.piezas ?? [], hay=(grupo,...estados)=>p.some(x=>x.grupo===grupo && (!estados.length || estados.includes(x.estado)));
  const faltan=[[hay('Rostro'),'la cara'],[hay('Ojos','abiertos'),'los ojos abiertos'],[hay('Ojos','cerrados','parpadeo','ambos'),'los ojos cerrados'],[hay('Boca','silencio','reposo'),'la boca cerrada'],[hay('Boca','hablando','habla'),'la boca abierta']].filter(x=>!x[0]).map(x=>x[1]);
  return faltan;
}
function funcionDe(p,ref){
  const n=limpio(p.id+' '+p.nombre), por=NOMBRES[p.grupo]?.find(([r])=>r.test(n))?.[1];
  if(por) return por;
  if(p.grupo==='Ojos') return ['cerrados','parpadeo','ambos'].includes(p.estado)?'eye_closed':'eye_generic';
  if(p.grupo==='Boca') return ['silencio','reposo'].includes(p.estado)?'mouth_closed':['hablando','habla'].includes(p.estado)?'mouth_cavity':'mouth_generic';
  if(p.grupo==='Cejas') return 'brow';
  // Partes de los personajes de cuerpo entero.
  if(['Cuerpo','Ropa'].includes(p.grupo)) for(const [r,rol] of CUERPO) if(r.test(n)) return rol;
  if(p.grupo==='Rostro') return p===ref.cara?'face_base':/nariz/.test(n)?'nose':'face_extra';
  if(p.grupo==='Maquillaje') return 'face_extra';
  if(p.grupo==='Cabello') return p.plano==='fondo'?'back_hair_warp':Math.abs(p.x-ref.ojos[0])>ref.d*.7?'hair_side':'hair_bangs';
  if(p.grupo==='Cuerpo') return /cuello/.test(n)?'body_inner':'body_generic';
  if(p.grupo==='Ropa') return 'body_generic';
  return p.plano!=='fondo' && p.y<ref.cuello[1] ? 'prop_head':'body_generic';
}
// medidas: Map(id → alto en el lienzo). Devuelve el personaje animable y la lista de capas en el mismo orden que el compositor.
export function armar(v,medidas,W=1254,H=1254,zonas={detras:['detras'],medio:['torso','cuello'],frente:['cara','cabeza']}){
  const ojosAbiertos=v.piezas.filter(p=>p.grupo==='Ojos' && p.estado==='abiertos'), bocas=v.piezas.filter(p=>p.grupo==='Boca');
  const medio=media(ojosAbiertos)[0], lado=p=>p.x>medio?'L':'R';
  const centroOjo=l=>{const s=ojosAbiertos.filter(p=>lado(p)===l), i=s.filter(p=>/iris/.test(limpio(p.id+' '+p.nombre)) && !/pestan|escler/.test(limpio(p.id+' '+p.nombre)));return media(i.length?i.slice(0,1):s.length?s:ojosAbiertos)};
  const L=centroOjo('L'), R=centroOjo('R'), ojos=[(L[0]+R[0])/2,(L[1]+R[1])/2], boca=media(bocas), d=Math.max(40,boca[1]-ojos[1]);
  const ref={ojos,d,cuello:[boca[0],boca[1]+.75*d],cara:v.piezas.filter(p=>p.grupo==='Rostro').sort((a,b)=>b.ancho*medidas.get(b.id)-a.ancho*medidas.get(a.id))[0]};
  const cabeza=[boca[0],boca[1]+.33*d], giros={hair:[ojos[0],ojos[1]-1.25*d],body:[ojos[0],boca[1]+2.15*d]};
  const orden=[];
  const plano=n=>v.piezas.filter(p=>p.plano===n).forEach(p=>orden.push({p,rol:funcionDe(p,ref)}));
  const vestir=lista=>{for(const z of lista) for(const id of v.puesto ?? []){const p=v.prendas?.[id];if(p?.zona===z && medidas.has('prenda:'+id)) orden.push({p:{...p,id:'prenda:'+id,estado:'siempre',visible:true},rol:zonas.frente.includes(z)?'prop_head':'body_generic'})}};
  plano('fondo');vestir(zonas.detras);plano('cuerpo');vestir(zonas.medio);plano('rostro');vestir(zonas.frente);plano('frente');
  const usados=new Set(), capas=[];
  const parts=orden.map(({p,rol},z)=>{
    const ojo=rol.startsWith('eye_'), par=ojo || ['brow','hair_side','arm_limb'].includes(rol), s=par?lado(p):undefined;
    const base=ojo?`eye_${s}_${IDS[rol]}`:rol==='back_hair_warp'?'back_hair':rol==='arm_limb'?`arm_${s}`:rol==='brow'||rol==='hair_side'?`${rol}_${s}`:['prop_head','body_generic','face_extra','mouth_generic','lower_body','cloth_sway','ribbon'].includes(rol)?rol+'_x'+z:rol;
    let id=base, n=2; while(usados.has(id)) id=base+'_'+n++;
    usados.add(id);
    const alto=medidas.get(p.id), ancho=medidas.get(p.id+':ancho') ?? p.ancho;
    const grupo=rol.includes('hair')?'hair':/^(eye|mouth|nose|brow|face_extra)/.test(rol)?'face':rol==='face_base'?'head':/^(body|arm|lower|cloth|ribbon)/.test(rol)?'body':'accessory';
    const pivot=ojo?(s==='L'?L:R):rol.startsWith('mouth')?boca:rol==='hair_side'?[ojos[0]+(s==='L'?1:-1)*1.28*d,ojos[1]-.78*d]:grupo==='hair'?giros.hair:rol==='arm_limb'?[p.x-(s==='L'?1:-1)*ancho*.3,p.y-alto*.46]:grupo==='body'?giros.body:grupo==='face'?[p.x,p.y]:cabeza;
    const m=MALLA[rol] ?? [ancho,alto].map(q=>entre(Math.round(q/45),2,16));
    const deAjuste=['eye_iris','eye_pupil','eye_highlight_main'].includes(rol)?`eye_${s}_sclera`:['mouth_tongue','mouth_teeth'].includes(rol)?'mouth_cavity':null;
    capas.push({id,pieza:p,propio:ojo&&rol!=='eye_generic' || /^mouth_(closed|cavity|teeth|tongue)$/.test(rol)});
    return {id,name:p.nombre ?? id,role:rol,...(s&&{side:s}),group:grupo,zIndex:z,pivot,meshCols:m[0],meshRows:m[1],src:p.id,recorte:deAjuste,
      bounds:{x:Math.round(p.x-ancho/2),y:Math.round(p.y-alto/2),w:Math.max(1,Math.round(ancho)),h:Math.max(1,Math.round(alto))},visible:p.visible,opacity:p.opacidad ?? 1};
  });
  for(const p of parts){if(p.recorte && usados.has(p.recorte)) p.clipBy=p.recorte;delete p.recorte}
  return {capas,rig:{schema:2,modelName:'orbita',version:'1',canvasWidth:W,canvasHeight:H,headPivot:cabeza,neckPivot:ref.cuello,eyeLCenter:L,eyeRCenter:R,mouthCenter:boca,bust:false,armSwing:{in:.22,out:.8},parts}};
}
