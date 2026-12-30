// Seguimiento facial con el iPhone. Apagado hasta que Iris lo activa. Entiende dos aplicaciones:
//   vts    VTube Studio, opción «3rd Party PC Clients» (el PC pide los datos al puerto UDP 21412 del teléfono)
//   ifacial iFacialMocap (UDP 49983)
// Solo llegan números de gestos, nunca imagen ni audio, y solo se aceptan del teléfono indicado.
import dgram from 'node:dgram';
import {isIPv4} from 'node:net';
import {emitirCara} from './mando.mjs';

const E = process.env, LOCAL = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
const SALUDO = 'iFacialMocap_sahuasouryya9218sauhuiayeta91555dy3719|sendDataVersion=v2';
const LADOS = ['eyeBlink', 'eyeLookDown', 'eyeLookIn', 'eyeLookOut', 'eyeLookUp', 'eyeSquint', 'eyeWide', 'mouthSmile', 'mouthFrown', 'mouthDimple', 'mouthStretch', 'mouthPress', 'mouthLowerDown', 'mouthUpperUp', 'browDown', 'browOuterUp', 'cheekSquint', 'noseSneer', 'jaw', 'mouth'];
// Los 52 gestos que mide el iPhone. Lo que no esté aquí se descarta.
export const GESTOS_IPHONE = new Set([...LADOS.flatMap(g => [g + 'Left', g + 'Right']), 'jawForward', 'jawOpen', 'mouthClose', 'mouthFunnel', 'mouthPucker', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'browInnerUp', 'cheekPuff', 'tongueOut']);
const num = v => typeof v === 'number' && Number.isFinite(v), redondo = v => Math.round(v * 1000) / 1000;
const trio = o => [o?.x, o?.y, o?.z].map(v => num(v) ? redondo(v) : 0);

// Los dos lectores devuelven lo mismo: {cara, giro:[x,y,z], lugar:[x,y,z], ojoI, ojoD, gestos, tecla}, con el convenio de VTube Studio:
// giro x>0 hacia la derecha de la pantalla, y>0 hacia abajo, z<0 ladeo a la derecha; gestos de 0 a 1 con los lados vistos como en un espejo.
export function leerVts(texto) {
  let d; try { d = JSON.parse(texto); } catch { return null; }
  if (!Array.isArray(d?.BlendShapes) || typeof d.FaceFound !== 'boolean') return null;
  const gestos = {};
  for (const g of d.BlendShapes.slice(0, 80)) {
    const k = typeof g?.k === 'string' ? g.k[0]?.toLowerCase() + g.k.slice(1) : '';
    if (GESTOS_IPHONE.has(k) && num(g.v)) gestos[k] = redondo(Math.min(1, Math.max(0, g.v)));
  }
  if (d.FaceFound && (!num(gestos.jawOpen) || ![d.Rotation?.x, d.Rotation?.y, d.Rotation?.z].every(num))) return null;
  return {cara: d.FaceFound, giro: trio(d.Rotation), lugar: trio(d.Position), ojoI: trio(d.EyeLeft), ojoD: trio(d.EyeRight), gestos, tecla: d.Hotkey >= 1 && d.Hotkey <= 8 ? Math.trunc(d.Hotkey) : 0};
}
// iFacialMocap: «gesto&valor|…|=head#x,y,z,px,py,pz|rightEye#…|leftEye#…|», de 0 a 100. La versión antigua separa con guion.
export function leerCuadro(texto) {
  const [lista, cabeza = ''] = texto.split('='), gestos = {};
  for (const g of lista.split('|')) {
    const m = /^(\w+)[&-](-?[\d.]+)$/.exec(g.trim()); if (!m) continue;
    // iFacialMocap nombra los lados desde la persona; aquí se usan como en un espejo.
    const k = m[1].replace(/(_L|Left)$/, '·R').replace(/(_R|Right)$/, 'Left').replace('·R', 'Right'), v = Number(m[2]);
    if (GESTOS_IPHONE.has(k) && num(v)) gestos[k] = redondo(Math.min(1, Math.max(0, v / 100)));
  }
  const h = /(?:^|\|)head#([-\d.eE+,]+)/.exec(cabeza)?.[1].split(',').map(Number) ?? [];
  if (h.length < 3 || !h.slice(0, 6).every(Number.isFinite) || !num(gestos.jawOpen)) return null;
  // La posición llega en metros. La mirada se toma de los gestos: el signo de rightEye y leftEye no está documentado.
  const [x, y, z, px = 0, py = 0, pz = 0] = h;
  return {cara: true, giro: trio({x: y, y: x, z: -z}), lugar: trio({x: px * 100, y: py * 100, z: -pz * 100}), ojoI: [0, 0, 0], ojoD: [0, 0, 0], gestos, tecla: 0};
}
const APPS = {
  vts: {nombre: 'VTube Studio', leer: leerVts, puerto: Number(E.ORBITA_VTS_PUERTO ?? 11125), destino: Number(E.ORBITA_VTS_DESTINO ?? 21412), siempre: true,
    saludo: puerto => JSON.stringify({messageType: 'iOSTrackingDataRequest', time: 3, sentBy: 'Orbita', ports: [puerto]})},
  ifacial: {nombre: 'iFacialMocap', leer: leerCuadro, puerto: Number(E.ORBITA_CARA_PUERTO ?? 49983), destino: Number(E.ORBITA_CARA_DESTINO ?? 49983), saludo: () => SALUDO},
};
let activo = null;

