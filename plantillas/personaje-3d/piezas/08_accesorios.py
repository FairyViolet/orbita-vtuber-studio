def crear(b):
    banda = b.torno("banda", [(.0405, 1.060), (.0430, 1.063), (.0430, 1.082), (.0405, 1.085)], "lazo", 36, (0, .007), 1)
    colgante = b.placa("cruz", b.cruz(.046), "metal", (0, -.055, 1.044), .007, .0012)
    aro = b.torno("aro", [(.004, 1.066), (.0062, 1.069), (.004, 1.072)], "metal", 14, (0, -.041), 1)
    b.seguir(b.unir("Gargantilla", [banda, colgante, aro]), "cuello")

    def adorno(l, s):
        o = b.lazo("lazo", (s * .165, -.055, 1.472), .125, "acento")
        c = b.placa("cruz", b.cruz(.040), "metal", (s * .165, -.090, 1.472), .006, .001)
        o = b.unir("lazo", [o, c])
        return b.seguir(o, "cabeza")
    b.unir("Lazos_del_pelo", b.espejo(adorno))
