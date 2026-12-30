// Lee un modelo 3D (.glb o .vrm) y explica qué trae. Lo usan la revisión al subirlo (Node) y el visor (navegador): los dos ven las mismas piezas.
const limpio=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().normalize('NFC');
const junto=t=>limpio(t).replace(/[^\p{L}\p{N}]+/gu,'');
export const clave=t=>limpio(t).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50);

export function leerGlb(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.byteLength<20 || v.getUint32(0,true)!==0x46546c67) throw new Error('El archivo no es un .glb ni un .vrm. En Blender usa Archivo → Exportar → glTF 2.0 y elige el formato «glTF binario (.glb)».');
  if(v.getUint32(4,true)!==2) throw new Error('Es una versión antigua de glTF. Vuelve a exportarlo como glTF 2.0.');
  const n=v.getUint32(12,true);
  if(v.getUint32(16,true)!==0x4e4f534a || 20+n>v.byteLength || v.getUint32(8,true)>v.byteLength) throw new Error('El archivo 3D está incompleto o dañado. Vuelve a exportarlo.');
  try{return JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+n)))}catch{throw new Error('El archivo 3D está dañado: no se puede leer su contenido.')}
}

// Cada malla es una pieza. Si una malla usa varios materiales, cada material es una pieza aparte.
export function piezasDe(json){
  const usados=new Set(), lista=[];
  const nombrar=t=>{let base=clave(t) || 'pieza', id=base;for(let n=2;usados.has(id);n++) id=base+'-'+n;usados.add(id);return id};
  (json.nodes ?? []).forEach((nodo,i)=>{
    const m=json.meshes?.[nodo.mesh]; if(!m) return;
    const partes=m.primitives ?? [], nombre=String(nodo.name || m.name || 'Pieza '+(i+1)).slice(0,80);
    partes.forEach((p,k)=>{
      const material=json.materials?.[p.material]?.name, texto=partes.length>1?`${nombre} · ${material || k+1}`.slice(0,80):nombre;
      lista.push({id:nombrar(texto),nombre:texto.replace(/_/g,' '),nodo:i,parte:k});
    });
  });
  return lista;
}

const HUESOS={
  cabeza:['cabeza','head','jbipchead'],cuello:['cuello','neck','jbipcneck'],pecho:['pecho','upperchest','chest','spine2','spine003','jbipcupperchest','jbipcchest'],columna:['columna','spine','spine1','jbipcspine'],cadera:['cadera','caderas','hips','pelvis','jbipchips'],
  brazoI:['brazoi','brazoizquierdo','leftupperarm','upperarml','leftarm','jbiplupperarm'],brazoD:['brazod','brazoderecho','rightupperarm','upperarmr','rightarm','jbiprupperarm'],
  antebrazoI:['antebrazoi','antebrazoizquierdo','leftlowerarm','lowerarml','leftforearm','forearml','jbipllowerarm'],antebrazoD:['antebrazod','antebrazoderecho','rightlowerarm','lowerarmr','rightforearm','forearmr','jbiprlowerarm'],
  manoI:['manoi','manoizquierda','lefthand','handl','jbiplhand'],manoD:['manod','manoderecha','righthand','handr','jbiprhand'],
  ojoI:['ojoi','ojoizquierdo','lefteye','eyel','jadjlfaceeye'],ojoD:['ojod','ojoderecho','righteye','eyer','jadjrfaceeye']};
