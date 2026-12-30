import math


def crear(b):
    onda = lambda fuerza, n=18: lambda a, z: fuerza * max(0, (.80 - z) / .28) ** 1.5 * math.cos(a * n)
    faldas = ("falda_I", "falda_D", "falda_delante", "falda_detras", "cadera")
    falda = b.torno("falda", [(.232, .535), (.226, .545), (.196, .61), (.156, .68), (.112, .75), (.082, .80), (.080, .825)], "vestido", 108, aplastar=.9, onda=onda(.017))
    b.seguir(b.grosor(falda, .006), *faldas, duro=3)
    cuerpo = b.torno("corpino", [(.083, .80), (.080, .86), (.084, .90), (.097, .945), (.100, .98), (.088, 1.005), (.062, 1.022)], "vestido", 40, aplastar=.76)
    b.seguir(b.grosor(cuerpo, .005), "columna", "pecho")

    def manga(l, s):
        o = b.tubo("manga", [(s * .075, 0, 1.0), (s * .115, 0, 1.003), (s * .155, 0, .985), (s * .185, 0, .972)], [.034, .056, .053, .031], "vestido", 24)
        return b.seguir(o, f"brazo_{l}", "pecho")
    b.unir("Vestido", [falda, cuerpo, *b.espejo(manga)])

    bajo = b.torno("bajo", [(.240, .497), (.232, .512), (.205, .555), (.172, .62)], "volante", 108, aplastar=.9, onda=onda(.015))
    b.seguir(b.grosor(bajo, .004), *faldas, duro=3)
    cuello = b.torno("volante_cuello", [(.060, 1.024), (.086, 1.014), (.104, 1.004)], "volante", 90, aplastar=.80, onda=lambda a, z: .008 * (1.024 - z) / .02 * math.cos(a * 15))
    b.seguir(b.grosor(cuello, .003), "pecho")

    def puno(l, s):
        o = b.tubo("puno", [(s * .180, 0, .974), (s * .192, 0, .970), (s * .204, 0, .966)], [.030, .037, .042], "volante", 24)
        return b.seguir(o, f"brazo_{l}")
    b.unir("Volantes", [bajo, cuello, *b.espejo(puno)])

    cinta = b.torno("cinta", [(.0875, .800), (.0890, .808), (.0880, .834), (.0865, .840)], "acento", 48, aplastar=.9)
    b.seguir(cinta, "columna")
    moño = b.lazo("mono", (0, -.095, .985), .085, "acento")
    b.seguir(moño, "pecho")
    b.unir("Lazo_del_vestido", [cinta, moño])
