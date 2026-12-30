"""Herramientas para esculpir un personaje con código en Blender. Cada pieza las recibe como «b».
Medidas en metros. El personaje mira hacia -Y, los pies están en z=0 y su lado izquierdo es +X."""
import math
import bpy
from mathutils import Vector

ESTADO = {"huesos": {}, "cara": None, "colores": {}}
seno, coseno, PI = math.sin, math.cos, math.pi


def suave(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ── Colores ──
def material(nombre, color=None, rugosidad=.75, metal=0, brilla=0):
    """Un material por zona que quieras poder recolorear en Órbita. El color sale de ficha.json si no lo indicas."""
    if nombre in bpy.data.materials:
        return bpy.data.materials[nombre]
    color = color or ESTADO["colores"].get(nombre)
    if not color:
        raise ValueError(f"Falta el color «{nombre}» en ficha.json")
    lineal = [((int(color[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(color[i:i + 2], 16) > 10 else int(color[i:i + 2], 16) / 3294.6 for i in (1, 3, 5)]
    m = bpy.data.materials.new(nombre)
    if not m.node_tree:
        m.use_nodes = True
    m.diffuse_color = (*lineal, 1)
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*lineal, 1)
    p.inputs["Roughness"].default_value = rugosidad
    p.inputs["Metallic"].default_value = metal
    if brilla:
        p.inputs["Emission Color"].default_value = (*lineal, 1)
        p.inputs["Emission Strength"].default_value = brilla
    return m


# ── Formas ──
def malla(nombre, vertices, caras, color, liso=True):
    d = bpy.data.meshes.new(nombre)
    d.from_pydata([tuple(v) for v in vertices], [], caras)
    d.validate()
    d.update()
    o = bpy.data.objects.new(nombre, d)
    bpy.context.collection.objects.link(o)
    d.materials.append(material(color))
    d.shade_smooth() if liso else d.shade_flat()
    return o


def girar(perfil, lados, punto):
    """Vértices y caras de una superficie de revolución. punto(radio, altura, ángulo) devuelve la posición."""
    n, v, c = len(perfil), [], []
    for r, z in perfil:
        v += [punto(r, z, 2 * PI * i / lados) for i in range(lados)]
    for j in range(n - 1):
        for i in range(lados):
            k = (i + 1) % lados
            c.append((j * lados + i, j * lados + k, (j + 1) * lados + k, (j + 1) * lados + i))
    return v, c


def torno(nombre, perfil, color, lados=40, centro=(0, 0), aplastar=.8, onda=None, tapar=False):
    """Vestidos, botas, cuellos. perfil = [(radio, altura), …] de abajo arriba. onda(ángulo, altura) suma radio: volantes."""
    def punto(r, z, a):
        r += onda(a, z) if onda else 0
        return centro[0] + r * coseno(a), centro[1] + r * seno(a) * aplastar, z
    v, c = girar(perfil, lados, punto)
    if tapar:
        c += [tuple(reversed(range(lados))), tuple(range((len(perfil) - 1) * lados, len(perfil) * lados))]
    return malla(nombre, v, c, color)


def esfera(nombre, centro, radios, color, seg=32, deformar=None):
    v, c = [], []
    anillos = seg // 2
    for j in range(anillos + 1):
        t = PI * j / anillos
        for i in range(seg):
            a = 2 * PI * i / seg
            p = Vector((radios[0] * seno(t) * coseno(a), radios[1] * seno(t) * seno(a), -radios[2] * coseno(t)))
            if deformar:
                p = Vector(deformar(p))
            v.append(p + Vector(centro))
    for j in range(anillos):
        for i in range(seg):
            k = (i + 1) % seg
            c.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
    o = malla(nombre, v, c, color)
    soldar(o)
    return o


def curva(puntos, pasos):
    """Curva suave que pasa por todos los puntos (Catmull-Rom)."""
    p = [Vector(q) for q in puntos]
    p = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]
    r = []
    for i in range(1, len(p) - 2):
        for s in range(pasos):
            t = s / pasos
            r.append(.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return [*r, p[-2]]


def tubo(nombre, puntos, radios, color, lados=16, pasos=6, plano=1.0, frente=(0, -1, 0)):
    """Brazos, piernas y mechones. radios = uno por punto. plano < 1 aplasta la sección: así un mechón parece cinta y no manguera."""
    eje = curva(puntos, pasos)
    n, v, c = len(eje), [], []
    for j, p in enumerate(eje):
        d = (eje[min(j + 1, n - 1)] - eje[max(j - 1, 0)]).normalized()
        u = d.cross(Vector(frente))
        u = u.normalized() if u.length > .01 else Vector((1, 0, 0))
        w = d.cross(u).normalized()
        q = j / (n - 1) * (len(radios) - 1)
        i = min(int(q), len(radios) - 2)
        r = radios[i] + (radios[i + 1] - radios[i]) * suave(0, 1, q - i)
        v += [p + u * r * coseno(2 * PI * k / lados) + w * r * plano * seno(2 * PI * k / lados) for k in range(lados)]
    for j in range(n - 1):
        for i in range(lados):
            k = (i + 1) % lados
            c.append((j * lados + i, j * lados + k, (j + 1) * lados + k, (j + 1) * lados + i))
    c += [tuple(reversed(range(lados))), tuple(range((n - 1) * lados, n * lados))]
    return malla(nombre, v, c, color)


def placa(nombre, contorno, color, centro=(0, 0, 0), grosor=.01, bisel=.002):
    """Cruces, hebillas y lunas: un contorno (x, z) con grosor, mirando al frente."""
    n = len(contorno)
    v = [Vector((x, y, z)) + Vector(centro) for y in (-grosor / 2, grosor / 2) for x, z in contorno]
    c = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]
    o = malla(nombre, v, c, color, liso=False)
    if bisel:
        m = o.modifiers.new("bisel", "BEVEL")
        m.width, m.segments = bisel, 2
        aplicar(o)
    normales(o)
    return o


def cruz(alto, brazo=.62, ancho=.22):
    a, w, z = alto / 2, alto * ancho / 2, alto * .14
    b = alto * brazo / 2
    return [(-w, -a), (w, -a), (w, z - w), (b, z - w), (b, z + w), (w, z + w), (w, a), (-w, a), (-w, z + w), (-b, z + w), (-b, z - w), (-w, z - w)]


def lazo(nombre, centro, tam, color, nudo=None):
    """Lazo con dos lóbulos, nudo y dos colas."""
    x, y, z = centro
    partes = []
    for s in (-1, 1):
        def lobulo(p, s=s):
            k = abs(p.x) / (tam * .5)
            fuera = suave(-1, .7, s * p.x / (tam * .5))
            return p.x + s * tam * .5, p.y * (.5 + .5 * k), p.z * (.30 + .95 * fuera) + tam * .05 * fuera
        partes.append(esfera(nombre, centro, (tam * .5, tam * .16, tam * .36), color, 20, lobulo))
        partes.append(tubo(nombre, [(x, y, z), (x + s * tam * .28, y - tam * .05, z - tam * .5), (x + s * tam * .42, y, z - tam * .95)], [tam * .07, tam * .15, tam * .19], color, 10, 5, .22))
    partes.append(esfera(nombre, (x, y - tam * .06, z), (tam * .15, tam * .15, tam * .17), nudo or color, 14))
    return unir(nombre, partes)


# ── Cara ──
def cabeza(nombre, centro, radios, color, barbilla=.36, seg=56):
    """Cabeza estilizada. Guarda su superficie para que ojos y boca se apoyen encima con parche()."""
    def taper(z):
        return 1 - barbilla * suave(0, 1, -z / radios[2]) ** 1.4
    ESTADO["cara"] = (Vector(centro), radios, taper)
    return esfera(nombre, centro, radios, color, seg, lambda p: (p.x * taper(p.z), p.y * (1 - .1 * suave(0, 1, -p.z / radios[2])), p.z))


def en_cara(x, z, capa=0):
    """Punto de la piel en (x, z). capa separa los dibujos para que no parpadeen unos sobre otros."""
    c, r, taper = ESTADO["cara"]
    dx, dz = x - c.x, z - c.z
    q = 1 - (dx / (r[0] * taper(dz))) ** 2 - (dz / r[2]) ** 2
    y = c.y - r[1] * (1 - .1 * suave(0, 1, -dz / r[2])) * math.sqrt(max(.02, q))
    return Vector((x, y - .0012 - capa * .0016, z))


def parche(nombre, contorno, color, capa=0, anillos=5, centro=None):
    """Dibujo plano pegado a la cara: blanco del ojo, iris, ceja, boca. contorno = [(x, z), …] en sentido antihorario visto de frente."""
    cx, cz = centro or (sum(p[0] for p in contorno) / len(contorno), sum(p[1] for p in contorno) / len(contorno))
    n = len(contorno)
    v, c = [en_cara(cx, cz, capa)], []
    for j in range(1, anillos + 1):
        v += [en_cara(cx + (x - cx) * j / anillos, cz + (z - cz) * j / anillos, capa) for x, z in contorno]
    for i in range(n):
        k = (i + 1) % n
        c.append((0, 1 + i, 1 + k))
        for j in range(anillos - 1):
            c.append((1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + k, 1 + j * n + k))
    o = malla(nombre, v, c, color)
    capas = o.data.attributes.new("capa", "FLOAT", "POINT")
    for d in capas.data:
        d.value = capa
    return o


def elipse(cx, cz, rx, rz, n=28, forma=None):
    r = []
    for i in range(n):
        a = 2 * PI * i / n
        x, z = rx * coseno(a), rz * seno(a)
        r.append((cx + x, cz + (forma(x / rx, z / rz) * rz if forma else z)))
    return r


def forma(o, nombre, mover):
    """Forma de cara (shape key). mover(vértice, capa) devuelve la nueva posición (x, y, z), o (x, z) para que siga pegada a la cara."""
    if not o.data.shape_keys:
        o.shape_key_add(name="Basis")
    k = o.shape_key_add(name=nombre, from_mix=False)
    k.value = 0
    capas = o.data.attributes.get("capa")
    alturas = [d.value for d in capas.data] if capas else [0] * len(o.data.vertices)
    for i, v in enumerate(o.data.vertices):
        p = mover(v.co.copy(), alturas[i])
        k.data[i].co = en_cara(p[0], p[1], alturas[i]) if len(p) == 2 else p


# ── Retoques de malla ──
def activar(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def aplicar(o):
    activar(o)
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def soldar(o, distancia=1e-5):
    import bmesh
    m = bmesh.new()
    m.from_mesh(o.data)
    bmesh.ops.remove_doubles(m, verts=m.verts, dist=distancia)
    m.to_mesh(o.data)
    m.free()


def normales(o):
    import bmesh
    m = bmesh.new()
    m.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(m, faces=m.faces)
    m.to_mesh(o.data)
    m.free()


def grosor(o, medida):
    """Da espesor a una tela, para que se vea por dentro."""
    m = o.modifiers.new("grosor", "SOLIDIFY")
    m.thickness, m.offset = medida, 1
    aplicar(o)
    return o


def pintar(o, color, donde):
    """Cambia el material de las caras cuyo centro cumple donde(x, y, z): rayas, puntas, puños."""
    o.data.materials.append(material(color))
    n = len(o.data.materials) - 1
    for c in o.data.polygons:
        if donde(*c.center):
            c.material_index = n
    return o


def unir(nombre, partes):
    activar(partes[0])
    for p in partes[1:]:
        p.select_set(True)
    if len(partes) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = nombre
    return o


def espejo(crear):
    """Crea la pieza en los dos lados: crear(lado, s) con lado «I» (s=1) y «D» (s=-1)."""
    return [crear(l, s) for l, s in (("I", 1), ("D", -1))]


# ── Huesos ──
def hueso(nombre, desde, hasta, padre=None):
    ESTADO["huesos"][nombre] = (Vector(desde), Vector(hasta), padre)


def seguir(o, *huesos, duro=4):
    """La pieza sigue a esos huesos. Con uno, rígida; con varios, cada punto sigue más al que tiene más cerca."""
    grupos = [o.vertex_groups.get(h) or o.vertex_groups.new(name=h) for h in huesos]
    for v in o.data.vertices:
        p = v.co
        pesos = []
        for h in huesos:
            a, c, _ = ESTADO["huesos"][h]
            d = c - a
            t = min(1, max(0, (p - a).dot(d) / max(d.length_squared, 1e-9)))
            pesos.append(1 / max((p - a - d * t).length, 1e-4) ** duro)
        s = sum(pesos)
        for g, w in zip(grupos, pesos):
            if w / s > .02:
                g.add([v.index], w / s, "REPLACE")
    return o


def crear_esqueleto():
    d = bpy.data.armatures.new("esqueleto")
    o = bpy.data.objects.new("esqueleto", d)
    bpy.context.collection.objects.link(o)
    activar(o)
    bpy.ops.object.mode_set(mode="EDIT")
    for n, (a, c, _) in ESTADO["huesos"].items():
        h = d.edit_bones.new(n)
        h.head, h.tail = a, c
    for n, (_, _, padre) in ESTADO["huesos"].items():
        if padre:
            d.edit_bones[n].parent = d.edit_bones[padre]
    bpy.ops.object.mode_set(mode="OBJECT")
    for m in [x for x in bpy.data.objects if x.type == "MESH"]:
        if not m.vertex_groups:
            raise ValueError(f"La pieza «{m.name}» no sigue a ningún hueso. Añade b.seguir(…).")
        m.parent = o
        m.modifiers.new("esqueleto", "ARMATURE").object = o
    return o
