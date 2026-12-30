// La pila se lee de delante hacia atrás. Guardado, historial y marco se comparten con Ropa.
(()=>{
  const grupos=['Cabello','Rostro','Ojos','Cejas','Boca','Maquillaje','Cuerpo','Ropa','Accesorios','Efectos'];
  const planos={fondo:'Fondo',cuerpo:'Bajo el vestuario',rostro:'Sobre el torso',frente:'Primer plano'};
  const estados={siempre:'Siempre',abiertos:'Ojos abiertos',cerrados:'Ojos cerrados',silencio:'Boca cerrada',hablando:'Boca abierta',reposo:'Solo reposo',habla:'Solo habla',parpadeo:'Solo parpadeo',ambos:'Habla y parpadeo'};
  const filtroGrupo=ui('grupo-capa'), alta=ui('crear-capa'), pila=ui('pila');
  const pruebas=['Reposo','Habla','Parpadeo','Ambos'].map((t,i)=>{
    const b=crear('button',{textContent:t,onclick:()=>botones[i]?.click()});
    document.querySelector('.prueba-capas').append(b);return b;
  });
  function marcarPose(){pruebas.forEach((b,i)=>b.setAttribute('aria-pressed',pose===i))}
  document.addEventListener('pintado',marcarPose);marcarPose();
  const lista=()=>vest?.piezas??[];
  const grupo=()=>lista().filter(p=>!filtroGrupo.value || p.grupo===filtroGrupo.value);
  filtroGrupo.add(new Option('Todas',''));
  grupos.forEach(g=>filtroGrupo.add(new Option(g,g)));
  function campos(destino,p,accion){
    const opciones={grupo:['Grupo',Object.fromEntries(grupos.map(g=>[g,g]))],plano:['Orden respecto a la ropa',planos],estado:['Mostrar en',estados]};
    for(const [k,[titulo,op]] of Object.entries(opciones)){
      const s=crear('select',{name:k});
      for(const [valor,texto] of Object.entries(op)) s.add(new Option(texto,valor));
      s.value=p[k]; s.dataset.clave='editar-'+k;
      s.onchange=()=>accion(k,s.value);
      destino.append(crear('label',{},titulo,s));
    }
  }
  const sugerir=g=>({Cabello:'rostro',Rostro:'rostro',Cuerpo:'cuerpo',Ropa:'cuerpo',Ojos:'rostro',Cejas:'rostro',Boca:'rostro'})[g]??'frente';
  campos(ui('campos-alta'),{grupo:'Accesorios',plano:'frente',estado:'siempre'},(k,v)=>{
    if(k==='grupo') alta.elements.plano.value=sugerir(v);
  });
  async function subir(f,op,datos,id){
    if(f.size>25000000) throw Error('El archivo supera 25 MB.');
    const base64=await new Promise((ok,mal)=>{
      const r=new FileReader(); r.onerror=()=>mal(Error('No se pudo leer '+f.name));
      r.onload=()=>ok(r.result);r.readAsDataURL(f);
    });
    const imagen=new Image();imagen.src=base64;
    try{await imagen.decode()}catch{throw Error('No se puede abrir '+f.name)}
    if(id!==idActual()) throw Error('Se detuvo la carga al cambiar de personaje.');
    return cambiar(op,{...datos,base64,procedencia:datos.procedencia||f.name});
  }
  alta.onsubmit=async e=>{
    e.preventDefault();
    const id=idActual(), {imagen,...datos}=Object.fromEntries(new FormData(alta));
    const archivos=[...alta.elements.imagen.files], boton=alta.querySelector('button'), notas=[];
    boton.disabled=true;
    try {
      filtroGrupo.value='';ui('tinte-grupo').checked=false;
      for(const f of archivos){
        const nombre=archivos.length===1 && datos.nombre.trim() || f.name.replace(/\.[^.]+$/,'');
        const r=await subir(f,'agregar-capa',{...datos,nombre},id);
        if(!r) return;
        notas.push(...r.avisos);
      }
      alta.elements.imagen.value=''; alta.elements.nombre.value='';
      ui('alta-capa').open=false;
      avisar('Capas añadidas: '+archivos.length+'. '+notas.join(' '));
    }catch(err){avisar(err.message)}finally{boton.disabled=false}
  };
  const boton=(texto,accion,titulo=texto)=>{
    const b=crear('button',{type:'button',textContent:texto,onclick:accion,title:titulo});
    b.setAttribute('aria-label',titulo);return b;
  };
  function editar(p){
    const panel=ui('editar-capa');panel.replaceChildren();
    if(!servidor || !p) return;
    const aplicar=d=>cambiar('ajustar-capa',{capa:p.id,...d});
    const nombre=crear('input',{value:p.nombre,maxLength:80,onchange:e=>aplicar({nombre:e.target.value})});
    const salir=()=>{seleccionCapa=null;actualizar()};
    const mover=paso=>aplicar({paso,soloGrupo:!!filtroGrupo.value});
    const arriba=boton('↑',()=>mover(1),'Traer hacia delante');
    const abajo=boton('↓',()=>mover(-1),'Enviar hacia atrás');
    arriba.disabled=p===grupo().at(-1);abajo.disabled=p===grupo()[0];
    panel.append(crear('div',{className:'barra-capas'},crear('strong',{textContent:'Ajustar capa'}),arriba,abajo,boton('Listo',salir)),
      crear('label',{},'Nombre',nombre));
    campos(panel,p,(k,v)=>{if(k==='grupo') filtroGrupo.value='';aplicar({[k]:v})});
    panel.append(crear('small',{textContent:'Arrastra el marco para mover y la esquina para escalar. Si la pieza no aparece, comprueba su visibilidad y la pose.'}));
    const medidas=crear('div',{className:'medidas'});
    for(const [k,n] of Object.entries({x:'Centro X',y:'Centro Y',ancho:'Ancho'})){
      const input=crear('input',{type:'number',value:p[k],step:'any',onchange:e=>aplicar({[k]:e.target.value})});
      input.dataset.clave='medida-'+k;
      medidas.append(crear('label',{},n,input));
    }
    panel.append(medidas);
    for(const [k,[t,min,max,paso,normal,u]] of Object.entries(ajustables)){
      const todos=()=>filtroGrupo.value && ui('tinte-grupo').checked && ['tono','saturacion','brillo'].includes(k);
      panel.append(deslizador('capa-'+k,t,min,max,paso,p[k]??normal,u,v=>{
        for(const q of todos()?grupo():[p]) q[k]=v;
        refrescar();
      },v=>todos()?cambiar('ajustar-grupo',{grupo:p.grupo,[k]:v}):aplicar({[k]:v})));
    }
    const archivo=crear('input',{type:'file',accept:'.png,.svg'});
    archivo.onchange=async()=>{
      if(!archivo.files[0]) return;
      try{await subir(archivo.files[0],'sustituir-capa',{capa:p.id},idActual())}catch(e){avisar(e.message)}
    };
    panel.append(crear('small',{textContent:'Origen · '+p.procedencia}),
      crear('label',{},'Reemplazar imagen conservando el ajuste',archivo),
      crear('div',{className:'pareja'},boton('Restablecer color',()=>aplicar({tono:0,brillo:1,saturacion:1,opacidad:1})),
      boton('Retirar capa',()=>cambiar('retirar-capa',{capa:p.id}))));
  }
  function actualizar(){
    for(const enlace of document.querySelectorAll('.abrir-langcore')){
      enlace.href='langcore.html?char='+encodeURIComponent(idActual())+'&mode=manual&bg=transparent';
    }
    document.querySelector('.aviso-langcore').textContent=servidor
      ? 'Guarda los cambios de animación en LangCore. Para traer cambios del vestuario, vuelve a abrirlo.'
      : 'Para usar LangCore abre «Abrir editor.cmd».';
    ui('relieve').href='../relieve/index.html?personaje='+encodeURIComponent(idActual());
    const foco=ui('panel-capas').contains(document.activeElement)?document.activeElement.dataset.clave:null;
    const filas=grupo().reverse(), actual=filas.find(p=>p.id===seleccionCapa);
    const scroll=pila.scrollTop;
    if(!actual) seleccionCapa=null;
    ui('atras-capa').hidden=!servidor;
    if(!servidor) ui('info-capa').textContent='Vista temporal. Abre «Abrir editor.cmd» para subir y guardar.';
    ui('base-capa').checked=!vest?.ocultarBase; ui('base-capa').disabled=!vest?.ocultarBase && !vest?.piezas?.length;
    ui('cuenta').textContent=filas.filter(p=>p.visible).length+' / '+filas.length;
    ui('todo-grupo').hidden=ui('fila-grupo').hidden=!servidor || !filtroGrupo.value || !filas.length;
    const mostrar=!filas.some(p=>p.visible);
    ui('todo-grupo').textContent=mostrar?'Mostrar grupo':'Ocultar grupo';
    ui('todo-grupo').onclick=()=>cambiar('ajustar-grupo',{grupo:filtroGrupo.value,visible:mostrar});
    pila.replaceChildren(...filas.map(p=>{
      const ojo=boton(p.visible?'◉':'○',()=>cambiar('ajustar-capa',{capa:p.id,visible:!p.visible}),(p.visible?'Ocultar ':'Mostrar ')+p.nombre);
      ojo.dataset.clave='ver-'+p.id;
      const mini=crear('img',{src:'../personajes/'+idActual()+'/'+p.archivo,alt:'',loading:'lazy'});
      const b=boton('',()=>{
        seleccionCapa=p===actual?null:p.id;actualizar();
        if(seleccionCapa && innerWidth>900) ui('editar-capa').querySelector('.barra-capas').scrollIntoView({block:'nearest'});
      },'Ajustar '+p.nombre);
      b.append(mini,crear('span',{},p.nombre,crear('small',{textContent:p.grupo+' · '+estados[p.estado]})));
      b.disabled=!servidor;
      b.setAttribute('aria-pressed',p===actual); b.dataset.clave='sel-'+p.id;
      return crear('div',{className:'capa'+(p.visible?'':' apagada')},b,ojo);
    }));
    if(!filas.length) pila.textContent='Sin capas en esta selección.';
    pila.scrollTop=scroll;
    editar(actual);colocarMarco();
    if(foco) [...ui('panel-capas').querySelectorAll('[data-clave]')].find(e=>e.dataset.clave===foco)?.focus({preventScroll:true});
  }
  function limpiar(){seleccionCapa=null;ui('tinte-grupo').checked=false;actualizar()}
  filtroGrupo.onchange=()=>{
    if(filtroGrupo.value){alta.elements.grupo.value=filtroGrupo.value;alta.elements.plano.value=sugerir(filtroGrupo.value)}
    limpiar();
  };
  ui('modelo').addEventListener('change',()=>{filtroGrupo.value='';alta.reset();ui('info-capa').textContent='';limpiar()});
  ui('base-capa').onchange=e=>cambiar('mostrar-base',{visible:e.target.checked});
  ui('atras-capa').onclick=()=>cambiar('deshacer');
  ui('guardar-capas').onclick=()=>ui('guardar-conjunto').click();
  ui('exportar-capas').onclick=()=>ui('exportar').click();
  document.addEventListener('vestuario',actualizar);
  document.addEventListener('editor-listo',actualizar);
  actualizar();
})();
