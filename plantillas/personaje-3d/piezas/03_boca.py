"""Boca. En reposo es una línea; «boca_abierta» despliega el interior y la lengua."""
import math

CZ, RX = 1.166, .030


def crear(b):
    curva = lambda x: .012 * (x / RX) ** 2
    boca = b.parche("boca", b.elipse(0, CZ, RX, .0032, 32), "boca", 1, 4)
    lengua = b.parche("lengua", b.elipse(0, CZ, RX * .55, .0014, 20), "lengua", 2, 3)
    for o in (boca, lengua):
        for v in o.data.vertices:
            v.co = b.en_cara(v.co.x, v.co.z + curva(v.co.x), 1 if o is boca else 2)
    o = b.unir("Boca", [boca, lengua])
    b.seguir(o, "cabeza")

    def abrir(p, capa):
        rel = (p.z - curva(p.x) - CZ) / (.0032 if capa == 1 else .0014)
        if capa == 2:
            return p.x * .95, CZ - .021 + rel * .008
        return p.x * .82, CZ - .006 + rel * (.012 if rel > 0 else .026)

    b.forma(o, "boca_abierta", abrir)
    b.forma(o, "boca_u", lambda p, c: (p.x * .42, CZ - .004 + (p.z - curva(p.x) - CZ) * (3.4 if c == 1 else 2)))
    b.forma(o, "sonrisa", lambda p, c: (p.x * 1.22, p.z + .010 * (abs(p.x) / RX) ** 1.5 - .002))
