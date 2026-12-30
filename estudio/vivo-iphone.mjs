// Cara del iPhone en el modo Vivo. Convierte los gestos del teléfono en los valores del personaje
// con el mismo traductor que usa LangCore (estudio/vivo/cara-iphone.mjs): cabeza, torso, mirada, párpados, cejas, boca, mejillas y lengua.
import {IPhoneVtsTracker} from './vivo/cara-iphone.mjs';
const xyz=([x,y,z])=>({x,y,z});
export class CaraIphone{
  constructor(){this.olvidar()}
  olvidar(){this.t=new IPhoneVtsTracker();this.desde=0;this.centrado=false;this.tecla=0}
  // «fino» es el detalle que manda el servidor. Devuelve el botón pulsado en el teléfono, una sola vez por pulsación.
  recibir(fino){
    const ahora=performance.now();
    if(!fino){this.t.latestPacket=null;this.tecla=0;if(!this.centrado) this.desde=0;return 0}
    this.t.latestPacket={timestamp:0,hotkey:-1,faceFound:true,rotation:xyz(fino.giro),position:xyz(fino.lugar),eyeLeft:xyz(fino.ojoI),eyeRight:xyz(fino.ojoD),blendShapes:fino.gestos};
    this.t.lastPacketMs=ahora;this.t.status={...this.t.status,connected:true,receiving:true};
    this.desde||=ahora;
    const nueva=fino.tecla!==this.tecla?fino.tecla:0;this.tecla=fino.tecla;return nueva;
  }
  centrar(){this.t.calibrateNeutral();this.centrado=true}
  // Valores para este instante, o null si no hay cara.
  leer(fuerza=1,espejo=true){
    const r=this.t.step({mode:'iphone',mirror:espejo,smoothing:.35,headSensitivity:1.05*fuerza,eyeSensitivity:1,mouthSensitivity:fuerza}).params;
    // Medio segundo después de aparecer, esa posición pasa a ser «de frente». La boca y la mirada no se tocan: quizá ya estabas hablando.
    if(r && !this.centrado && performance.now()-this.desde>500){
      this.centrar();
      for(const k in this.t.calibration) if(k==='jawOpen' || /^(eye|bsGaze)/.test(k)) this.t.calibration[k]=0;
    }
    // Acercarse a la cámara agranda al personaje: se modera para que el pelo no toque el borde del lienzo.
    return r && {...r,ParamBodyPosZ:r.ParamBodyPosZ*.35};
  }
}
