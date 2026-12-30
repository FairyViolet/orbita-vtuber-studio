"""Esqueleto. Los nombres importan: Órbita busca cabeza, cuello, pecho, columna, cadera, brazo_I/D, antebrazo_I/D, mano_I/D, ojo_I/D.
Los que empiezan por pelo_, falda_, abrigo_ o lazo_ se balancean solos."""


def crear(b):
    b.hueso("cadera", (0, 0, .72), (0, 0, .80))
    b.hueso("columna", (0, 0, .80), (0, 0, .90), "cadera")
    b.hueso("pecho", (0, 0, .90), (0, 0, 1.03), "columna")
    b.hueso("cuello", (0, 0, 1.03), (0, 0, 1.10), "pecho")
    b.hueso("cabeza", (0, 0, 1.10), (0, 0, 1.52), "cuello")
    for l, s in (("I", 1), ("D", -1)):
        b.hueso(f"brazo_{l}", (s * .105, 0, 1.00), (s * .26, 0, .945), "pecho")
        b.hueso(f"antebrazo_{l}", (s * .26, 0, .945), (s * .40, -.01, .895), f"brazo_{l}")
        b.hueso(f"mano_{l}", (s * .40, -.01, .895), (s * .47, -.012, .87), f"antebrazo_{l}")
        b.hueso(f"pierna_{l}", (s * .062, 0, .72), (s * .066, -.005, .40), "cadera")
        b.hueso(f"pantorrilla_{l}", (s * .066, -.005, .40), (s * .068, .01, .08), f"pierna_{l}")
        b.hueso(f"pie_{l}", (s * .068, .01, .08), (s * .07, -.09, .02), f"pantorrilla_{l}")
        # El giro del ojo nace detrás de la pupila, para que el iris resbale por la cara.
        b.hueso(f"ojo_{l}", (s * .088, -.07, 1.262), (s * .088, -.16, 1.262), "cabeza")
        b.hueso(f"pelo_{l}1", (s * .19, -.03, 1.26), (s * .225, -.04, 1.05), "cabeza")
        b.hueso(f"pelo_{l}2", (s * .225, -.04, 1.05), (s * .23, -.03, .82), f"pelo_{l}1")
        b.hueso(f"falda_{l}", (s * .09, 0, .78), (s * .21, 0, .52), "cadera")
    b.hueso("pelo_atras1", (0, .13, 1.24), (0, .17, 1.00), "cabeza")
    b.hueso("pelo_atras2", (0, .17, 1.00), (0, .18, .74), "pelo_atras1")
    b.hueso("falda_delante", (0, -.08, .78), (0, -.19, .52), "cadera")
    b.hueso("falda_detras", (0, .08, .78), (0, .19, .52), "cadera")
