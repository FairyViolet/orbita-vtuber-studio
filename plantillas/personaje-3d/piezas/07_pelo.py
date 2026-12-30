"""Pelo: un casco que cubre el cráneo y mechones aplastados por encima. Nada de esferas sueltas ni tubos redondos."""
import math


def crear(b):
    def casco(p):
        # Abre la cara: la parte delantera baja se recoge hacia atrás.
        if p.y < 0 and p.z < .07:
            p.y = p.y * .15 + .03
        return p.x, p.y, p.z
    o = b.esfera("casco", (0, .016, 1.305), (.222, .212, .216), "pelo", 48, casco)
    b.seguir(o, "cabeza")
    partes = [o]

    def mechon(puntos, radios, color="pelo", plano=.34, frente=(0, -1, 0), huesos=("cabeza",)):
        partes.append(b.seguir(b.tubo("mechon", puntos, radios, color, 12, 7, plano, frente), *huesos))

    # Melena trasera, de lado a lado.
    for i in range(11):
        a = math.radians(-6 + 192 * i / 10)
        x, y = math.cos(a), math.sin(a)
        largo = .70 + .05 * math.sin(i * 2.4) + .05 * abs(x)
        lado = "I" if x > 0 else "D"
        huesos = ("cabeza", f"pelo_{lado}1", f"pelo_{lado}2") if abs(x) > .75 else ("cabeza", "pelo_atras1", "pelo_atras2")
        mechon([(x * .12, .02 + y * .11, 1.49), (x * .215, .02 + y * .195, 1.34), (x * .228, .03 + y * .19, 1.10), (x * .222, .03 + y * .175, .90), (x * .19 + .01 * math.sin(i), .03 + y * .16, largo)],
               [.05, .073, .072, .058, .004], "mechas" if i in (2, 8) else "pelo", .36, (x, y, 0), huesos)
    # Flequillo recto con puntas, más largo a los lados.
    for i in range(9):
        t = (i - 4) / 4
        x = t * .150
        punta = 1.318 - .012 * math.cos(i * 2.6) - .040 * abs(t) ** 2.5
        c = b.en_cara(x * .98, 1.345)
        mechon([(x * .30, -.055, 1.508), (x * .72, -.165, 1.470), (x * 1.0, c.y - .024, 1.385), (x * .98, b.en_cara(x * .96, punta).y - .013, punta)], [.022, .030, .027, .004], "mechas" if i == 6 else "pelo", .34)
    # Sienes: tapan el hueco entre flequillo y melena al ver al personaje de perfil.
    for l, s in (("I", 1), ("D", -1)):
        for y, fin in ((-.075, .96), (-.035, .90)):
            mechon([(s * .10, y * .8, 1.49), (s * .205, y, 1.36), (s * .222, y, 1.15), (s * .205, y, fin)], [.03, .040, .038, .004], "pelo", .30, (s, -.25, 0), ("cabeza", f"pelo_{l}1", f"pelo_{l}2"))
    # Mechones que enmarcan la cara.
    for l, s in (("I", 1), ("D", -1)):
        for k, (dx, fin) in enumerate(((0, .87), (.026, .80))):
            mechon([(s * .125, -.10, 1.455), (s * (.192 + dx), -.112, 1.32), (s * (.205 + dx), -.112, 1.14), (s * (.196 + dx), -.105, .98), (s * (.176 + dx), -.10, fin)], [.026, .034, .034, .026, .003], "pelo", .40, (s * .55, -1, 0), ("cabeza", f"pelo_{l}1", f"pelo_{l}2"))
    b.unir("Pelo", partes)
