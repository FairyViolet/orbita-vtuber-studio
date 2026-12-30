// Puente con OBS por su WebSocket (protocolo 5). Solo habla con este equipo y solo actúa cuando Iris pulsa un botón.
// La contraseña se usa para conectar y no se guarda ni se escribe en ningún sitio.
import {createHash} from 'node:crypto';

export const FUENTE = 'Órbita';
let ws = null, espera = new Map(), n = 0, version = '';
const sha = t => createHash('sha256').update(t).digest('base64');
export const respuesta = (clave, {salt, challenge}) => sha(sha(clave + salt) + challenge);

function cerrar() { const w = ws; ws = null; for (const p of espera.values()) p.mal(new Error('Se cortó la conexión con OBS.')); espera.clear(); try { w?.close(); } catch {} }
function conectar({puerto = 4455, clave = ''}) {
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) throw new Error('El puerto debe ser un número entre 1 y 65535.');
  cerrar();
  return new Promise((ok, mal) => {
    const w = new WebSocket(`ws://127.0.0.1:${puerto}`);
    const fallo = t => { clearTimeout(reloj); try { w.close(); } catch {} mal(new Error(t)); };
    const reloj = setTimeout(() => fallo('OBS no respondió. Comprueba el puerto.'), 5000);
    w.onerror = () => fallo('No encuentro OBS. Ábrelo y activa Herramientas → Ajustes del servidor WebSocket → Habilitar.');
    w.onclose = e => { if (ws === w) cerrar(); else fallo(e.code === 4009 ? 'La contraseña de OBS no es correcta.' : 'OBS cerró la conexión.'); };
    w.onmessage = ({data}) => {
      let m; try { m = JSON.parse(data); } catch { return; }
      if (m.op === 0) {
        version = m.d.obsStudioVersion ?? '';
        if (m.d.authentication && !clave) return fallo('OBS pide contraseña. Está en Herramientas → Ajustes del servidor WebSocket → Mostrar información de conexión.');
        w.send(JSON.stringify({op: 1, d: {rpcVersion: 1, eventSubscriptions: 0, ...(m.d.authentication && {authentication: respuesta(clave, m.d.authentication)})}}));
      }
      if (m.op === 2) { clearTimeout(reloj); ws = w; ok(); }
      if (m.op === 7) {
        const p = espera.get(m.d.requestId); if (!p) return;
        espera.delete(m.d.requestId);
        const s = m.d.requestStatus;
        s.result ? p.ok(m.d.responseData ?? {}) : p.mal(Object.assign(new Error('OBS: ' + (s.comment ?? 'no pudo hacerlo') + '.'), {codigo: s.code}));
      }
    };
  });
}
function pedir(requestType, requestData = {}) {
  if (!ws) return Promise.reject(new Error('Conecta primero con OBS.'));
  return new Promise((ok, mal) => {
    const requestId = String(++n), reloj = setTimeout(() => { espera.delete(requestId); mal(new Error('OBS tardó demasiado en responder.')); }, 8000);
    const fin = f => v => { clearTimeout(reloj); f(v); };
    espera.set(requestId, {ok: fin(ok), mal: fin(mal)});
    ws.send(JSON.stringify({op: 6, d: {requestType, requestId, requestData}}));
  });
}
export async function estadoObs() {
  if (!ws) return {conectado: false};
  const [{scenes, currentProgramSceneName}, {inputs}] = await Promise.all([pedir('GetSceneList'), pedir('GetInputList')]);
  return {conectado: true, version, escena: currentProgramSceneName, escenas: scenes.map(s => s.sceneName).reverse(), fuente: inputs.some(i => i.inputName === FUENTE)};
}
// Crea la fuente en la escena actual o, si ya existe, actualiza su dirección sin mover lo que Iris haya colocado.
async function instalar(url) {
  const {currentProgramSceneName: sceneName} = await pedir('GetSceneList');
  const {baseWidth: width, baseHeight: height} = await pedir('GetVideoSettings');
  const previa = (await pedir('GetInputList')).inputs.find(i => i.inputName === FUENTE);
  if (previa && previa.inputKind !== 'browser_source') throw new Error(`Ya tienes en OBS otra fuente llamada «${FUENTE}». Cámbiale el nombre y vuelve a probar.`);
  if (!previa) await pedir('CreateInput', {sceneName, inputName: FUENTE, inputKind: 'browser_source', inputSettings: {url, width, height, css: '', shutdown: false, restart_when_active: false}, sceneItemEnabled: true});
  else {
    await pedir('SetInputSettings', {inputName: FUENTE, inputSettings: {url}, overlay: true});
    try { await pedir('GetSceneItemId', {sceneName, sourceName: FUENTE}); }
    catch (e) { if (e.codigo !== 600) throw e; await pedir('CreateSceneItem', {sceneName, sourceName: FUENTE}); }
    await pedir('PressInputPropertiesButton', {inputName: FUENTE, propertyName: 'refreshnocache'});
  }
}
export async function obs(d, url) {
  if (d.op === 'conectar') await conectar({puerto: d.puerto, clave: String(d.clave ?? '')});
  else if (d.op === 'desconectar') cerrar();
  else if (d.op === 'instalar') await instalar(url);
  else if (d.op === 'escena') await pedir('SetCurrentProgramScene', {sceneName: String(d.escena)});
  else throw new Error('Orden desconocida.');
  return estadoObs();
}
