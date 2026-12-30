def crear(b):
    def media(l, s):
        o = b.tubo("media", [(s * .058, 0, .74), (s * .062, -.004, .56), (s * .066, -.006, .40), (s * .067, .004, .26), (s * .068, .008, .12)], [.056, .050, .037, .036, .026], "medias", 24, 34)
        b.pintar(o, "rayas", lambda x, y, z: int((z - .1) / .0245) % 2 == 0)
        return b.seguir(o, f"pierna_{l}", f"pantorrilla_{l}", "cadera", duro=6)
    b.unir("Medias", b.espejo(media))

    def bota(l, s):
        x = s * .068
        cana = b.torno("cana", [(.040, .055), (.040, .10), (.041, .16), (.046, .22), (.050, .262)], "botas", 28, (x, .006), .98)
        b.grosor(cana, .004)
        pie = b.esfera("pie", (x, -.036, .046), (.043, .080, .040), "botas", 26, lambda p: (p.x * (1 + .12 * (p.y < 0)), p.y, max(p.z, -.028)))
        suela = b.esfera("suela", (x, -.036, .014), (.049, .087, .022), "suela", 26, lambda p: (p.x, p.y, max(-.014, min(.012, p.z * 2))))
        correas = [b.torno("correa", [(r, z - .009), (r + .004, z - .006), (r + .004, z + .006), (r, z + .009)], "acento", 28, (x, .006), .98) for r, z in ((.0445, .115), (.0465, .170), (.0505, .225))]
        hebillas = [b.placa("hebilla", b.elipse(0, 0, .011, .011, 14), "metal", (x, .006 - r * .98 - .005, z), .005, .001) for r, z in ((.0445, .115), (.0465, .170), (.0505, .225))]
        return b.seguir(b.unir("bota", [cana, pie, suela, *correas, *hebillas]), f"pantorrilla_{l}", f"pie_{l}", duro=5)
    b.unir("Botas", b.espejo(bota))
