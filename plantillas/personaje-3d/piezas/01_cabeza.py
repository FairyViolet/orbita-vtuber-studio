def crear(b):
    o = b.cabeza("Cabeza", (0, 0, 1.29), (.205, .19, .205), "piel")
    orejas = b.espejo(lambda l, s: b.esfera("oreja", (s * .197, .01, 1.255), (.018, .034, .045), "piel", 16))
    nariz = b.esfera("nariz", b.en_cara(0, 1.208), (.0085, .010, .008), "piel", 14)
    b.seguir(b.unir("Cabeza", [o, nariz, *orejas]), "cabeza")
    rubor = b.unir("Rubor", b.espejo(lambda l, s: b.parche("r", b.elipse(s * .122, 1.2, .025, .011), "rubor", 0)))
    b.seguir(rubor, "cabeza")
