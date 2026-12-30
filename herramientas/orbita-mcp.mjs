// Conexión directa para Claude, Codex y otras IA compatibles con MCP. Se comunica por entrada y salida estándar.
// Las IA solo pueden usar las acciones de esta lista: no borran dibujos ni tocan el arte original.
import readline from 'node:readline';
import {ZONAS, PLANOS, GRUPOS, ESTADOS, personajes, leer, aplicar, leerDibujo, PROYECTO} from './vestuario.mjs';
import {ver, exportar} from './captura.mjs';
import {EXPRESIONES, GESTOS} from './mando.mjs';

const texto = (description, extra) => ({type: 'string', description, ...extra});
const num = description => ({type: 'number', description});
const personaje = texto('Identificador del personaje, por ejemplo luma.');
const prenda = texto('Identificador de la prenda, tal como aparece en ver_vestuario.');
const zona = texto('Dónde va: ' + Object.entries(ZONAS).map(([k, v]) => `${k} = ${v}`).join('; ') + '.', {enum: Object.keys(ZONAS)});
const color = {tono: num('Giro de color en grados, de -360 a 360. 0 = original.'), saturacion: num('0 = gris, 1 = original, hasta 4.'), brillo: num('1 = original, de 0 a 3.')};
const sitio = {x: num('Centro horizontal en píxeles del lienzo.'), y: num('Centro vertical en píxeles del lienzo.'), ancho: num('Ancho en píxeles del lienzo.'), giro: num('Grados.'), opacidad: num('De 0 a 1.')};
const dibujo = {
  svg: texto('Documento SVG completo. Dibuja en coordenadas del lienzo y recorta el viewBox a la prenda, por ejemplo viewBox="400 420 460 200": así queda colocada sola. Sin scripts ni enlaces externos.'),
  archivo: texto('Ruta de un PNG transparente o SVG dentro del proyecto, normalmente en entrada/.'),
  procedencia: texto('Quién o qué lo creó y con qué permiso.'),
};
const GUIA = `Lienzo de Luma: 1254 x 1254. Referencias: centro x=631; ojos en (531,523) y (728,523); boca (631,675); barbilla y=780; cuello x 541-721, y 735-850; hombros y≈930; borde inferior y=1254; diadema de auriculares, y=70 en el centro; cascos en (277,540) y (980,540).
El pelo cae por delante de torso y cuello. La ropa de torso debe tapar los hombros (x 118-1144 en el borde inferior) y dejar libre el cuello.
Estilo: contorno #1a0c22 de 5 a 7 px, color plano con una sombra dura y pocos brillos. Paleta: tinta #17132F, violeta #8543C5, turquesa #38DFDA, oro #FFCC65. Evita el verde croma #00FF00. No tapes ojos ni boca.`;