const VRM={cabeza:'head',cuello:'neck',pecho:'chest',columna:'spine',cadera:'hips',brazoI:'leftUpperArm',brazoD:'rightUpperArm',antebrazoI:'leftLowerArm',antebrazoD:'rightLowerArm',manoI:'leftHand',manoD:'rightHand',ojoI:'leftEye',ojoD:'rightEye'};
const SUELTO=/^(suelto|pelo|cabello|coleta|trenza|mecha|flequillo|falda|abrigo|capa|lazo|cinta|cola|hair|skirt|coat|cape|tail|ribbon|cloth|bangs)/;
// Número de nodo de cada hueso conocido. Los de pelo, falda o abrigo se mueven solos con retraso.
export function esqueletoDe(json){
  const h={}, e=json.extensions ?? {}, humano=e.VRMC_vrm?.humanoid?.humanBones ?? Object.fromEntries((e.VRM?.humanoid?.humanBones ?? []).map(b=>[b.bone,b]));
  for(const [k,n] of Object.entries(VRM)) if(Number.isInteger(humano[n]?.node)) h[k]=humano[n].node;
  // Solo cuentan huesos de verdad o nodos sin malla: una pieza llamada «Cabeza» no es un hueso.
  const nombres=(json.nodes ?? []).map((n,i)=>[n.mesh===undefined?junto(n.name).replace(/^(mixamorig\d*|def)/,''):'',i]);
  for(const [k,lista] of Object.entries(HUESOS)) if(h[k]===undefined) for(const n of lista){const x=nombres.find(q=>q[0]===n);if(x){h[k]=x[1];break}}
  const esHueso=new Set((json.skins ?? []).flatMap(s=>s.joints ?? [])), fijos=new Set(Object.values(h));
  const sueltos=(json.nodes ?? []).map((n,i)=>esHueso.has(i) && !fijos.has(i) && SUELTO.test(junto(n.name).replace(/^(mixamorig\d*|def)/,''))?i:-1).filter(i=>i>=0);
  return {huesos:h,sueltos};
}

const MORFOS={
  parpadeo:['parpadeo','ojoscerrados','blink','eyesclosed','eyeclosed','eyesclose','vrcblink','まばたき','fcleyeclose'],
  parpadeoI:['parpadeoi','parpadeoizquierdo','ojoicerrado','eyeblinkleft','blinkleft','blinkl','fcleyeclosel'],parpadeoD:['parpadeod','parpadeoderecho','ojodcerrado','eyeblinkright','blinkright','blinkr','fcleyecloser'],
  boca:['bocaabierta','boca','jawopen','mouthopen','aa','vrcvaa','あ','fclmtha'],redonda:['bocau','bocao','ou','vrcvou','う','fclmthu','mouthfunnel','mouthpucker'],
  sonrisa:['sonrisa','bocasonrisa','smile','mouthsmile','mouthsmileleft','mouthsmileright','fclmthjoy'],cejas:['cejas','cejasarriba','browinnerup','browouterupleft','browouterupright'],
  sorpresa:['sorpresa','surprised'],triste:['triste','tristeza','sad'],rubor:['rubor','blush','cheek']};
export function canalDe(nombre){const n=junto(nombre);return Object.keys(MORFOS).find(k=>MORFOS[k].includes(n)) ?? null}
export function morfosDe(json){
  const r=new Set(), e=json.extensions ?? {};
  for(const m of json.meshes ?? []) for(const t of m.extras?.targetNames ?? []) r.add(canalDe(t));
  const vrm=[...Object.keys(e.VRMC_vrm?.expressions?.preset ?? {}),...(e.VRM?.blendShapeMaster?.blendShapeGroups ?? []).filter(g=>g.binds?.length).map(g=>g.presetName)];
  for(const [k,n] of [['parpadeo',['blink']],['parpadeoI',['blinkLeft','blink_l']],['parpadeoD',['blinkRight','blink_r']],['boca',['aa','a']]]) if(n.some(x=>vrm.includes(x))) r.add(k);
  r.delete(null);return r;
}
// Sin formas de cara también vale tener dos piezas y alternarlas, igual que en los personajes PNG.
export const PAREJAS={ojos:[/ojos?-abiert/,/ojos?-cerrad|parpados?-cerrad/],boca:[/boca-(cerrada|reposo)/,/boca-abierta/]};
export const hayPareja=(piezas,k)=>PAREJAS[k].every(r=>piezas.some(p=>r.test(p.id)));

