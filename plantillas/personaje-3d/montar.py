"""Monta el personaje: ejecuta las piezas en orden, lo une al esqueleto, lo exporta y lo compara con tu dibujo.
node herramientas/esculpir.mjs plantillas/personaje-3d --salida entrada/ejemplo.glb [--arte entrada/frente.png] [--solo 02,03] [--sin-foto]"""
import importlib.util
import json
import math
import os
import sys

import bpy

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
sys.dont_write_bytecode = True
import base as b  # noqa: E402

a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
op = lambda n, d=None: a[a.index(n) + 1] if n in a else d
PIEZAS = os.path.abspath(op("--carpeta", AQUI))
SALIDA = os.path.abspath(op("--salida", os.path.join(os.getcwd(), "personaje.glb")))
SOLO = [x for x in (op("--solo", "") or "").split(",") if x]

bpy.ops.wm.read_factory_settings(use_empty=True)
ficha = json.load(open(os.path.join(PIEZAS, "ficha.json"), encoding="utf-8"))
b.ESTADO["colores"] = ficha["colores"]
for f in sorted(os.listdir(os.path.join(PIEZAS, "piezas"))):
    # Los huesos y la cabeza siempre hacen falta: las demás piezas se apoyan en ellos.
    if not f.endswith(".py") or (SOLO and f[:2] not in ("00", "01", *SOLO)):
        continue
    e = importlib.util.spec_from_file_location("pieza_" + f[:2], os.path.join(PIEZAS, "piezas", f))
    m = importlib.util.module_from_spec(e)
    e.loader.exec_module(m)
    m.crear(b)
    caras = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
    print(f"PIEZA {f}: {caras} caras en total")
    if caras > 400000:
        raise SystemExit(f"{f} ha creado demasiadas caras. Revisa sus bucles: ponles un límite.")

esqueleto = b.crear_esqueleto()
bpy.ops.export_scene.gltf(filepath=SALIDA, export_format="GLB", export_yup=True, export_skins=True, export_morph=True, export_animations=False, export_apply=False, export_all_influences=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.splitext(SALIDA)[0] + ".blend", compress=True)
print("MODELO", SALIDA)
if "--sin-foto" in a:
    raise SystemExit(0)

# ── Fotos de revisión: frente, tres cuartos, perfil y espalda ──
import numpy as np  # noqa: E402

LADO = 640
s = bpy.context.scene
s.render.engine = "CYCLES"
s.cycles.samples, s.cycles.use_denoising = 12, False
s.render.film_transparent = True
s.render.resolution_x = s.render.resolution_y = LADO
s.view_settings.view_transform = "Standard"
s.world = bpy.data.worlds.new("m")
if not s.world.node_tree:
    s.world.use_nodes = True
s.world.node_tree.nodes["Background"].inputs[0].default_value = (.75, .72, .82, 1)
sol = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
sol.data.energy, sol.data.angle, sol.rotation_euler = 2.4, .3, (math.radians(52), 0, math.radians(-28))
s.collection.objects.link(sol)
cam = bpy.data.objects.new("camara", bpy.data.cameras.new("camara"))
cam.data.type = "ORTHO"
s.collection.objects.link(cam)
s.camera = cam
puntos = [o.matrix_world @ v.co for o in bpy.data.objects if o.type == "MESH" for v in o.data.vertices]
bajo, alto = min(p.z for p in puntos), max(p.z for p in puntos)
cam.data.ortho_scale = max(alto - bajo, 2 * max(abs(p.x) for p in puntos)) * 1.06


def foto(grados):
    g = math.radians(grados)
    cam.location = (math.sin(g) * 6, -math.cos(g) * 6, (alto + bajo) / 2)
    cam.rotation_euler = (math.pi / 2, 0, g)
    s.render.filepath = SALIDA + ".tmp.png"
    bpy.ops.render.render(write_still=True)
    r = leer(s.render.filepath)
    os.remove(s.render.filepath)
    return r


def leer(ruta):
    i = bpy.data.images.load(ruta, check_existing=False)
    w, h = i.size
    d = np.empty(w * h * 4, np.float32)
    i.pixels.foreach_get(d)
    bpy.data.images.remove(i)
    return d.reshape(h, w, 4)


