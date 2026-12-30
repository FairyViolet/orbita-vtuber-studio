// Prepara PNG para importar por el editor o el MCP. Nunca escribe en personajes/.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {RAIZ} from './vestuario.mjs';
import {navegador} from './captura.mjs';
const pw=createRequire(import.meta.url)(process.env.ORBITA_PLAYWRIGHT||'playwright');
fs.mkdirSync(path.join(RAIZ,'renders'),{recursive:true});
const dest=fs.mkdtempSync(path.join(RAIZ,'renders','piezas-luna-'));
const foto=n=>'data:image/png;base64,'+fs.readFileSync(path.join(RAIZ,'personajes','iris-luna',n+'.png'),'base64');
const browser=await pw.chromium.launch({executablePath:navegador()});
try{
const capas=await (await browser.newPage()).evaluate(async urls=>{
 const N=1254;
 const [original,pelo,camisa,interior,gesto]=await Promise.all(urls.map(async src=>{
  const img=new Image();img.src=src;await img.decode();
  if(img.width!==N||img.height!==N)throw Error('Lienzo incompatible');
  return img;
 }));
 function lienzo(img,w=N,h=N){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d',{willReadFrequently:true});
  if(img)x.drawImage(img,0,0);
  return x;
 }
 const todo='M0 0H1254V1254H0Z';
 function pintar(x,img,d,modo='source-over'){
  x.save();x.clip(new Path2D(d));x.globalCompositeOperation=modo;x.drawImage(img,0,0);x.restore();
 }
 function quitar(x,d){
  x.save();x.globalCompositeOperation='destination-out';x.fill(new Path2D(d));x.restore();
 }
 const piezas=[];
 function pieza(nombre,grupo,img,d=todo,restar='',plano='rostro',estado='siempre',id=''){
  const c=lienzo();pintar(c,img,d);
  if(restar)quitar(c,restar);
  let x0=0,y0=0,x1=N,y1=N;
  if(!id){
   x0=y0=N;x1=y1=0;
   const a=c.getImageData(0,0,N,N).data;
   for(let i=3;i<a.length;i+=4)if(a[i]>5){
    const x=(i>>2)%N,y=Math.floor((i>>2)/N);
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
   }
   x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(N,x1+3);y1=Math.min(N,y1+3);
  }
  if(x0>=x1||y0>=y1)throw Error(nombre);
  const c2=lienzo(null,x1-x0,y1-y0);c2.drawImage(c.canvas,-x0,-y0);
  piezas.push({nombre,grupo,plano,estado,id,x:(x0+x1)/2,y:(y0+y1)/2,ancho:x1-x0,imagen:c2.canvas.toDataURL().split(',')[1]});
 }
 // La cara y el escote conservan el mismo registro que la camiseta. La prenda
 // interior y los brazos se quedan por dentro del contorno de las mangas.
 const cuello='M0 0H1254V772L812 797L851 880C868 949 784 1048 666 1044C538 1044 438 916 468 841L515 787H0Z';
 const piel=lienzo();
 piel.drawImage(interior,18,0,N-32,N);
 quitar(piel,'M0 0H1254V799L873 882L815 857L794 839L539 828L459 845L0 788Z');
 pintar(piel,camisa,cuello);
 // Párpados sin flequillo y pestañas en su propio estado.
 const zonaDer='M411 445L458 435Q530 427 581 472L582 504Q506 530 435 499Z';
 const zonaIzq='M631 490Q639 396 739 397L801 386L789 461Q726 493 631 490Z';
 const ojos=lienzo(camisa);
 // El interior del ojo sigue cubierto si se desplaza ligeramente un iris.
 const irisD='M510 458Q533 458 556 475Q553 488 532 489Q507 489 510 458Z';
 const irisI='M684 437Q705 424 730 426Q734 455 709 461Q687 464 684 437Z';
 for(const [d,x,y] of [[irisD,530,475],[irisI,707,446]]){
  const g=ojos.createRadialGradient(x-5,y+5,1,x,y,26);
  g.addColorStop(0,'#f5d6d0');g.addColorStop(.7,'#c5958b');g.addColorStop(1,'#6e3b37');
  ojos.fillStyle=g;ojos.fill(new Path2D(d));
 }
 // Eliminar los ojos abiertos del soporte. Reconstruir el párpado bajo las pestañas.
 const cerrado=lienzo(gesto);
 
 
 
 quitar(piel,'M395 443L451 445L462 489H398Z');
 pintar(piel,cerrado.canvas,zonaDer+zonaIzq);
 // Bajo el parpadeo queda la piel. La pestaña cerrada se puede ocultar.
 const fondo=lienzo(piel.canvas);
 function suavizar(d){
  const m=lienzo();m.fill(new Path2D(d));
  const a=m.getImageData(0,0,N,N).data,datos=fondo.getImageData(0,0,N,N),b=datos.data;
  const i=(x,y)=>4*(y*N+x);
  for(let x=420;x<800;x++)for(let y=370;y<527;y++){
   if(a[i(x,y)+3]<128)continue;
   const inicio=y-1;while(a[i(x,y)+3]>=128)y++;
   for(let j=inicio+1;j<y;j++)for(let k=0;k<3;k++){
    b[i(x,j)+k]=b[i(x,inicio)+k]+(b[i(x,y)+k]-b[i(x,inicio)+k])*(j-inicio)/(y-inicio);
   }
  }
  fondo.putImageData(datos,0,0);
 }
 suavizar('M464 464L538 461L576 477L573 496L467 511Z M645 464L704 444L758 423L779 417L776 446L716 481L646 482Z');
 pieza('Base','Cuerpo',fondo.canvas,todo,'','cuerpo','siempre','retrato-lunar');
 pieza('Párpados','Rostro',cerrado.canvas,zonaDer+zonaIzq,'','rostro','cerrados','parpados');
 // Ropa sobre la camiseta interior. La trama y el estampado se editan aparte.
 const prenda='M0 824H480C411 853 533 1034 678 1032C805 1032 895 878 837 863L882 831H1254V1254H0Z';
 const rayas='M132 1110Q189 1099 346 1163L352 1254H116Z M942 1220Q1026 1163 1127 1156L1132 1254H938Z';
 const mangaD='M0 852H222Q317 865 357 1110L347 1197H0Z';
 const mangaI='M1254 895L1067 963Q978 963 942 1222L1254 1222Z';
 const tela=lienzo();pintar(tela,camisa,prenda);
 pieza('Mangas a rayas','Ropa',tela.canvas,rayas,'','cuerpo');
 pieza('Camiseta rosa','Ropa',tela.canvas,todo,rayas+mangaD+mangaI,'cuerpo');
 pieza('Manga derecha','Ropa',tela.canvas,mangaD,rayas,'cuerpo');
 pieza('Manga izquierda','Ropa',tela.canvas,mangaI,rayas,'cuerpo');
 const logo=lienzo(original),datos=logo.getImageData(0,0,N,N),a=datos.data;
 for(let y=1057;y<N;y++)for(let x=430;x<850;x++){
  const i=4*(y*N+x);
  const estrella=Math.abs(x-651)+Math.abs(y-1140)<32;
  if(!estrella)a[i+3]=Math.min(255,Math.max(0,(177-a[i])*6));
 }
 logo.putImageData(datos,0,0);
 pieza('Mariposa','Ropa',logo.canvas,'M448 1058L538 1067L623 1077L673 1081L846 1085L811 1124L761 1162L757 1238L556 1234L514 1172L517 1141Z','','cuerpo');
 for(const [lado,zona,iris] of [['derecho',zonaDer,irisD],['izquierdo',zonaIzq,irisI]]){
  pieza('Ojo '+lado,'Rostro',ojos.canvas,zona,'','rostro','abiertos');
  pieza('Iris '+lado,'Ojos',camisa,iris,'','rostro','abiertos');
 }
 // Delimitar el pelo con huecos para las dos orejas, la cara y el cuello.
 const orejas='M324 485Q371 480 420 493Q452 564 460 593Q410 598 324 485Z M844 441Q923 410 977 418Q883 550 827 555Z';
 const cara='M452 426Q454 397 469 384Q468 410 489 435Q466 392 516 323Q516 379 550 415L539 365Q565 467 648 507Q614 477 606 431L627 449Q594 411 633 329L632 390Q663 353 658 286Q693 305 695 329L704 354L733 397Q712 350 714 315Q772 363 786 426Q796 476 759 501Q782 491 809 455Q794 532 743 542Q774 546 806 519Q777 586 748 596Q781 591 804 569C795 632 767 658 768 783Q770 823 794 841Q743 857 734 906L741 945Q783 989 817 985Q787 977 783 947Q811 979 826 977Q825 1012 766 1033L584 1046L505 1010Q553 1005 572 972Q557 988 515 972L516 947Q603 962 614 883Q609 845 582 823L615 813Q588 819 570 795Q599 773 573 696Q508 647 493 585L519 579Q487 589 468 532L499 541Q460 520 464 475Z';
 const fin='M0 867Q180 902 300 864Q291 895 352 919Q372 971 409 969Q377 1002 348 957Q369 999 406 991Q409 1032 467 1036Q442 1028 437 1006Q486 1045 540 998L812 986Q798 1028 773 1033Q800 1038 840 1018Q835 1048 787 1042Q819 1072 879 1054Q928 1044 942 998Q948 1033 909 1054Q956 1042 956 970Q985 986 1017 951Q1086 962 1106 1027L1254 1010V1254H0Z';
 const melena=lienzo(pelo);quitar(melena,orejas);quitar(melena,cara);quitar(melena,fin);
 // Cubrir con pelo adyacente las puntas de pestañas de la placa de pelo.
 melena.save();melena.clip(new Path2D('M421 447Q451 465 463 450L467 479Q443 478 421 447Z M773 402L792 394L781 418Z'));
 melena.drawImage(pelo,403,435,45,60,421,435,48,60);
 melena.drawImage(pelo,793,393,22,30,773,393,22,30);
 melena.restore();
 // Delante del pelo trasero quedan las orejas.
 const sombra=lienzo();
 sombra.drawImage(pelo,315,599,140,43,310,523,165,84);
 sombra.drawImage(pelo,820,583,128,62,824,487,120,102);
 pieza('Melena trasera','Cabello',sombra.canvas,'M343 528H426L462 602H363Z M831 497H927V569H831Z','','fondo');
 // Evitar que la piel del borde se tiña al cambiar el tono de la melena.
 const mechones=melena.getImageData(0,0,N,N),rgb=mechones.data;
 for(let y=280;y<1042;y++)for(let x=320;x<980;x++){
  const k=(y*N+x)*4;
  if(x<480||x>810)continue;
  if(rgb[k+1]>rgb[k+2]+4)rgb[k+3]*=Math.max(0,1-(rgb[k+1]-rgb[k+2]-4)/14);
 }
 melena.putImageData(mechones,0,0);
 const flequillo='M393 340Q524 186 594 172Q698 147 765 331L720 541L500 509L505 452L459 447L446 382Z';
 const centro='M401 360Q409 334 389 313Q354 251 295 248L267 0H971L997 262Q850 267 852 409L762 434L601 376Z';
 const izq='M739 235L920 115L1254 126V1172L679 1120L726 487Z';
 const frontal=lienzo(melena.canvas);quitar(frontal,flequillo);quitar(frontal,centro);
 pieza('Rizos derechos','Cabello',frontal.canvas,todo,izq);
 pieza('Rizos izquierdos','Cabello',frontal.canvas,izq);
 pieza('Coronilla','Cabello',melena.canvas,centro,flequillo);
 pieza('Flequillo','Cabello',melena.canvas,flequillo);
 // Accesorios originales. Los huecos interiores dejan ver los nuevos tintes.
 const rosa='M804 307Q802 300 809 298L873 281Q878 280 880 285L886 304Q887 310 882 312L818 328Q813 329 811 324Z';
 const azul='M825 350Q823 345 829 343L890 328Q896 327 898 332L904 352Q905 357 898 359L837 373Q832 374 830 369Z';
 const collar='M572 783Q665 839 775 793L785 831Q734 854 692 850L681 851Q662 854 672 874Q684 889 699 866Q700 890 680 889Q649 884 667 850Q605 837 559 817Z';
 const cascos='M405 864Q403 810 452 780L472 790Q438 814 439 853L452 879C516 792 657 974 582 1034C520 1083 408 1001 416 923Q405 895 405 864Z M755 936Q806 860 881 909Q916 851 870 825L889 813Q935 844 925 905L917 942C930 1040 824 1124 752 1050Q727 1008 755 936Z';
 const aroD='M376 553Q391 529 399 543L398 549Q381 554 396 564L398 570Q382 571 376 553Z M410 566Q420 550 425 563Q409 576 426 581L422 589Q405 587 410 566Z M440 587L449 578L455 588Q440 607 457 598L459 614L469 643L448 683L429 643L447 611Q437 604 440 587Z';
 const aroI='M918 469L925 462Q945 480 934 488L922 490L921 485Q937 482 918 469Z M889 510L886 504L892 499Q911 508 904 522L893 526L889 521Q903 520 889 510Z M850 535Q855 523 865 533L868 566L886 607L865 652L841 607L858 567Z';
 pieza('Gargantilla lunar','Accesorios',original,collar,'','frente');
 pieza('Auriculares','Accesorios',original,cascos,'','frente');
 pieza('Pasador rosa','Accesorios',original,rosa,'M838 301L866 294L869 302L841 309Z','frente');
 pieza('Pasador azul','Accesorios',original,azul,'M858 346L884 340L887 349L860 355Z','frente');
 pieza('Pendientes derechos','Accesorios',original,aroD,'M449 619L460 643L448 668L437 643Z','frente');
 pieza('Pendientes izquierdos','Accesorios',original,aroI,'M863 577L878 606L865 637L850 606Z','frente');
 return piezas;
},['png/reposo','arte/limpia','arte/camiseta','arte/interior','arte/cerrado'].map(foto));
const lista=capas.map(({imagen,...p},i)=>{
 const f=path.join(dest,i+'.png');
 fs.writeFileSync(f,Buffer.from(imagen,'base64'));
 return {...p,archivo:path.relative(RAIZ,f).split(path.sep).join('/')};
});
fs.writeFileSync(path.join(dest,'lista.json'),JSON.stringify(lista,null,2));
console.log(path.relative(RAIZ,dest));
}finally{await browser.close()}

