// Modo Vivo dentro de OBS. El estudio manda los valores de voz, gestos y cámara; el dibujo se hace aquí, con fondo transparente.
import {faltaPara} from './vivo-armado.mjs';
import {Actor, firmar, montarCuerpo} from './vivo-cuerpo.mjs';
const actor=new Actor(), actuales={};
let cuerpo=null, firma='', montando=false, recibidos=null, hora=0, fallo='';
canal.addEventListener('vivo',e=>{recibidos=JSON.parse(e.data);hora=performance.now()});
async function montar(v,id,f){
  montando=true;
  try{
    const nuevo=await montarCuerpo(id,v,cuadros[0]?.width,cuadros[0]?.height);
    cuerpo?.soltar();cuerpo=nuevo;firma=f;
    // El lienzo se muestra tal cual: copiarlo a otro gastaría gráfica mientras se juega.
    nuevo.tela.className='';
    const caja=document.getElementById('actor');
    nuevo.medir=()=>{const k=Math.min(caja.clientWidth/nuevo.w,caja.clientHeight/nuevo.h), w=Math.round(nuevo.w*k), h=Math.round(nuevo.h*k), z=caja.style.transform && caja.style.transform!=='none'?new DOMMatrix(caja.style.transform).a:1;
      // Con Medio o Busto la caja se agranda: el lienzo se pinta ya a ese tamaño para que no salga borroso.
      Object.assign(nuevo.tela.style,{width:w*z+'px',height:h*z+'px',left:Math.round((caja.clientWidth-w*z)/2)+'px',bottom:0,transform:z===1?'':`scale(${1/z})`,transformOrigin:'50% 100%'})};
    nuevo.tela.id='vivo';caja.append(nuevo.tela);
  }catch(e){console.error(e);fallo=f}
  montando=false;
}
function quitar(){cuerpo?.soltar();cuerpo=null;firma=''}
let revisado=0, clave='';
globalThis.salidaViva={pintar(t,dt,oculto){
  if(oculto){if(cuerpo) cuerpo.tela.hidden=true;return false}
  if(!estado.vivo || !vest || faltaPara(vest).length){if(cuerpo && !estado.vivo) quitar();else if(cuerpo) cuerpo.tela.hidden=true;return false}
  if(revisado!==vest){revisado=vest;clave=firmar(personaje,vest)}
  if(clave!==firma && clave!==fallo && !montando) montar(vest,personaje,clave);
  if(!cuerpo || !firma.startsWith('["'+personaje+'"')){if(cuerpo) cuerpo.tela.hidden=true;return false}
  // Sin noticias del estudio, el personaje respira por su cuenta con la boca cerrada.
  const frescos=recibidos && performance.now()-hora<700, meta=frescos?recibidos:actor.calcular(t,dt,{boca:[0,null]}), k=1-Math.exp(-(frescos?32:6)*dt);
  for(const p in meta) actuales[p]=(actuales[p] ?? meta[p])+(meta[p]-(actuales[p] ?? meta[p]))*k;
  cuerpo.tela.hidden=false;cuerpo.sincronizar(vest,cuadroActual());cuerpo.pintar(actuales,dt,t);
  return true;
}};
