"""Ojos dibujados sobre la cara. La forma «parpadeo» baja todo hasta una línea; los huesos ojo_I y ojo_D mueven el iris."""
import math

CX, CZ, RX, RZ = .088, 1.258, .049, .054


def linea(x, cx):
    """Curva del ojo cerrado: una sonrisa suave hacia abajo."""
    return CZ - .024 + .016 * ((x - cx) / RX) ** 2


def crear(b):
    globos, iris = [], []
    for l, s in (("I", 1), ("D", -1)):
        cx = s * CX
        almendra = lambda x, z, s=s: z * (.98 if z > 0 else .86) + .10 * x * s
        partes = [b.parche("blanco", b.elipse(cx, CZ, RX, RZ, 36, almendra), "blanco_ojo", 0)]
        # Pestaña: media luna gruesa arriba, con rabillo hacia fuera.
        arriba = [math.pi * (i / 22) for i in range(23)]
        borde = lambda a, k: (cx + RX * k * math.cos(a), CZ + RZ * almendra(math.cos(a), math.sin(a)) * k)
        fuera = [borde(a, 1.05 + .17 * math.sin(a) ** .6 + (.12 if math.cos(a) * s > .55 else 0)) for a in arriba]
        dentro = [borde(a, .97) for a in reversed(arriba)]
        v = [b.en_cara(x, z, 5) for x, z in fuera + dentro]
        n = len(fuera)
        pestana = b.malla("pestana", v, [(i, i + 1, 2 * n - 2 - i, 2 * n - 1 - i) for i in range(n - 1)], "pestanas")
        capa = pestana.data.attributes.new("capa", "FLOAT", "POINT")
        for d in capa.data:
            d.value = 5
        partes.append(pestana)
        globo = b.unir("ojo", partes)
        b.seguir(globo, "cabeza")
        centro = b.unir("iris", [
            b.parche("iris", b.elipse(cx, CZ - .003, .034, .043, 32), "iris", 1),
            b.parche("pupila", b.elipse(cx, CZ + .002, .018, .025, 24), "pupila", 2),
            b.parche("luz", b.elipse(cx + .012, CZ + .021, .010, .012, 18), "brillo", 3),
            b.parche("luz2", b.elipse(cx - .013, CZ - .022, .005, .006, 12), "brillo", 3)])
        b.seguir(centro, f"ojo_{l}")
        globos.append(globo)
        iris.append(centro)
    o = b.unir("Ojos", globos + iris)

    def cerrar(p, capa):
        cx = CX if p.x > 0 else -CX
        z = linea(p.x, cx)
        # La pestaña conserva algo de grosor; lo demás queda escondido detrás.
        return p.x, z + ((p.z - CZ) * .10 - .004 if capa == 5 else (p.z - CZ) * .015)

    b.forma(o, "parpadeo", cerrar)
    b.forma(o, "parpadeo_I", lambda p, c: cerrar(p, c) if p.x > 0 else p)
    b.forma(o, "parpadeo_D", lambda p, c: cerrar(p, c) if p.x < 0 else p)

    def ceja(l, s):
        puntos = [(s * (.045 + .078 * t), 1.348 + .014 * math.sin(t * math.pi) - .004 * t) for t in [i / 10 for i in range(11)]]
        ancho = [.0035 + .0035 * math.sin(math.pi * min(1, .25 + t / 10 * .75)) for t in range(11)]
        c = [(x, z + a) for (x, z), a in zip(puntos, ancho)] + [(x, z - a) for (x, z), a in reversed(list(zip(puntos, ancho)))]
        return b.parche("ceja", c if s < 0 else c[::-1], "cejas", 5, 2)

    cejas = b.unir("Cejas", b.espejo(ceja))
    b.normales(cejas)
    b.seguir(cejas, "cabeza")
    b.forma(cejas, "cejas_arriba", lambda p, c: (p.x, p.z + .018))
