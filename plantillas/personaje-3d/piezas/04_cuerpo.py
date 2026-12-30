def crear(b):
    cuello = b.tubo("cuello", [(0, .01, .99), (0, .008, 1.07), (0, .005, 1.14)], [.050, .036, .038], "piel", 20)
    torso = b.torno("torso", [(.055, .70), (.09, .74), (.082, .82), (.074, .87), (.088, .94), (.092, .985), (.062, 1.02), (.04, 1.035)], "piel", 32, aplastar=.72)
    b.seguir(b.unir("Cuerpo", [torso, cuello]), "columna", "pecho", "cuello", "cadera")

    def brazo(l, s):
        o = b.tubo("brazo", [(s * .085, 0, 1.0), (s * .17, 0, .977), (s * .26, 0, .945), (s * .34, -.006, .917), (s * .405, -.01, .893)], [.030, .029, .025, .022, .017], "piel", 16)
        palma = b.esfera("palma", (s * .428, -.011, .884), (.030, .013, .022), "piel", 18)
        dedos = [b.tubo("dedo", [(s * .445, -.011, .884 + d), (s * .474, -.014, .874 + d * 1.25), (s * .492, -.019, .862 + d * 1.2)], [.0082, .0076, .005], "piel", 10, 4) for d in (-.0165, -.0055, .0055, .0165)]
        pulgar = b.tubo("pulgar", [(s * .417, -.016, .893), (s * .434, -.034, .892), (s * .449, -.042, .883)], [.009, .008, .0055], "piel", 10, 4)
        return b.seguir(b.unir(f"Brazo_{l}", [o, palma, pulgar, *dedos]), f"brazo_{l}", f"antebrazo_{l}", f"mano_{l}", duro=6)
    b.espejo(brazo)