// El MCP corre aparte del estudio: busca la Órbita abierta de esta misma carpeta y le pasa la orden.
async function enEstudio(ruta, dato) {
  const primero = Number(process.env.ORBITA_PUERTO ?? 4321), puertos = Array.from({length: Math.max(1, 4342 - primero)}, (_, i) => primero + i);
  const vivos = await Promise.all(puertos.map(p => fetch(`http://127.0.0.1:${p}/api/estado`, {signal: AbortSignal.timeout(1500)}).then(r => r.json()).then(j => j.orbita && j.proyecto === PROYECTO ? p : 0).catch(() => 0)));
  const puerto = vivos.find(Boolean);
  if (!puerto) throw new Error('Órbita no está abierta. Pide a la persona que abra Abrir editor.cmd.');
  const r = await fetch(`http://127.0.0.1:${puerto}${ruta}`, {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Orbita': '1'}, body: JSON.stringify(dato)}), j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
}
const capa=texto('Identificador de la pieza en vestuario.piezas.');
const datosCapa={nombre:texto('Nombre de la capa'),grupo:texto('Familia',{enum:GRUPOS}),plano:texto('Posición respecto a la ropa',{enum:PLANOS}),estado:texto('Cuándo mostrarla',{enum:ESTADOS}),visible:{type:'boolean'},...sitio,...color};
const H = [
  {name:'agregar_capa',description:'Añade una pieza PNG o SVG al dibujo, por encima de las demás de su plano.',props:{personaje,...datosCapa,...dibujo},req:['personaje','nombre'],op:'agregar-capa'},
  {name:'ajustar_capa',description:'Cambia la capa. Paso +1 la adelanta, -1 la envía atrás.',props:{personaje,capa,...datosCapa,paso:{type:'integer',enum:[-1,1]}},req:['personaje','capa'],op:'ajustar-capa'},
  {name:'sustituir_capa',description:'Cambia el dibujo de una capa conservando su posición.',props:{personaje,capa,...dibujo},req:['personaje','capa'],op:'sustituir-capa'},
  {name:'ajustar_grupo',description:'Aplica visibilidad o tono a todas las piezas de un grupo.',props:{personaje,grupo:datosCapa.grupo,visible:{type:'boolean'},...color},req:['personaje','grupo'],op:'ajustar-grupo'},
  {name: 'ver_vestuario', lee: true, description: 'Lista personajes, prendas, lo que lleva puesto, conjuntos y colores. Incluye la guía de dibujo. Empieza por aquí.', props: {personaje}, req: [],
    fn: a => { const id = a.personaje ?? personajes()[0]; return {personajes: personajes(), personaje: id, vestuario: leer(id), guia: id==='luma'?GUIA:id==='iris'?'Iris 1254 × 1254. Ojos en (546,469) y (750,452), boca (663,625). Cambia las piezas con ajustar_capa o ajustar_grupo.':'Revisa las proporciones con ver_personaje antes de editar.'}; }},
  {name: 'ver_personaje', lee: true, description: 'Devuelve una imagen del personaje tal como se ve ahora. Úsala después de cada cambio visual para comprobar el resultado.', req: ['personaje'],
    props: {personaje, estado: texto('Un estado grande, o todos para ver los cuatro juntos.', {enum: ['todos', 'reposo', 'habla', 'parpadeo', 'habla-parpadeo']}), fondo: texto('Color de fondo de la prueba.', {enum: ['claro', 'oscuro']})},
    fn: async a => { const r = await ver(a.personaje, {estado: a.estado ?? 'reposo', fondo: a.fondo}); return {imagen: r.jpg, fallos: r.fallos}; }},
  {name: 'leer_prenda', lee: true, description: 'Devuelve los datos de una prenda y su código SVG si lo tiene, para poder modificarlo.', props: {personaje, prenda}, req: ['personaje', 'prenda'], fn: a => leerDibujo(a.personaje, a.prenda)},
  {name: 'agregar_prenda', description: 'Crea una prenda o accesorio y se lo pone al personaje. Indica svg o archivo.', req: ['personaje', 'nombre', 'zona'],
    props: {personaje, nombre: texto('Nombre visible.'), zona, ...dibujo, ...sitio, ...color, encima: {type: 'boolean', description: 'En torso, true superpone en vez de sustituir la ropa actual.'}}, op: 'agregar'},
  {name: 'redibujar_prenda', description: 'Sustituye el dibujo de una prenda. Guarda la versión anterior.', props: {personaje, prenda, ...dibujo}, req: ['personaje', 'prenda'], op: 'redibujar'},
  {name: 'ajustar_prenda', description: 'Cambia posición, tamaño, giro, color, zona o nombre de una prenda.', props: {personaje, prenda, nombre: texto('Nombre visible.'), zona, ...sitio, ...color}, req: ['personaje', 'prenda'], op: 'ajustar'},
  {name: 'vestir', description: 'Pone o quita prendas del vestuario. Una prenda de torso sustituye a la anterior.', req: ['personaje'],
    props: {personaje, poner: {type: 'array', items: {type: 'string'}}, quitar: {type: 'array', items: {type: 'string'}}},
    fn: a => { for (const p of a.quitar ?? []) aplicar(a.personaje, 'quitar', {prenda: p}); for (const p of a.poner ?? []) aplicar(a.personaje, 'poner', {prenda: p}); return {puesto: leer(a.personaje).puesto}; }},
  {name: 'cambiar_aspecto', description: 'Cambia el color del pelo o de los ojos sin tocar el arte original.', props: {personaje, parte: texto('Parte con color editable.', {enum: ['pelo', 'ojos']}), ...color}, req: ['personaje', 'parte'], op: 'aspecto'},
  {name: 'guardar_conjunto', description: 'Guarda lo que lleva puesto con un nombre.', props: {personaje, nombre: texto('Nombre visible del conjunto.')}, req: ['personaje', 'nombre'], op: 'guardar-conjunto'},
  {name: 'usar_conjunto', description: 'Viste al personaje con un conjunto guardado.', props: {personaje, conjunto: texto('Identificador del conjunto.')}, req: ['personaje', 'conjunto'], op: 'usar-conjunto'},
  {name: 'exportar_conjunto', description: 'Crea los cuatro PNG del aspecto actual en personajes/<id>/exportados/<nombre>/ para veadotube u otra aplicación.', props: {personaje, nombre: texto('Nombre de la carpeta.')}, req: ['personaje', 'nombre'], fn: async a => ({carpeta: await exportar(a.personaje, a.nombre)})},
  {name: 'actuar', description: 'Mueve en directo al personaje abierto en Órbita, con el modo Vivo encendido: cambia su cara, hace un gesto o dice una frase moviendo la boca. No cambia la ropa ni ningún archivo. La expresión se queda puesta hasta que pidas otra.', req: [],
    props: {expresion: texto('Cara que se queda puesta.', {enum: EXPRESIONES}), gesto: texto('Movimiento breve. abrir-brazos y bailar lucen con personajes de cuerpo entero.', {enum: GESTOS}), frase: texto('Frase para decir, hasta 400 caracteres. Puede oírse en el directo.'), callar: {type: 'boolean', description: 'Corta la frase actual.'}}, fn: a => enEstudio('/api/actuar', a)},
  {name: 'deshacer', description: 'Vuelve al vestuario anterior al último cambio.', props: {personaje}, req: ['personaje'], op: 'deshacer'},
];

async function llamar(nombre, a) {
  const h = H.find(x => x.name === nombre);
  if (!h) throw new Error(`Herramienta desconocida: ${nombre}`);
  for (const r of h.req) if (a[r] === undefined) throw new Error(`Falta el dato "${r}".`);
  let r;
  if (h.fn) r = await h.fn(a);
  else {
    const {personaje: id, ...resto} = a, {vestuario, ...dato} = aplicar(id, h.op, resto);
    r = {hecho: true, ...dato, puesto: vestuario.puesto, ...((a.prenda ?? dato.prenda) && {datos: vestuario.prendas[a.prenda ?? dato.prenda]}), siguiente: 'Comprueba el resultado con ver_personaje.'};
  }
  if (r.imagen) return [{type: 'image', data: r.imagen.toString('base64'), mimeType: 'image/jpeg'}, {type: 'text', text: r.fallos.length ? 'No se pudieron cargar: ' + r.fallos.join(', ') + '. Si es un SVG, revisa que esté bien formado.' : 'Sin errores de carga.'}];
  return [{type: 'text', text: JSON.stringify(r, null, 1)}];
}

const enviar = m => process.stdout.write(JSON.stringify({jsonrpc: '2.0', ...m}) + '\n');
let cola = Promise.resolve();
readline.createInterface({input: process.stdin}).on('line', linea => {
  if (!linea.trim()) return;
  let m; try { m = JSON.parse(linea); } catch { return enviar({id: null, error: {code: -32700, message: 'JSON no válido'}}); }
  if (m.id === undefined || !m.method) return;
  const responder = result => enviar({id: m.id, result});
  if (m.method === 'initialize') return responder({protocolVersion: m.params?.protocolVersion ?? '2025-06-18', capabilities: {tools: {}}, serverInfo: {name: 'orbita', version: '1.0.0'},
    instructions: 'Edita personajes VTuber de Órbita. Empieza con ver_vestuario, cambia y comprueba con ver_personaje. El estudio abierto se actualiza solo. Todo cambio se puede deshacer.'});
  if (m.method === 'ping') return responder({});
  if (m.method === 'tools/list') return responder({tools: H.map(h => ({name: h.name, description: h.description, inputSchema: {type: 'object', properties: h.props, required: h.req, additionalProperties: false}, annotations: {readOnlyHint: !!h.lee, destructiveHint: false, openWorldHint: false}}))});
  if (m.method === 'tools/call') {
    // De una en una, para que los cambios conserven su orden.
    cola = cola.then(() => llamar(m.params?.name, m.params?.arguments ?? {})).then(content => responder({content}), e => responder({content: [{type: 'text', text: 'Error: ' + e.message}], isError: true}));
    return;
  }
  enviar({id: m.id, error: {code: -32601, message: 'Método no disponible'}});
});
