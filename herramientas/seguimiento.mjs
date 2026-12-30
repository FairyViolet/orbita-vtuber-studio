// Seguimiento facial con la app iFacialMocap del iPhone (UDP 49983). Apagado hasta que Iris lo activa.
// Solo llegan números de gestos, nunca imagen ni audio, y solo se aceptan del teléfono indicado.
import dgram from 'node:dgram';
import {isIPv4} from 'node:net';
import {emitirCara} from './mando.mjs';

const PUERTO = Number(process.env.ORBITA_CARA_PUERTO ?? 49983);
const SALUDO = 'iFacialMocap_sahuasouryya9218sauhuiayeta91555dy3719|sendDataVersion=v2';
const LOCAL = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
let activo = null;

// Cuadro: «gesto&valor|…|=head#x,y,z,…|rightEye#…|leftEye#…|». La versión antigua separa con guion.
export function leerCuadro(texto) {
  const [gestos, cabeza = ''] = texto.split('='), v = {};
  for (const g of gestos.split('|')) { const m = /^(\w+)[&-](-?[\d.]+)$/.exec(g.trim()); if (m) v[m[1]] = Number(m[2]); }
  const h = /(?:^|\|)head#([-\d.eE+]+),([-\d.eE+]+),([-\d.eE+]+)/.exec(cabeza)?.slice(1).map(Number);
  if (!h?.every(Number.isFinite) || !Number.isFinite(v.jawOpen)) return null;
  return {x: h[0], y: h[1], z: h[2], boca: v.jawOpen, ojos: ((v.eyeBlink_L ?? 0) + (v.eyeBlink_R ?? 0)) / 2};
}
export function pararCara() {
  if (!activo) return;
  clearInterval(activo.reloj); try { activo.s.close(); } catch {} activo = null; emitirCara(null);
}
export const estadoCara = () => ({activo: !!activo, recibiendo: !!activo && Date.now() - activo.visto < 1000, ip: activo?.ip ?? ''});
export async function cara({op, ip}) {
  if (op === 'parar') { pararCara(); return estadoCara(); }
  if (op === 'centrar') { if (activo) activo.centro = null; return estadoCara(); }
  if (op !== 'activar') throw new Error('Orden desconocida.');
  if (!isIPv4(String(ip)) || !LOCAL.test(ip)) throw new Error('Escribe la dirección del iPhone en tu wifi, por ejemplo 192.168.1.20. Aparece en iFacialMocap.');
  pararCara();
  const s = dgram.createSocket('udp4'), yo = {s, ip, visto: 0, enviado: 0, centro: null, boca: false, ojos: false};
  await new Promise((ok, mal) => {
    s.once('error', e => mal(new Error(e.code === 'EADDRINUSE' ? 'Otro programa ya recibe los datos del iPhone. Ciérralo y vuelve a probar.' : e.message)));
    s.bind(ip.startsWith('127.') ? {address: '127.0.0.1', port: PUERTO} : {port: PUERTO}, ok);
  });
  s.on('error', pararCara);
  s.on('message', (b, de) => {
    if (de.address !== ip) return;
    const c = leerCuadro(b.toString('utf8')); if (!c) return;
    const ahora = yo.visto = Date.now();
    // La primera postura es «mirar al frente».
    yo.centro ??= c;
    if (ahora - yo.enviado < 30) return;
    yo.enviado = ahora;
    // Dos umbrales evitan que la boca o los ojos tiemblen en el límite.
    yo.boca = c.boca > (yo.boca ? 9 : 16); yo.ojos = c.ojos > (yo.ojos ? 38 : 58);
    emitirCara({giro: c.y - yo.centro.y, inclinacion: c.x - yo.centro.x, ladeo: c.z - yo.centro.z, boca: yo.boca, ojos: yo.ojos});
  });
  const llamar = () => {
    if (Date.now() - yo.visto < 1000) return;
    if (yo.visto && !yo.perdido) emitirCara(null);
    yo.perdido = true;
    const destino = Number(process.env.ORBITA_CARA_DESTINO ?? 49983); s.send(SALUDO, destino, ip, () => {});
  };
  yo.reloj = setInterval(() => { if (Date.now() - yo.visto < 1000) yo.perdido = false; llamar(); }, 1000);
  activo = yo; llamar();
  return estadoCara();
}
