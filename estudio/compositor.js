// Une personaje y ropa en los cuatro estados. Lo usan el estudio y la captura, para que ambos muestren lo mismo.
const archivos = ['reposo','habla','parpadeo','habla-parpadeo'];
const zonasDetras = ['detras'], zonasMedio = ['torso','cuello'], zonasFrente = ['cara','cabeza'];
globalThis.vestuarios ??= {};
const imagenesListas = new Map();
const posesCapa={siempre:[0,1,2,3],abiertos:[0,1],cerrados:[2,3],silencio:[0,2],hablando:[1,3],reposo:[0],habla:[1],parpadeo:[2],ambos:[3]};
// Safari no admite filtros en el lienzo. Allí se calcula el mismo color píxel a píxel.
const sinFiltro=()=>!('filter' in CanvasRenderingContext2D.prototype);
function matrices(o){
  const a=(o.tono??0)*Math.PI/180, c=Math.cos(a), s=Math.sin(a), k=o.saturacion??1, b=o.brillo??1;
  const giro=[.213+c*.787-s*.213,.715-c*.715-s*.715,.072-c*.072+s*.928, .213-c*.213+s*.143,.715+c*.285+s*.14,.072-c*.072-s*.283, .213-c*.213-s*.787,.715-c*.715+s*.715,.072+c*.928+s*.072];
  const sat=[.213+.787*k,.715-.715*k,.072-.072*k, .213-.213*k,.715+.285*k,.072-.072*k, .213-.213*k,.715-.715*k,.072+.928*k];
  return [giro,sat,[b,0,0,0,b,0,0,0,b]];
}
function pintarTenido(x,o,img,dx,dy,w,h){
  const f=filtro(o);
  if(f==='none' || !sinFiltro()){x.filter=f;x.drawImage(img,dx,dy,w,h);x.filter='none';return}
  const c=lienzo(Math.max(1,Math.round(w)),Math.max(1,Math.round(h))), y=c.getContext('2d');
  y.drawImage(img,0,0,c.width,c.height);
  const d=y.getImageData(0,0,c.width,c.height), p=d.data, tope=v=>v<0?0:v>255?255:v, m=matrices(o);
  for(let i=0;i<p.length;i+=4) if(p[i+3]){
    let r=p[i], g=p[i+1], b=p[i+2];
    for(const q of m){const R=tope(q[0]*r+q[1]*g+q[2]*b), G=tope(q[3]*r+q[4]*g+q[5]*b), B=tope(q[6]*r+q[7]*g+q[8]*b);r=R;g=G;b=B}
    p[i]=r;p[i+1]=g;p[i+2]=b;
  }
  y.putImageData(d,0,0); x.drawImage(c,dx,dy,w,h);
}
function dibujarPieza(x,p,img,maquillar,ajuste){
  x.save();
  x.translate(p.x,p.y); x.rotate((p.giro??0)*Math.PI/180);
  x.globalAlpha=p.opacidad??1;
  const alto=p.ancho*img.naturalHeight/img.naturalWidth;
  pintarTenido(x,p,img,-p.ancho/2,-alto/2,p.ancho,alto);
  if(maquillar && p.archivo==='capas/'+p.id+'.png'){
    x.scale(p.ancho/img.naturalWidth,p.ancho/img.naturalWidth);
    maquillar(x,p.id,ajuste);
  }
  x.restore();
}
// Un personaje de cuerpo entero usa un lienzo alto. El encuadre elige qué parte se ve sin cambiar el dibujo.
const esAlto=(W,H)=>H>W*1.3;
function encuadrar(v,modo,W,H,w,h){
  const centro=g=>{const l=(v?.piezas ?? []).filter(p=>p.grupo===g && (g!=='Ojos' || p.estado==='abiertos'));return l.length?[0,1].map(i=>l.reduce((s,p)=>s+(i?p.y:p.x),0)/l.length):null};
  const ojos=v?.modelo?.encuadre?.ojos ?? centro('Ojos'), boca=v?.modelo?.encuadre?.boca ?? centro('Boca');
  if(!['medio','busto'].includes(modo) || !esAlto(W,H) || !ojos || !boca || !w || !h) return '';
  const d=Math.max(H*.015,boca[1]-ojos[1]), y0=Math.max(0,ojos[1]-4.6*d), y1=Math.min(H,boca[1]+(modo==='busto'?5:12)*d);
  const k0=Math.min(w/W,h/H), k=Math.max(k0,Math.min(h/(y1-y0),w/((modo==='busto'?8:10)*d)));
  return `translate(${((W/2-ojos[0])*k).toFixed(1)}px,${((H-y1)*k).toFixed(1)}px) scale(${(k/k0).toFixed(4)})`;
}
// Mete un dibujo alto en un cuadrado, apoyado abajo. Lo usan la vista 3D y el taller.
function enCuadrado(c,L=1254){
  const W=c.naturalWidth ?? c.width, H=c.naturalHeight ?? c.height; if(W===H) return c;
  const s=lienzo(L,L), k=L/Math.max(W,H); s.getContext('2d').drawImage(c,(L-W*k)/2,L-H*k,W*k,H*k); return s;
}
function conjuntoIgual(v,c){
  if(JSON.stringify(v.maquillaje)!==JSON.stringify(c.maquillaje))return false;
  if(c.modelo && JSON.stringify([v.modelo?.piezas,v.modelo?.accesorios,v.modelo?.luz])!==JSON.stringify([c.modelo.piezas,c.modelo.accesorios,c.modelo.luz])) return false;
  if(!c.piezas) return true;
  const visibles=lista=>JSON.stringify((lista??[]).filter(p=>p.visible));
  return !!v.ocultarBase===!!c.ocultarBase && visibles(v.piezas)===visibles(c.piezas);
}
function cargarImagen(ruta){
  if(!imagenesListas.has(ruta)){
    imagenesListas.set(ruta,new Promise(ok=>{
      const img=new Image();
      img.onload=()=>ok(img);
      img.onerror=()=>{imagenesListas.delete(ruta);ok(null)};
      img.src=ruta;
    }));
  }
  return imagenesListas.get(ruta);
}
// Lee el vestuario con una etiqueta script: funciona sin servidor. Un personaje sin vestuario devuelve null.
function leerVestuario(id){
  return new Promise(ok=>{
    const s=document.createElement('script');
    const fin=valor=>{s.remove();ok(valor)};
    s.onload=()=>fin(vestuarios[id] ?? null);
    s.onerror=()=>fin(null);
    s.src='../personajes/'+id+'/vestuario.js?t='+Date.now();
    document.head.append(s);
  });
}
function filtro(o){
  const f=`hue-rotate(${o.tono??0}deg) saturate(${o.saturacion??1}) brightness(${o.brillo??1})`;
  return f==='hue-rotate(0deg) saturate(1) brightness(1)' ? 'none' : f;
}
function lienzo(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const perfilesMaquillaje=new Map();
function perfilMaquillaje(id){
  if(!perfilesMaquillaje.has(id)){
    const perfil=new Promise(ok=>{
      const s=document.createElement('script');
      s.src='../personajes/'+id+'/capas/maquillaje.js';
      s.onload=()=>{s.remove();ok(globalThis.maquilladores?.[id])};
      s.onerror=()=>{s.remove();perfilesMaquillaje.delete(id);ok(null)};
      document.head.append(s);
    });
    perfilesMaquillaje.set(id,perfil);
  }
  return perfilesMaquillaje.get(id);
}
async function componer(id,vest){
  const raiz='../personajes/'+id+'/', fallos=[];
  const maquillar=vest?.maquillaje && await perfilMaquillaje(id);
  if(vest?.maquillaje && !maquillar)fallos.push('capas/maquillaje.js');
  const traer=async ruta=>{
    const img=await cargarImagen(raiz+ruta);
    if(!img) fallos.push(ruta.split('?')[0]);
    return img;
  };
  const piezas=await Promise.all((vest?.piezas??[]).filter(p=>p.visible).map(async p=>({p,img:await traer(p.archivo)})));
  const capas=vest?.ocultarBase ? {} : vest?.capas ?? {};
  const bases=vest?.ocultarBase ? Array(4).fill(await traer('png/reposo.png')) : await Promise.all(archivos.map(n=>traer('png/'+n+'.png'+(vest?.modelo?.foto?'?v='+vest.modelo.foto:''))));
  const mascara=capas.cabeza && await traer(capas.cabeza);
  const cuerpo=capas.cuerpo && await traer(capas.cuerpo);
  const tintes=[];
  for(const [parte,t] of Object.entries(capas.tintes ?? {})){
    const ajuste=vest.aspecto?.[parte];
    if(!ajuste || filtro(ajuste)==='none') continue;
    const img=await traer(t.mascara);
    if(img) tintes.push({img,ajuste,estados:t.estados ?? [0,1,2,3]});
  }
  const puestas=[];
  for(const p of vest?.puesto ?? []){
    const prenda=vest.prendas[p], img=prenda && await traer(prenda.archivo);
    if(img) puestas.push({prenda,img});
  }
  const ref=bases.find(Boolean), W=ref?.naturalWidth ?? 1254, H=ref?.naturalHeight ?? 1254;
  const cuadros=bases.map((base,n)=>{
    const c=lienzo(W,H), x=c.getContext('2d');
    const vestir=zonas=>{
      for(const zona of zonas) for(const {prenda:p,img} of puestas) if(p.zona===zona){
        dibujarPieza(x,p,img);
      }
    };
    const plano=nombre=>{
      for(const {p,img} of piezas) if(img && p.plano===nombre && posesCapa[p.estado]?.includes(n)) dibujarPieza(x,p,img,maquillar,vest.maquillaje);
    };
    plano('fondo'); vestir(zonasDetras);
    if(!base) return c;
    if(vest?.ocultarBase){
      plano('cuerpo'); vestir(zonasMedio); plano('rostro'); vestir(zonasFrente); plano('frente');
      return c;
    }
    const cabeza=lienzo(W,H), y=cabeza.getContext('2d');
    y.drawImage(base,0,0);
    for(const t of tintes) if(t.estados.includes(n)){
      const capa=lienzo(W,H), z=capa.getContext('2d');
      pintarTenido(z,t.ajuste,base,0,0,W,H);
      z.globalCompositeOperation='destination-in'; z.drawImage(t.img,0,0,W,H);
      y.drawImage(capa,0,0);
    }
    if(mascara && cuerpo){
      y.globalCompositeOperation='destination-in'; y.drawImage(mascara,0,0,W,H);
      x.drawImage(cuerpo,0,0,W,H);
      plano('cuerpo');
      vestir(zonasMedio);
      x.drawImage(cabeza,0,0);
    }else{
      x.drawImage(cabeza,0,0);
      plano('cuerpo');
      vestir(zonasMedio);
    }
    plano('rostro'); vestir(zonasFrente); plano('frente');
    return c;
  });
  return {cuadros,fallos:[...new Set(fallos)]};
}