export function pararCara() {
  if (!activo) return;
  clearInterval(activo.reloj); try { activo.s.close(); } catch {} activo = null; emitirCara(null);
}
const fresco = yo => Date.now() - yo.visto < 1000;
export const estadoCara = () => ({activo: !!activo, recibiendo: !!activo && fresco(activo), cara: !!activo?.cara && fresco(activo), ritmo: activo && fresco(activo) ? activo.ritmo : 0, app: activo?.app ?? '', ip: activo?.ip ?? ''});

function abrir(ip, puerto) {
  const s = dgram.createSocket('udp4');
  return new Promise((ok, mal) => { s.once('error', mal); s.bind(ip.startsWith('127.') ? {address: '127.0.0.1', port: puerto} : {port: puerto}, () => { s.removeAllListeners('error'); ok(s); }); });
}
let turno = 0;
export async function cara({op, ip, app = 'vts'}) {
  if (op === 'parar') { turno++; pararCara(); return estadoCara(); }
  if (op === 'centrar') { if (activo) activo.centro = null; return estadoCara(); }
  if (op !== 'activar') throw new Error('Orden desconocida.');
  if (!Object.hasOwn(APPS, app)) throw new Error('Elige VTube Studio o iFacialMocap.');
  const a = APPS[app], mio = ++turno;
  if (!isIPv4(String(ip)) || !LOCAL.test(ip)) throw new Error(`Escribe la dirección del iPhone en tu wifi, por ejemplo 192.168.1.20. Aparece en ${a.nombre}.`);
  pararCara();
  // VTube Studio envía al puerto que se le pida, así que si el habitual está ocupado sirve cualquier otro.
  const s = await abrir(ip, a.puerto).catch(e => {
    if (e.code === 'EADDRINUSE' && app === 'vts') return abrir(ip, 0);
    throw new Error(e.code === 'EADDRINUSE' ? 'Otro programa ya recibe los datos del iPhone. Ciérralo y vuelve a probar.' : e.message);
  });
  if (mio !== turno) { s.close(); return estadoCara(); }
  const yo = {s, ip, app, visto: 0, enviado: 0, centro: null, boca: false, ojos: false, cara: false, cuenta: 0, ritmo: 0, perdido: false};
  // Windows avisa así cuando el teléfono aún no escucha. No es motivo para dejar de buscarlo.
  s.on('error', e => { if (e.code !== 'ECONNRESET' && activo === yo) pararCara(); });
  s.on('message', (b, de) => {
    if (activo !== yo || de.address !== ip || b.length > 16384) return;
    const c = a.leer(b.toString('utf8')); if (!c) return;
    const ahora = yo.visto = Date.now(), antes = yo.cara;
    yo.cuenta++; yo.perdido = false; yo.cara = c.cara;
    // El teléfono sigue ahí, pero no ve a nadie: el personaje vuelve al reposo.
    if (!c.cara) { if (antes) emitirCara(null); return; }
    // La primera postura es «mirar al frente».
    yo.centro ??= c.giro;
    if (ahora - yo.enviado < 14 && !c.tecla) return;
    yo.enviado = ahora;
    // Dos umbrales evitan que la boca o los ojos tiemblen en el límite. Son para el modo PNG, que solo tiene cuatro dibujos.
    const g = c.gestos, ojos = ((g.eyeBlinkLeft ?? 0) + (g.eyeBlinkRight ?? 0)) / 2;
    yo.boca = g.jawOpen > (yo.boca ? .09 : .16); yo.ojos = ojos > (yo.ojos ? .38 : .58);
    const giros = c.giro.map((v, i) => redondo(((v - yo.centro[i] + 540) % 360 + 360) % 360 - 180));
    emitirCara({giro: giros[0], inclinacion: giros[1], ladeo: -giros[2], boca: yo.boca, ojos: yo.ojos}, {giro: c.giro, lugar: c.lugar, ojoI: c.ojoI, ojoD: c.ojoD, gestos: g, tecla: c.tecla});
  });
  const llamar = () => {
    const llega = fresco(yo);
    if (!llega && yo.visto && !yo.perdido) { yo.perdido = true; yo.cara = false; emitirCara(null); }
    if (!llega || a.siempre) s.send(a.saludo(s.address().port), a.destino, ip, () => {});
  };
  yo.reloj = setInterval(() => { yo.ritmo = yo.cuenta; yo.cuenta = 0; llamar(); }, 1000);
  activo = yo; llamar();
  return estadoCara();
}
