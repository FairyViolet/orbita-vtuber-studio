(globalThis.vestuarios ??= {})["luma"] = {
  "version": 1,
  "capas": {
    "cabeza": "capas/cabeza.png",
    "cuerpo": "capas/cuerpo.png",
    "tintes": {
      "pelo": {
        "mascara": "capas/tinte-pelo.png"
      },
      "ojos": {
        "mascara": "capas/tinte-ojos.png",
        "estados": [
          0,
          1
        ]
      }
    }
  },
  "aspecto": {
    "pelo": {
      "saturacion": 1.98,
      "tono": -71,
      "brillo": 1.37
    }
  },
  "prendas": {
    "chaqueta-radio": {
      "nombre": "Chaqueta de radio",
      "zona": "torso",
      "archivo": "ropa/chaqueta-radio.png",
      "x": 627,
      "y": 627,
      "ancho": 1254,
      "procedencia": "Separada de arte/base.png"
    },
    "camiseta-orbita": {
      "nombre": "Camiseta Órbita",
      "zona": "torso",
      "archivo": "ropa/camiseta-orbita.svg",
      "x": 631,
      "y": 1052,
      "ancho": 1222,
      "procedencia": "Dibujo vectorial de Claude para este proyecto, 30/12/2026"
    },
    "sudadera-lunar": {
      "nombre": "Sudadera lunar",
      "zona": "torso",
      "archivo": "ropa/sudadera-lunar.svg",
      "x": 631,
      "y": 997,
      "ancho": 1234,
      "procedencia": "Dibujo vectorial de Claude para este proyecto, 30/12/2026"
    },
    "bufanda-nocturna": {
      "nombre": "Bufanda nocturna",
      "zona": "cuello",
      "archivo": "ropa/bufanda-nocturna.svg",
      "x": 630,
      "y": 1033,
      "ancho": 560,
      "procedencia": "Dibujo vectorial de Claude para este proyecto, 30/12/2026"
    },
    "gafas-doradas": {
      "nombre": "Gafas doradas",
      "zona": "cara",
      "archivo": "ropa/gafas-doradas.svg",
      "x": 631,
      "y": 522,
      "ancho": 462,
      "procedencia": "Dibujo vectorial de Claude para este proyecto, 30/12/2026"
    },
    "orejas-gato": {
      "nombre": "Orejas de gato",
      "zona": "cabeza",
      "archivo": "ropa/orejas-gato.svg",
      "x": 631,
      "y": 130,
      "ancho": 612,
      "procedencia": "Dibujo vectorial de Claude para este proyecto, 30/12/2026"
    },
    "aro-orbital": {
      "nombre": "Aro orbital",
      "zona": "detras",
      "archivo": "ropa/aro-orbital.svg",
      "x": 627,
      "y": 400,
      "ancho": 1214,
      "procedencia": "Dibujo vectorial de Claude para este proyecto, 30/12/2026"
    }
  },
  "puesto": [
    "sudadera-lunar",
    "orejas-gato"
  ],
  "conjuntos": {
    "radio-nocturna": {
      "nombre": "Radio nocturna (original)",
      "prendas": [
        "chaqueta-radio"
      ],
      "aspecto": {}
    },
    "tarde-en-casa": {
      "nombre": "Tarde en casa",
      "prendas": [
        "sudadera-lunar",
        "orejas-gato"
      ],
      "aspecto": {}
    },
    "dia-de-estudio": {
      "nombre": "Día de estudio",
      "prendas": [
        "camiseta-orbita",
        "gafas-doradas",
        "aro-orbital"
      ],
      "aspecto": {}
    }
  },
  "ocultarBase": false
};