def guardar(d, ruta):
    h, w = d.shape[:2]
    i = bpy.data.images.new("hoja", w, h, alpha=True)
    i.pixels.foreach_set(np.ascontiguousarray(d, np.float32).ravel())
    i.filepath_raw, i.file_format = ruta, "PNG"
    i.save()
    bpy.data.images.remove(i)


def sobre(d, fondo=(.96, .93, .89)):
    k = d[..., 3:4]
    return np.concatenate([d[..., :3] * k + np.array(fondo, np.float32) * (1 - k), np.ones_like(k)], -1)


vistas = [foto(g) for g in (0, 45, 90, 180)]
guardar(np.concatenate([sobre(v) for v in vistas], 1), os.path.splitext(SALIDA)[0] + "-vistas.png")
print("VISTAS", os.path.splitext(SALIDA)[0] + "-vistas.png")

# ── Comparación con el dibujo: silueta magenta (dibujo) y cian (modelo) ──
arte = op("--arte")
if arte:
    d = leer(os.path.abspath(arte))
    # Si no trae transparencia, el fondo liso se reconoce por el color de las esquinas.
    if d[..., 3].min() > .9:
        esquinas = np.median(np.stack([d[2, 2], d[2, -3], d[-3, 2], d[-3, -3]]), 0)
        liso = np.abs(d[..., :3] - esquinas[:3]).max(-1) <= .09
        # Solo es fondo lo que toca el borde: así el blanco de los ojos o de un volante no se confunde con él.
        alto_, ancho_ = liso.shape
        libre, pila = liso.ravel().tolist(), []
        fondo = bytearray(alto_ * ancho_)
        for i in [*range(ancho_), *range((alto_ - 1) * ancho_, alto_ * ancho_), *range(0, alto_ * ancho_, ancho_), *range(ancho_ - 1, alto_ * ancho_, ancho_)]:
            if libre[i] and not fondo[i]:
                fondo[i] = 1
                pila.append(i)
        while pila:
            i = pila.pop()
            for k in (i - 1 if i % ancho_ else -1, i + 1 if (i + 1) % ancho_ else -1, i - ancho_, i + ancho_):
                if 0 <= k < len(libre) and libre[k] and not fondo[k]:
                    fondo[k] = 1
                    pila.append(k)
        d[..., 3] = 1 - np.frombuffer(bytes(fondo), np.uint8).reshape(alto_, ancho_).astype(np.float32)

    def encajar(q, lado=900):
        m = q[..., 3] > .5
        f, c = np.where(m.any(1))[0], np.where(m.any(0))[0]
        if not len(f):
            raise SystemExit("No distingo al personaje en el dibujo. Usa un fondo liso o transparente.")
        r = q[f[0]:f[-1] + 1, c[0]:c[-1] + 1]
        k = min((lado * .94) / r.shape[0], (lado * .94) / r.shape[1])
        h, w = int(r.shape[0] * k), int(r.shape[1] * k)
        r = r[(np.arange(h) / k).astype(int)][:, (np.arange(w) / k).astype(int)]
        s_ = np.zeros((lado, lado, 4), np.float32)
        y, x = int(lado * .03), (lado - w) // 2
        s_[y:y + h, x:x + w] = r
        return s_

    def borde(m):
        q = m.copy()
        for e in (1, -1):
            for g in (0, 1):
                q &= np.roll(m, e * 2, g)
        return m & ~q

    d, r = encajar(d), encajar(vistas[0])
    md, mr = d[..., 3] > .5, r[..., 3] > .5
    superpuesto = sobre(r) * .45 + .55
    superpuesto[borde(md)] = (.92, .05, .55, 1)
    superpuesto[borde(mr)] = (0, .65, .85, 1)
    guardar(np.concatenate([sobre(d), sobre(r), superpuesto], 1), os.path.splitext(SALIDA)[0] + "-comparacion.png")
    n = md.shape[0]
    print("COMPARACION", os.path.splitext(SALIDA)[0] + "-comparacion.png")
    print(f"PARECIDO de silueta: {100 * (md & mr).sum() / max(1, (md | mr).sum()):.0f} %")
    for t, (y0, y1) in {"cabeza": (.68, 1), "torso": (.42, .68), "piernas": (0, .42)}.items():
        z = slice(int(n * y0), int(n * y1))
        print(f"  {t}: {100 * (md[z] & mr[z]).sum() / max(1, (md[z] | mr[z]).sum()):.0f} %")
