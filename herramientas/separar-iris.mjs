// Preparación de arte opcional. Requiere Playwright y Edge. No forma parte del arranque.
// Lee las cinco ilustraciones de Iris y produce piezas recortadas con centros en el lienzo original.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {aplicar,RAIZ} from './vestuario.mjs';
import {navegador} from './captura.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.ORBITA_PLAYWRIGHT||'playwright');
const raiz=path.join(RAIZ,'personajes','iris');
if(fs.existsSync(path.join(raiz,'vestuario.js'))) throw Error('Usa una copia sin vestuario para no cambiar el trabajo del editor.');
const leer=n=>'data:image/png;base64,'+fs.readFileSync(path.join(raiz,'arte',n+'.png'),'base64');
const browser=await chromium.launch({executablePath:navegador()});
let capas;
try{
 const pagina=await browser.newPage();
 capas=await pagina.evaluate(async fuentes=>{
  const [original,gesto,base,interiorBase,cabello]=await Promise.all(fuentes.map(async src=>{
    const i=new Image();i.src=src;await i.decode();
    if(i.width!==1254||i.height!==1254) throw Error('El lienzo de Iris debe medir 1254 × 1254.');
    return i;
  }));
  const N=1254;
  const lienzo=(w=N,h=N)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
  };
  const copia=img=>{const c=lienzo();c.drawImage(img,0,0);return c};
  const todo='M0 0H1254V1254H0Z';
  const salida=[];
  // Las máscaras se trazan en coordenadas de la ilustración. Sólo se recorta el archivo,
  // la posición y el tamaño en el editor se conservan en los cuatro estados.
  function pieza(nombre,grupo,img,d=todo,estado='siempre',plano='rostro',quitar=''){
    const ctx=lienzo();ctx.save();ctx.clip(new Path2D(d));ctx.drawImage(img,0,0);ctx.restore();
    if(quitar){ctx.globalCompositeOperation='destination-out';ctx.fill(new Path2D(quitar))}
    const b=ctx.getImageData(0,0,N,N).data;
    let l=N,t=N,r=0,s=0;
    for(let y=0;y<N;y++) for(let x=0;x<N;x++) if(b[4*(y*N+x)+3]>12){
      if(x<l)l=x;if(y<t)t=y;if(x>r)r=x;if(y>s)s=y;
    }
    if(l>r) throw Error('Vacía: '+nombre);
    l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(N,r+3);s=Math.min(N,s+3);
    const c=lienzo(r-l,s-t);c.drawImage(ctx.canvas,-l,-t);
    salida.push({nombre,grupo,estado,plano,x:(l+r)/2,y:(t+s)/2,ancho:r-l,base64:c.canvas.toDataURL()});
  }

  const escote='M0 856H420L437 905C445 1078 837 1096 868 908L924 880H1254V1254H0Z';
  const cabeza='M0 0H1254V640H815L776 672 Q715 725 690 733 Q651 766 541 684L490 644H0Z';
  const aros='M366 540L386 539L391 577L365 573Z M390 556L415 554L411 590L390 589Z M423 577L445 574L452 610L461 649L441 689L411 648L427 612Z M876 540L906 539L899 579L910 628L881 672L854 627L872 584Z M900 528L939 533L925 555L902 550Z M941 485L970 490L966 524L940 515Z M911 517H923V530H911Z';
  const auriculares='M395 895 Q390 843 427 805L436 810Q407 841 421 862L438 884Q499 850 545 935C589 1040 535 1094 448 1050Q373 1015 395 895Z M747 958Q770 869 839 896L852 866Q871 847 851 819L864 806Q907 846 901 916C925 1054 792 1115 739 1040Q716 1011 747 958Z';
  const banda='M542 799Q658 866 795 799L788 839Q747 867 682 874L687 904L644 911L634 872Q578 863 541 831Z';
  const clip1='M821 297L900 287L909 321L834 332Z',clip2='M842 345L920 337L932 371L852 379Z';
  // Reconstrucción de textura debajo de pequeñas piezas, con muestras de los dos bordes.
  function rellenar(ctx,d,vertical=false){
    const mask=lienzo();mask.fill(new Path2D(d));
    const m=mask.getImageData(0,0,N,N).data, data=ctx.getImageData(0,0,N,N), b=data.data;
    const pos=(x,y)=>4*(vertical?x*N+y:y*N+x);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      if(m[pos(x,y)+3]<128)continue;
      let l=x-1;while(x<N && m[pos(x,y)+3]>=128)x++;
      if(l<0||x>=N)continue;
      for(let j=l+1;j<x;j++){
        const k=(j-l)/(x-l),ruido=((j*327+y*179+j*y*73)%17-8)*.65;
        for(let h=0;h<3;h++)b[pos(j,y)+h]=b[pos(l,y)+h]*(1-k)+b[pos(x,y)+h]*k+ruido;
      }
    }
    ctx.putImageData(data,0,0);
  }
  const melena=copia(cabello);
  const trasera=copia(melena.canvas);
  trasera.globalCompositeOperation='destination-in';
  trasera.fill(new Path2D('M252 566L421 591L550 693L570 777L557 889L434 895L356 916L186 875Z M760 681L925 525L1091 562L1015 921L874 928L760 880Z'));
  const ext=copia(trasera.canvas);
  ext.drawImage(melena.canvas,926,559,49,68,913,458,89,116);
  ext.drawImage(melena.canvas,302,578,59,76,308,504,95,83);
  pieza('Melena trasera','Cabello',ext.canvas,todo,'siempre','fondo');
  pieza('Cuello y clavículas','Cuerpo',interiorBase,'M530 659L790 638L815 835L905 908L850 1000L800 1090L497 1090L391 892L510 858Z','siempre','cuerpo');
  const interiorC=copia(interiorBase);
  interiorC.globalCompositeOperation='destination-in';
  interiorC.fill(new Path2D(escote));
  const brazos='M0 898H344Q370 998 311 1150L306 1254H0Z M1254 907H956Q922 994 952 1155L950 1254H1254Z';
  pieza('Brazos','Cuerpo',interiorC.canvas,brazos,'siempre','cuerpo');
  pieza('Torso con camiseta interior','Cuerpo',interiorC.canvas,todo,'siempre','cuerpo',brazos);
  const izq='M0 889H222Q291 955 321 1141L312 1254H0Z',der='M1254 891H1061Q951 1031 944 1254H1254Z';
  const mangas='M0 1130L140 1137Q229 1154 314 1209L321 1254H0Z M944 1220Q1024 1162 1122 1150L1254 1146V1254H944Z';
  const ropa=copia(base);ropa.globalCompositeOperation='destination-in';ropa.fill(new Path2D(escote));
  pieza('Mangas a rayas','Ropa',ropa.canvas,mangas,'siempre','cuerpo');
  pieza('Camiseta rosa','Ropa',ropa.canvas,todo,'siempre','cuerpo',izq+der+mangas);
  pieza('Manga · izquierda del lienzo','Ropa',ropa.canvas,izq,'siempre','cuerpo',mangas);
  pieza('Manga · derecha del lienzo','Ropa',ropa.canvas,der,'siempre','cuerpo',mangas);
  const logo=copia(original), b=logo.getImageData(0,0,N,N);
  for(let y=1068;y<N;y++)for(let x=432;x<823;x++){
    const i=(y*N+x)*4;
    if(Math.abs(x-629)+Math.abs(y-1146)>31) b.data[i+3]=Math.max(0,Math.min(255,(173-b.data[i])*7));
  }
  logo.putImageData(b,0,0);
  pieza('Estampado de mariposa','Ropa',logo.canvas,'M447 1076L553 1075L652 1089L793 1071L821 1085L731 1153L746 1186L683 1246L643 1204L628 1230L608 1201L557 1240L513 1183L521 1147Z','siempre','cuerpo');
  pieza('Gargantilla lunar','Accesorios',original,banda,'siempre','rostro');
  const cejas=['M442 435Q453 379 530 377Q596 375 605 427Q492 382 442 435Z','M665 417Q673 354 757 348Q814 347 826 392Q780 343 665 417Z'];
  const ojos=['M425 443Q474 455 493 427Q558 403 605 476L607 492L466 511Z','M685 486Q700 403 772 397L859 394L854 426L794 488Z'];
  const labios='M575 614L658 599L752 590L758 604L707 656L660 666L619 650L576 627Z';
  const boca='M586 612L671 588L738 588L727 633L703 675L666 691L625 679L604 644Z';
  const nariz='M625 519L675 513L706 567L671 592L627 585L608 561Z';
  const cabezaLimpia=copia(base);
  const sinRasgos=[
    'M446 432Q467 367 566 384Q601 393 604 427L535 406L484 417Z',
    'M668 417Q673 354 750 350Q809 346 825 393Q780 347 668 417Z',
    'M441 448Q537 387 595 456L609 490L481 514Z',
    'M689 482Q710 390 809 401L848 408L813 468L764 491Z',labios,nariz,
    'M740 645H755V660H740Z'
  ];
  for(const d of sinRasgos)rellenar(cabezaLimpia,d,true);
  // Pecas y rubor se quitan juntos. El óvalo y las orejas permanecen detrás del flequillo.
  const rubor='M469 506L610 487L626 540L555 567L489 555Z M683 491L816 476L805 538L711 554Z';
  rellenar(cabezaLimpia,rubor,true);
  pieza('Óvalo y orejas','Rostro',cabezaLimpia.canvas,cabeza);
  pieza('Pecas y rubor','Rostro',base,rubor);
  pieza('Lunar','Rostro',base,'M740 645H755V660H740Z');
  pieza('Nariz','Rostro',base,nariz);
  pieza('Labios · reposo','Boca',base,labios,'silencio');
  const dientes='M614 621Q670 612 714 607L703 619Q667 634 624 626Z';
  const lengua='M626 650Q651 614 679 632Q696 624 705 645Q668 674 626 650Z';
  const interior='M602 621Q659 622 725 604Q664 711 602 621Z';
  pieza('Labios · voz','Boca',gesto,boca,'hablando','rostro',interior);
  pieza('Interior','Boca',gesto,interior,'hablando');
  pieza('Lengua','Boca',gesto,lengua,'hablando');
  pieza('Dientes','Boca',gesto,dientes,'hablando');
  for(const [i,lado] of ['derecho','izquierdo'].entries()){
    const [x,y]=i?[749,450]:[546,468];
    const circulo=(x,y,r)=>'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(r*2)+' 0a'+r+' '+r+' 0 1 0 -'+(r*2)+' 0Z';
    const iris=circulo(x,y,29), pupila=circulo(x,y,9), luz=circulo(x-5,y-6,3);
    const blanco=i?'M698 472Q744 422 804 438Q793 473 698 472Z':'M485 471Q549 439 595 485Q515 501 485 471Z';
    const fondo=copia(base);
    fondo.save();fondo.clip(new Path2D(blanco));fondo.fillStyle='#e7cec5';fondo.fill(new Path2D(iris));fondo.restore();
    pieza('Ceja · '+lado,'Cejas',base,cejas[i]);
    pieza('Esclerótica · '+lado,'Ojos',fondo.canvas,blanco,'abiertos');
    const disc=copia(base);disc.globalCompositeOperation='destination-in';disc.fill(new Path2D(blanco));
    pieza('Iris · '+lado,'Ojos',disc.canvas,iris,'abiertos','rostro',pupila);
    pieza('Pupila · '+lado,'Ojos',disc.canvas,pupila,'abiertos','rostro',luz);
    pieza('Brillo · '+lado,'Ojos',disc.canvas,luz,'abiertos');
    pieza('Pestañas · '+lado,'Ojos',base,ojos[i],'abiertos','rostro',blanco);
    const cerrado=i?'M681 485Q693 387 815 388L847 417L837 470L749 497Z':'M434 448Q530 388 604 434L616 497L476 516Z';
    pieza('Párpado · '+lado,'Ojos',gesto,cerrado,'cerrados');
  }
  // Limita el primer plano al cabello. Los tonos cálidos de las orejas y la piel
  // pertenecen a la placa de fondo, no a las piezas teñibles del pelo.
  const frontal=copia(melena.canvas), pix=frontal.getImageData(0,0,N,N);
  for(let y=250;y<1000;y++)for(let x=287;x<1000;x++){
    const i=(y*N+x)*4, a=pix.data;
    const cut=y<800 || (x>454 && x<860);
    if(cut && a[i+2]<a[i+1]-2) a[i+3]=0;
  }
  frontal.putImageData(pix,0,0);
  const mask='M0 0H1254V943L989 946Q969 984 936 976Q954 1017 897 1018Q880 1051 828 1044Q819 1080 871 1067Q834 1086 808 1055Q762 1052 803 1088Q736 1090 740 1048L764 1015Q735 1008 744 982Q755 1013 787 995L790 975Q757 963 753 935L742 949L728 925L740 863L782 854L741 823L759 795L753 683L810 631L819 592L780 598Q817 571 815 537L772 543Q821 528 825 484L832 429L819 384L752 304L781 394L732 327L704 306L670 390L690 314L670 359L644 407Q638 453 680 506Q629 471 586 353L583 386L555 313L510 431L493 373L460 426L459 480L468 511L509 546L481 539Q506 569 534 582L472 586L496 612L543 685L566 715L575 789L588 795L552 823L605 836L578 864L592 920L560 961L522 973Q519 1014 562 990Q558 1018 529 1022Q546 1072 498 1077Q441 1080 428 1053Q453 1068 459 1037L413 1022L420 1050Q370 1049 369 1000Q323 1018 309 980Q337 1004 360 978L298 942L0 940Z';
  const peloVisible=copia(frontal.canvas);
  peloVisible.globalCompositeOperation='destination-in';peloVisible.fill(new Path2D(mask));
  peloVisible.globalCompositeOperation='destination-out';
  // Orejas, accesorios y grafismos se dibujan aparte.
  const quitar=d=>peloVisible.fill(new Path2D(d));
  quitar('M304 479L382 480L406 505L413 559L448 590L461 604L422 607L357 553L303 499Z');
  quitar('M890 464Q995 427 1003 454L957 493L884 577L867 585L877 519Z');

  // Mantener la raíz y la silueta de cada oreja cubiertas por detrás.
  const peloListo=peloVisible.canvas;
  const secciones=[
    ['Mechón izquierdo del lienzo','M0 316L439 273L466 459L610 796V1100H0Z'],
    ['Mechón derecho del lienzo','M1254 332L857 273L816 487L709 786V1100H1254Z'],
    ['Flequillo','M410 300L612 189L865 278L889 432L671 516L433 489Z']
  ];
  const piezas=[];
  for(const [nombre,d] of secciones){
    const c=copia(peloListo);
    c.globalCompositeOperation='destination-in';c.fill(new Path2D(d));
    piezas.push([nombre,c.canvas]);
    peloVisible.fill(new Path2D(d));
  }
  pieza('Coronilla','Cabello',peloListo);
  for(const [nombre,img] of piezas) pieza(nombre,'Cabello',img);
  pieza('Pasador rosa','Accesorios',original,clip1);
  pieza('Pasador azul','Accesorios',original,clip2);
  pieza('Pendientes','Accesorios',original,aros);
  pieza('Auriculares','Accesorios',original,auriculares);
  return salida;
 },['base','expresion','fondo','interior','melena'].map(leer));
}finally{await browser.close()}
fs.mkdirSync(path.join(raiz,'png'),{recursive:true});
for(const n of ['reposo','habla','parpadeo','habla-parpadeo']) fs.copyFileSync(path.join(raiz,'arte','base.png'),path.join(raiz,'png',n+'.png'),fs.constants.COPYFILE_EXCL);
for(const c of capas) aplicar('iris','agregar-capa',{...c,procedencia:'Iris · Mi Mundo Nix. Diseño Y2K y reconstrucción con ImageGen, recorte Órbita.'});
aplicar('iris','mostrar-base',{visible:false});
aplicar('iris','guardar-conjunto',{nombre:'Mariposa original'});
// Consolida el estado inicial para la apertura sin vestuario y otras aplicaciones.
const {exportar}=await import('./captura.mjs');
const carpeta=await exportar('iris','inicial');
for(const n of ['reposo','habla','parpadeo','habla-parpadeo']) fs.copyFileSync(path.join(RAIZ,carpeta,n+'.png'),path.join(raiz,'png',n+'.png'));
console.log(capas.length,'capas preparadas');

