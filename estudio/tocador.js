// El tocador usa el mismo vestuario y el mismo historial que Ropa y Capas.
(()=>{
  const canales={sombra:'Sombra',delineado:'Delineado',rubor:'Rubor',labios:'Labios'};
  const base={paleta:'malva',sombra:0,delineado:100,rubor:25,labios:35};
  const limpio={paleta:'malva',sombra:0,delineado:0,rubor:0,labios:0};
  const tonos={malva:['Malva','#a44982'],cereza:['Cereza','#c93453'],cobre:['Cobre','#c96740']};
  const marcar=(b,activo)=>b.setAttribute('aria-pressed',activo);
  ui('original').onclick=()=>cambiar('maquillaje',{original:true});
  ui('natural').onclick=()=>cambiar('maquillaje',{...limpio,quitar:true});
  ui('atras-tocador').onclick=()=>cambiar('deshacer');
  ui('guardar-tocador').onclick=()=>ui('guardar-conjunto').click();
  ui('sin-accesorios').onclick=()=>cambiar('quitar-accesorios');
  for(const [paleta,[nombre,color]] of Object.entries(tonos)){
    const b=crear('button',{textContent:nombre,onclick:()=>cambiar('maquillaje',{paleta,sombra:75,delineado:100,rubor:58,labios:80})});
    b.dataset.paleta=paleta;
    b.style.setProperty('--tono',color);
    ui('tonos').append(b);
  }
  function boton(nombre,clave,activo,accion){
    const b=crear('button',{textContent:nombre,onclick:accion});
    b.dataset.clave='tocador-'+clave;marcar(b,activo);
    return b;
  }
  function mostrar(){
    if(!vest)return;
    const foco=ui('panel-tocador').contains(document.activeElement) && document.activeElement.dataset.clave;
    const piezas=vest.piezas??[];
    const grupo=g=>piezas.filter(p=>p.grupo===g);
    const control=p=>boton(p.nombre,p.id,p.visible,()=>cambiar('ajustar-capa',{capa:p.id,visible:!p.visible}));
    const iris=idActual()==='iris' && piezas.some(p=>p.id==='ovalo-y-orejas' && p.visible);
    ui('paleta-iris').hidden=!iris;
    const extras=grupo('Maquillaje');
    ui('cosmeticos').replaceChildren(...extras.map(control));
    if(iris){
      const m=vest.maquillaje??base;
      const natural=Object.keys(canales).every(k=>!m[k]);
      marcar(ui('original'),!vest.maquillaje);
      marcar(ui('natural'),natural && !extras.some(p=>p.visible));
      for(const b of ui('tonos').children)marcar(b,!natural && vest.maquillaje?.paleta===b.dataset.paleta);
      ui('intensidades').replaceChildren(...Object.entries(canales).map(([k,n])=>{
        const ajustar=valor=>({...vest.maquillaje??base,[k]:valor});
        return deslizador('tocador-'+k,n,0,100,1,m[k],' %',valor=>{
          vest.maquillaje=ajustar(valor);refrescar();
        },valor=>{cambiar('maquillaje',ajustar(valor));soltarEdicion()});
      }));
    }else if(extras.length){
      ui('cosmeticos').append(boton('Quitar maquillaje','limpiar',false,()=>cambiar('ajustar-grupo',{grupo:'Maquillaje',visible:false})));
    }
    ui('guia-rostro').textContent=iris?'Original recupera el trazo de Iris. Quitar suaviza el maquillaje pintado y oculta las capas de maquillaje.':'Añade PNG desde Capas → Maquillaje. Los tonos personalizados están disponibles en Iris · Mariposa.';
    const capas=grupo('Accesorios'), prendas=Object.entries(vest.prendas??{}).filter(([,p])=>p.zona!=='torso');
    const botones=prendas.map(([id,p])=>{
      const activa=vest.puesto.includes(id);
      return boton(p.nombre,'prenda-'+id,activa,()=>cambiar(activa?'quitar':'poner',{prenda:id}));
    });
    ui('adornos').replaceChildren(...capas.map(control),...botones);
    ui('sin-accesorios').disabled=!capas.some(p=>p.visible)&&!prendas.some(([id])=>vest.puesto.includes(id));
    ui('guia-adornos').textContent=(!servidor?'Vista previa sin guardar. Abre Abrir editor.cmd para guardar. ':'')+
      (!vest.ocultarBase?'Los detalles pintados en el PNG base permanecen visibles.':'Pulsa cada pieza para ponerla o quitarla.');
    if(foco) [...ui('panel-tocador').querySelectorAll('[data-clave]')].find(e=>e.dataset.clave===foco)?.focus({preventScroll:true});
  }
  document.addEventListener('vestuario',mostrar);
  document.addEventListener('editor-listo',mostrar);
  mostrar();
})();
