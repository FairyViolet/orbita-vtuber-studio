// Subir personajes y retocar los que son un modelo 3D. Guardado, historial y conjuntos son los mismos de Ropa y Capas.
(()=>{
  const sitios={cabeza:'Cabeza',cuello:'Cuello',pecho:'Pecho',cadera:'Cadera',manoI:'Mano izquierda',manoD:'Mano derecha',cuerpo:'Suelto'};
  const luces={estudio:'Estudio',luna:'Luna',atardecer:'Atardecer'}, acabados={original:'Original',dibujo:'Dibujo'};
  const colores={tono:['Color',-180,180,1,0,'°'],saturacion:['Intensidad',0,3,.01,1,''],brillo:['Brillo',0,2,.01,1,'']};
  const lugar={x:['Izquierda y derecha',-60,60,.5,0,' %'],y:['Altura',-60,60,.5,0,' %'],z:['Delante y detrás',-40,40,.5,0,' %'],tamano:['Tamaño',1,80,.5,12,' %'],giroX:['Inclinar',-180,180,1,0,'°'],giroY:['Girar',-180,180,1,0,'°'],giroZ:['Ladear',-180,180,1,0,'°']};
  let pieza=null, accesorio=null, forma='';
  const suyo=id=>Object.hasOwn(globalThis.misPersonajes ?? {},id);
  const modelo=()=>vest?.modelo, boton=(t,hacer,p={})=>crear('button',{type:'button',textContent:t,onclick:hacer,...p});

  // ── Subir ──
  async function enviar(archivo,datos){
    if(archivo.size>200e6) throw Error('El archivo supera 200 MB. Baja el tamaño de las texturas y vuelve a exportarlo.');
    const r=await fetch('/api/personaje?'+new URLSearchParams({archivo:archivo.name,...datos}),{method:'POST',headers:{'X-Orbita':'1','Content-Type':'application/octet-stream'},body:archivo}).catch(()=>{throw Error('El editor no responde. Comprueba que su ventana siga abierta.')});
    const j=await r.json(); if(!r.ok) throw Error(j.error); return j;
  }
  function informe(caja,r){
    const falta=r.faltan.length;
    caja.replaceChildren(crear('p',{textContent:falta?'Subido. Se puede usar, pero le falta algo para moverse del todo:':'Subido, y trae todo lo que Órbita necesita.'}),
      ...[...r.faltan,...r.avisos].map(t=>crear('li',{textContent:t})));
    if(falta) caja.append(crear('small',{textContent:'Copia esta lista a Codex, pídele la corrección y súbela con «Cambiar por una versión nueva» o como personaje nuevo.'}));
  }
  const alta=ui('subir-personaje');
  ui('abrir-subida').onclick=()=>{const v=ui('zona-subida').hidden;ui('zona-subida').hidden=!v;ui('abrir-subida').setAttribute('aria-expanded',v)};
  alta.elements.archivo.onchange=()=>{const f=alta.elements.archivo.files[0];if(f && !alta.elements.nombre.value) alta.elements.nombre.value=f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').slice(0,60)};
  alta.onsubmit=async e=>{
    e.preventDefault();
    const b=alta.querySelector('button'), caja=ui('informe-subida');b.disabled=true;caja.replaceChildren(crear('p',{textContent:'Revisando y fotografiando al personaje. Puede tardar un minuto…'}));
    try{
      const r=await enviar(alta.elements.archivo.files[0],{nombre:alta.elements.nombre.value,procedencia:alta.elements.procedencia.value});
      await actualizarCatalogo();informe(caja,r.informe);alta.reset();
      ui('modelo').value=r.personaje;ui('modelo').dispatchEvent(new Event('change'));
      if(globalThis.vivo && !vivo.encendido) ui('vivo').click();
      document.querySelector('[data-panel=capas]').click();
    }catch(err){caja.replaceChildren(crear('p',{className:'fallo',textContent:'No se pudo subir. '+err.message}))}
    b.disabled=false;
  };
  ui('sacar-personaje').onclick=async()=>{
    const id=idActual(), caja=ui('informe-subida');
    if(await preguntar(`Para sacar a ${personajes[id]} de la lista, escribe SACAR. Sus archivos se quedan en la carpeta personajes.`)!=='SACAR') return;
    try{
      const r=await llamar('/api/personaje/sacar',{personaje:id});delete personajes[id];delete misPersonajes[id];
      ui('modelo').selectedOptions[0].remove();ui('modelo').dispatchEvent(new Event('change'));caja.replaceChildren(crear('p',{textContent:'Fuera de la lista. Sus archivos siguen en '+r.carpeta+'.'}));
    }catch(e){caja.replaceChildren(crear('p',{className:'fallo',textContent:e.message}))}
  };
  // Codex y la terminal también pueden subir personajes: al volver a la ventana aparecen en la lista.
  async function actualizarCatalogo(){
    await new Promise(ok=>{const s=crear('script',{src:'../personajes/mis-personajes.js?t='+Date.now()});s.onload=s.onerror=()=>{s.remove();ok()};document.head.append(s)});
    const hay=new Set([...ui('modelo').options].map(o=>o.value));
    for(const [id,n] of Object.entries(personajes)) if(!hay.has(id)) ui('modelo').add(new Option(n,id));
  }
  addEventListener('focus',()=>{if(servidor) actualizarCatalogo()});

  // ── Retocar ──
  ui('version-modelo').onchange=async e=>{
    const f=e.target.files[0]; if(!f) return;
    const id=idActual(), aviso=ui('informe-version');aviso.replaceChildren(crear('p',{textContent:'Cambiando el modelo…'}));
    try{
      const r=await enviar(f,{personaje:id});if(id===idActual()) await usarVestuario(r.vestuario);
      informe(aviso,r.informe);if(r.avisos.length) aviso.append(crear('small',{textContent:r.avisos.join(' ')}));
    }catch(err){aviso.replaceChildren(crear('p',{className:'fallo',textContent:'Se conserva el modelo anterior. '+err.message}))}
    e.target.value='';
  };
  ui('alta-accesorio').onsubmit=async e=>{
    e.preventDefault();
    const f=e.target, d=f.elements, id=idActual();
    try{
      const r=await enviar(d.archivo.files[0],{personaje:id,accesorio:d.nombre.value,hueso:d.hueso.value,procedencia:d.procedencia.value});
      accesorio=r.accesorio;pieza=null;f.reset();f.closest('details').open=false;if(id===idActual()) await usarVestuario(r.vestuario);
    }catch(err){decir(err.message)}
  };
  for(const [v,t] of Object.entries(sitios)) ui('alta-accesorio').elements.hueso.add(new Option(t,v));
  const decir=t=>{ui('info-3d').textContent=t};
  function ajustes(origen,mapa,guardar,alMover){
    return Object.entries(mapa).map(([k,[t,min,max,paso,normal,u]])=>deslizador('tres-'+k,t,min,max,paso,origen[k]??normal,u,v=>alMover(k,v),v=>guardar({[k]:v})));
  }
  // Teñir sin mancharse: el selector de color solo se guarda al cerrarlo.
  function selector(valor,alMover,guardar){
    const c=crear('input',{type:'color',value:valor||'#8a55d6'});c.dataset.clave='tres-color';
    c.oninput=()=>{editando=true;alMover(c.value)};c.onchange=()=>guardar({color:c.value});
    return crear('label',{className:'color'},'Teñir de un color',c);
  }
  function editarPieza(){
    const m=modelo(), p=m.datos.piezas.find(x=>x.id===pieza); if(!p) return [];
    const a=m.piezas[p.id] ?? {}, guardar=d=>cambiar('modelo-pieza',{pieza:p.id,...d}), mover=(k,v)=>{(m.piezas[p.id]??={})[k]=v};
    return [crear('h2',{textContent:p.nombre}),selector(a.color,v=>mover('color',v),guardar),...ajustes(a,colores,guardar,mover),
      crear('div',{className:'pareja'},boton('Color original',()=>cambiar('modelo-original',{pieza:p.id})),boton('Listo',()=>{pieza=null;dibujar()}))];
  }
  function editarAccesorio(){
    const p=modelo().accesorios.find(x=>x.id===accesorio); if(!p) return [];
    const guardar=d=>cambiar('ajustar-accesorio',{accesorio:p.id,...d}), mover=(k,v)=>{p[k]=v}, s=crear('select',{onchange:()=>guardar({hueso:s.value})});
    for(const [v,t] of Object.entries(sitios)) s.add(new Option(t,v));s.value=p.hueso;s.dataset.clave='tres-hueso';
    return [crear('h2',{textContent:p.nombre}),crear('label',{},'Enganchado a',s),...ajustes(p,lugar,guardar,mover),selector(p.color,v=>mover('color',v),guardar),...ajustes(p,colores,guardar,mover),
      crear('small',{textContent:'Origen · '+p.procedencia}),crear('div',{className:'pareja'},boton('Quitar accesorio',()=>cambiar('retirar-accesorio',{accesorio:p.id})),boton('Listo',()=>{accesorio=null;dibujar()}))];
  }
  function fila(p,visible,elegido,elegir,alternar){
    const b=boton(p.nombre,elegir), o=boton(visible?'◉':'○',alternar,{title:(visible?'Ocultar ':'Mostrar ')+p.nombre});
    b.setAttribute('aria-pressed',elegido);b.dataset.clave='sel-'+p.id;o.dataset.clave='ver-'+p.id;o.setAttribute('aria-label',o.title);
    return crear('div',{className:'capa'+(visible?'':' apagada')},b,o);
  }
  const opciones=(caja,lista,actual,campo)=>caja.replaceChildren(...Object.entries(lista).map(([v,t])=>{const b=boton(t,()=>cambiar('modelo-aspecto',{[campo]:v}));b.dataset.clave=campo+v;b.setAttribute('aria-pressed',v===actual);return b}));
  function dibujar(){
    const m=modelo(), es=!!m;
    ui('sacar-personaje').hidden=!suyo(idActual());ui('sacar-personaje').textContent='Sacar a '+personajes[idActual()]+' de la lista';
    ui('capas-2d').hidden=es;ui('capas-3d').hidden=!es;ui('ropa-3d').hidden=!es;
    for(const e of document.querySelectorAll('[data-solo-2d]')) e.hidden=es || (e.classList.contains('con-servidor') && !servidor);
    // Un modelo 3D se puede mirar por todos los lados; el relieve de los dibujos, solo un poco.
    for(const [k,n] of [['giro',es?180:25],['inclinacion',es?40:15]]){const r=ui('vista-'+k);r.min=-n;r.max=n;if(Math.abs(directo[k])>n) directo[k]=0;r.value=directo[k];ui('vista-'+k+'-v').textContent=Math.round(directo[k])+'°';r.disabled=!es && directo.modo==='2d'}
    if(!es) return;
    const pantalla=ui('capas-3d'), foco=pantalla.contains(document.activeElement) && document.activeElement.dataset.clave, lista=ui('piezas-3d'), tope=lista.scrollTop;
    ui('editar-todo-3d').disabled=!servidor;
    ui('faltan-3d').replaceChildren(...m.datos.faltan.map(t=>crear('li',{textContent:t})));ui('caja-faltan-3d').hidden=!m.datos.faltan.length;
    opciones(ui('luz-3d'),luces,m.luz,'luz');opciones(ui('acabado-3d'),acabados,m.acabado,'acabado');
    const ver=m.datos.piezas.filter(p=>m.piezas[p.id]?.visible!==false).length;ui('cuenta-3d').textContent=ver+' / '+m.datos.piezas.length;
    lista.replaceChildren(...m.datos.piezas.map(p=>{const v=m.piezas[p.id]?.visible!==false;return fila(p,v,p.id===pieza,()=>{pieza=p.id===pieza?null:p.id;accesorio=null;dibujar()},()=>cambiar('modelo-pieza',{pieza:p.id,visible:!v}))}));
    ui('accesorios-3d').replaceChildren(...m.accesorios.map(p=>fila(p,p.visible!==false,p.id===accesorio,()=>{accesorio=p.id===accesorio?null:p.id;pieza=null;dibujar()},()=>cambiar('ajustar-accesorio',{accesorio:p.id,visible:p.visible===false}))));
    if(!m.accesorios.length) ui('accesorios-3d').textContent='Todavía no lleva accesorios añadidos.';
    lista.scrollTop=tope;
    ui('editar-pieza-3d').replaceChildren(...(pieza?editarPieza():[]));ui('editar-accesorio-3d').replaceChildren(...(accesorio?editarAccesorio():[]));
    if(foco) [...pantalla.querySelectorAll('[data-clave]')].find(e=>e.dataset.clave===foco)?.focus({preventScroll:true});
  }
  ui('atras-3d').onclick=()=>cambiar('deshacer');
  ui('guardar-3d').onclick=()=>ui('guardar-conjunto').click();ui('exportar-3d').onclick=()=>ui('exportar').click();
  ui('modelo').addEventListener('change',()=>{pieza=accesorio=null;decir('');ui('informe-version').replaceChildren()});
  document.addEventListener('vestuario',dibujar);document.addEventListener('editor-listo',dibujar);
})();