const COMPRIMIDO={KHR_draco_mesh_compression:'compresión Draco',EXT_meshopt_compression:'compresión meshopt',KHR_meshopt_compression:'compresión meshopt',KHR_texture_basisu:'texturas KTX2'};
export function revisarModelo(bytes){
  const json=leerGlb(bytes), errores=[], faltan=[], avisos=[];
  for(const x of json.extensionsRequired ?? []) if(COMPRIMIDO[x]) errores.push(`El modelo usa ${COMPRIMIDO[x]}, que Órbita no abre. Vuelve a exportarlo sin comprimir.`);
  if([...(json.buffers ?? []),...(json.images ?? [])].some(x=>x.uri && !x.uri.startsWith('data:'))) errores.push('El modelo busca texturas en archivos aparte. Expórtalo como .glb con todo incluido.');
  const piezas=piezasDe(json), {huesos,sueltos}=esqueletoDe(json), morfos=morfosDe(json);
  if(!piezas.length) errores.push('El archivo no tiene ninguna malla: no hay nada que mostrar.');
  if(piezas.length>400) errores.push(`Tiene ${piezas.length} piezas. Únelas por prenda hasta quedarte con menos de 400.`);
  if(errores.length) return {errores,faltan,avisos};
  const ojos=morfos.has('parpadeo') || (morfos.has('parpadeoI') && morfos.has('parpadeoD')) || hayPareja(piezas,'ojos'), boca=morfos.has('boca') || hayPareja(piezas,'boca');
  if(!ojos) faltan.push('Cerrar los ojos: añade la forma «parpadeo» a la malla de la cara, o dos piezas llamadas «ojos_abiertos» y «ojos_cerrados». Sin esto no parpadea.');
  if(!boca) faltan.push('Abrir la boca: añade la forma «boca_abierta» a la malla de la cara, o dos piezas llamadas «boca_cerrada» y «boca_abierta». Sin esto no se ve hablar.');
  if(huesos.cabeza===undefined) faltan.push('Hueso «cabeza»: sin él se mueve el cuerpo entero en vez de girar la cabeza.');
  if(huesos.brazoI===undefined || huesos.brazoD===undefined) faltan.push('Huesos «brazo_I» y «brazo_D»: sin ellos los brazos no bajan de la pose en cruz ni saludan.');
  if(huesos.ojoI===undefined || huesos.ojoD===undefined) avisos.push('Sin huesos «ojo_I» y «ojo_D», la mirada queda fija al frente.');
  if(piezas.length<4) avisos.push('Tiene muy pocas piezas separadas. Para cambiar cada prenda por su cuenta, separa pelo, cara, ropa y accesorios.');
  if(!sueltos.length && !json.extensions?.VRMC_springBone && !json.extensions?.VRM?.secondaryAnimation?.boneGroups?.length) avisos.push('Sin huesos «pelo_…» o «falda_…», el pelo y la ropa se mueven rígidos.');
  const caras=Math.round((json.meshes ?? []).flatMap(m=>m.primitives ?? []).reduce((s,p)=>s+(json.accessors?.[p.indices ?? p.attributes?.POSITION]?.count ?? 0)/3,0));
  if(caras>300000) avisos.push(`Es pesado: ${caras.toLocaleString('es')} triángulos. Por debajo de 150.000 irá más fluido mientras juegas.`);
  const meta=json.extensions?.VRMC_vrm?.meta ?? json.extensions?.VRM?.meta;
  const permiso=meta && [meta.authors?.join(', ') ?? meta.author,meta.licenseUrl ?? meta.licenseName ?? meta.otherLicenseUrl].filter(Boolean).join(' · ').slice(0,300);
  return {errores,faltan,avisos,datos:{ojos,boca,huesos:Object.keys(huesos),triangulos:caras,piezas:piezas.map(({id,nombre})=>({id,nombre}))},...(permiso && {permiso})};
}
