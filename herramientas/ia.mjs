// Envía lo que escribes en el estudio a Claude Code o Codex, con la sesión que ya tienes iniciada en el equipo.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import {spawn} from 'node:child_process';
import {RAIZ} from './vestuario.mjs';

const WIN = process.platform === 'win32';
function buscar(nombre) {
  if (process.env['ORBITA_' + nombre.toUpperCase()]) return process.env['ORBITA_' + nombre.toUpperCase()];
  const dirs = [...(process.env.PATH ?? process.env.Path ?? '').split(path.delimiter), path.join(os.homedir(), '.local', 'bin'), WIN && process.env.APPDATA && path.join(process.env.APPDATA, 'npm')].filter(Boolean);
  for (const ext of WIN ? ['.exe', '.cmd'] : ['']) for (const d of dirs) { const f = path.join(d, nombre + ext); if (fs.existsSync(f)) return f; }
  return null;
}
export const disponibles = () => ({claude: !!buscar('claude'), codex: !!buscar('codex')});

const mcp = path.join(RAIZ, 'herramientas', 'orbita-mcp.mjs');
const ARGS = {
  // Solo las herramientas de Órbita: sin terminal, sin archivos y sin otros conectores.
  claude: () => ['-p', '--output-format', 'stream-json', '--verbose', '--strict-mcp-config', '--mcp-config', 'herramientas/orbita-claude.json', '--tools', '', '--allowedTools', 'mcp__orbita'],
  codex: () => ['exec', '--json', '--skip-git-repo-check', '--ephemeral', '--sandbox', 'read-only',
    '-c', `mcp_servers.orbita.command='${process.execPath}'`, '-c', `mcp_servers.orbita.args=['${mcp}']`,
    '-c', 'mcp_servers.orbita.default_tools_approval_mode=approve', '-c', 'mcp_servers.orbita.tool_timeout_sec=90', '-'],
};
function interpretar(motor, e) {
  if (motor === 'claude') {
    if (e.type === 'assistant') return (e.message?.content ?? []).flatMap(c => c.type === 'tool_use' ? [{paso: c.name.replace('mcp__orbita__', '')}] : c.type === 'text' && c.text.trim() ? [{texto: c.text}] : []);
    if (e.type === 'result' && e.is_error) return [{error: e.result || (e.errors ?? []).join(' ') || 'Claude no pudo terminar.'}];
  } else {
    if (e.type === 'item.started' && e.item?.type === 'mcp_tool_call') return [{paso: e.item.tool}];
    if (e.type === 'item.completed' && e.item?.type === 'agent_message') return [{texto: e.item.text}];
    if (e.type === 'turn.failed') return [{error: e.error?.message ?? 'Codex no pudo terminar.'}];
  }
  return [];
}
let activo = null;
export function parar() {
  if (!activo) return false;
  activo.cancelado = true;
  if (WIN) spawn('taskkill', ['/pid', String(activo.p.pid), '/T', '/F'], {stdio: 'ignore', windowsHide: true}); else activo.p.kill();
  return true;
}
export function pedir({motor, mensaje, personaje, anteriores = []}, avisar) {
  if (!Object.hasOwn(ARGS, motor)) throw new Error('Elige Claude o Codex.');
  if (!String(mensaje ?? '').trim()) throw new Error('Escribe qué quieres cambiar.');
  if (activo) throw new Error('Ya hay un cambio en marcha. Espera o pulsa Parar.');
  const exe = buscar(motor);
  if (!exe) throw new Error(`No encuentro ${motor} en este equipo.`);
  const contexto = anteriores.slice(-6).map(m => `${m.de === 'ia' ? 'Tú' : 'Usuario'}: ${String(m.texto).slice(0, 1500)}`).join('\n');
  const orden = `Eres la persona encargada del vestuario en Órbita, un estudio VTuber. Personaje activo: ${personaje}.
Haz el cambio con las herramientas de orbita. Empieza con ver_vestuario. Si hay piezas, usa ajustar_capa o ajustar_grupo para el pelo, rasgos, ropa y accesorios. Para dibujos nuevos usa agregar_capa o agregar_prenda con un SVG siguiendo su guía. Si el vestuario tiene «modelo», es un personaje 3D: usa ajustar_pieza_3d, ajustar_luz_3d y los accesorios 3D. Comprueba cada cambio visual con ver_personaje y corrige lo que se vea mal.
Si piden que el personaje hable, gesticule o reaccione en directo, usa actuar; eso no cambia su ropa ni sus capas.
No uses otras herramientas ni modifiques archivos del proyecto. Responde en español, en una o dos frases sencillas, con lo que cambió.
${contexto ? '\nConversación anterior:\n' + contexto + '\n' : ''}\nPetición:\n${mensaje}\n`;
  const args = ARGS[motor](), porCmd = /\.cmd$/i.test(exe);
  const p = porCmd ? spawn(`"${exe}"`, args.map(a => /^[\w.\/-]+$/.test(a) ? a : `"${a}"`), {cwd: RAIZ, shell: true, windowsHide: true}) : spawn(exe, args, {cwd: RAIZ, windowsHide: true});
  const yo = activo = {p, cancelado: false};
  return new Promise(ok => {
    let ruido = '', error = null, terminado = false;
    const fin = r => { if (terminado) return; terminado = true; if (activo === yo) activo = null; ok(r); };
    p.on('error', e => fin({error: e.message}));
    p.stderr.on('data', d => { ruido = (ruido + d).slice(-1500); });
    p.stdin.on('error', () => {}); p.stdin.end(orden);
    readline.createInterface({input: p.stdout}).on('line', l => {
      let e; try { e = JSON.parse(l); } catch { ruido = (ruido + l + '\n').slice(-1500); return; }
      for (const a of interpretar(motor, e)) a.error ? error = a.error : avisar(a);
    });
    p.on('close', codigo => fin(yo.cancelado ? {error: 'Detenido. Lo que ya cambió se puede deshacer.'} : error || codigo ? {error: error ?? `${motor} terminó con un error. ${ruido.trim()}`} : {}));
  });
}
