// Registro del dibujo original de Iris Mariposa, en coordenadas del lienzo de 1254 px.
// El compositor aplica escala, rotación, opacidad y orden de la pieza antes de llamarnos.
(()=>{
  const tonos={
    malva:['#692051','#c73978','#891f55'],
    cereza:['#7a2639','#df3247','#a10731'],
    cobre:['#944117','#ef743c','#9a341a']
  };
  const ojos={
    'pestanas-derecho':[516,466,0,false],
    'parpado-derecho':[525,465,0,true],
    'pestanas-izquierdo':[771,441,1,false],
    'parpado-izquierdo':[764,442.5,1,true]
  };
  const blanco=['M485 471Q549 439 595 485Q515 501 485 471Z','M698 472Q744 422 804 438Q793 473 698 472Z'];
  const bordes=['M425 443Q474 455 493 427Q558 403 605 476L607 492L466 511Z','M685 486Q700 403 772 397L859 394L854 426L794 488Z'];
  const cerrados=['M434 448Q530 388 604 434L616 497L476 516Z','M681 485Q693 387 815 388L847 417L837 470L749 497Z'];
  const linea=['M472 463Q544 430 595 485Q545 442 485 473Z','M698 472Q744 413 817 431L804 440Q744 425 698 472Z'];
  const pestanas=['M472 461Q526 478 592 481Q509 485 472 461','M699 472Q766 466 815 435Q764 478 699 472'];
  const pliegue=['M477 443Q528 411 573 447','M712 438Q746 400 799 411'];
  function difuminar(x,a,b,w,h,tono,fuerza){
    x.save();x.translate(a,b);x.scale(w,h);
    const g=x.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,tono);g.addColorStop(1,tono+'00');
    x.globalAlpha*=fuerza;x.fillStyle=g;x.fillRect(-1,-1,2,2);
    x.restore();
  }
  (globalThis.maquilladores??={}).iris=(x,id,m)=>{
    const [sombra,rubor,labial]=tonos[m.paleta];
    if(Object.hasOwn(ojos,id)){
      const [a,b,i,cerrado]=ojos[id];
      x.translate(-a,-b);
      x.clip(new Path2D((cerrado?cerrados[i]:bordes[i])+(cerrado?'':blanco[i])),'evenodd');
      x.save();
      x.globalAlpha*=1-m.delineado/100;
      const piel=x.createLinearGradient(0,b-53,0,b+45);
      piel.addColorStop(0,'#b9684c');piel.addColorStop(.47,'#d8835e');piel.addColorStop(1,'#d37b59');
      x.fillStyle=piel;x.fillRect(a-100,b-58,200,116);
      difuminar(x,i?770:510,b-15,88,36,'#762c25',.44);
      x.strokeStyle='#753728';x.lineWidth=2;x.stroke(new Path2D(pliegue[i]));
      x.fillStyle='#391c20';x.fill(new Path2D(cerrado?pestanas[i]:linea[i]));
      if(!cerrado){x.strokeStyle='#5a2a20';x.lineWidth=3.5;x.stroke(new Path2D(blanco[i]))}
      x.restore();
      const u=i?769:514, v=b-(cerrado?6:21);
      difuminar(x,u,v,83,34,sombra,.009*m.sombra);
      difuminar(x,u+(i?-28:28),v-3,43,10,'#ffd4bd',.004*m.sombra);
    }else if(id==='pecas-y-rubor'){
      x.translate(-642.5,-521.5);
      for(const [a,b] of [[546,530],[751,515]]){
        difuminar(x,a,b,88,43,m.rubor<25?'#df976c':rubor,Math.abs(m.rubor-25)*.008);
      }
    }else if(id==='labios-reposo'||id==='labios-voz'){
      const voz=id==='labios-voz';
      x.translate(voz?-662:-666.5,voz?-639.5:-628);
      const arriba=voz?'M605 624Q640 604 657 605Q676 596 725 606':'M599 624Q637 606 661 612Q681 603 715 611L739 603';
      const abajo=voz?'Q675 627 605 624M612 630Q664 693 718 617Q676 731 612 630':'Q667 620 599 624M600 627Q659 628 733 609Q666 678 600 627';
      x.save();
      x.clip(new Path2D(arriba+abajo));
      x.fillStyle=m.labios<35?'#d58a64':labial;
      x.globalAlpha*=m.labios<35?(35-m.labios)*.019:(m.labios-35)*.011;
      x.fillRect(580,580,180,116);
      x.restore();
      if(m.labios>35)difuminar(x,661,voz?672:637,26,4,'#ffd7cd',(m.labios-35)*.01);
    }
  };
})();
