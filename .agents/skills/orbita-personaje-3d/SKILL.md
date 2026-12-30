---
name: orbita-personaje-3d
description: Esculpe un personaje 3D con Python y Blender a partir de un dibujo frontal, lo compara con el dibujo, le pone huesos y gestos de cara y lo sube a Órbita. Úsala cuando Iris pida un personaje 3D, uno como el del vídeo, o corregir la forma de una pieza de su modelo.
---

# Esculpir un personaje 3D

Lee antes [las reglas](../../../docs/CREAR-PERSONAJE.md): ahí están los nombres de huesos y formas que Órbita reconoce. Necesitas un dibujo frontal aprobado; si no existe, usa `orbita-disenar-personaje`.

## Preparar

1. Copia `ficha.json` y `piezas/` de `plantillas/personaje-3d/` a `taller/<id>/`. No edites la plantilla.
2. Mira el dibujo y anota medidas en cabezas: altura total, ancho de hombros, cintura, largo de falda y pelo, altura de los ojos.
3. Pon la paleta en `ficha.json`. Un material por zona que Iris vaya a querer recolorear.

## Esculpir pieza a pieza

Orden: `00_huesos`, `01_cabeza`, `02_ojos`, `03_boca`, cuerpo, ropa, zapatos, pelo, accesorios. Un archivo por pieza, con una función `crear(b)`. Lee `plantillas/personaje-3d/base.py` antes de inventar otra herramienta.

- Adapta primero los huesos a las proporciones del dibujo. Todo lo demás se apoya en ellos.
- Vestidos, botas y cuellos: `b.torno`. Mechones: `b.tubo` con `plano` cerca de `.35`. Ojos, cejas y boca: `b.parche`, siempre pegados a la cara. Metal: `b.placa`.
- Cada pieza termina con `b.seguir(...)`. La ropa larga sigue a los huesos `falda_…` y el pelo a los `pelo_…`.
- Todo bucle tiene un número fijo de vueltas. El montaje se detiene por encima de 400.000 caras.

```
node herramientas/esculpir.mjs taller/<id> --salida entrada/<id>.glb --arte entrada/<id>/frente.png
```

## Comparar y corregir

**Abre y mira** `<id>-comparacion.png` y `<id>-vistas.png` después de cada pieza importante. Magenta es el dibujo y cian el modelo.

1. Escribe las tres diferencias que más se notan, de mayor a menor.
2. Corrige la primera en su archivo. Vuelve a montar.
3. Repite hasta que la silueta coincida en un 85 % o más y la cara se reconozca. El porcentaje orienta; decide lo que ves.
4. Si tres intentos seguidos no mejoran una zona, para y enséñasela a Iris con tu propuesta.

La cara merece la mitad del tiempo. Comprueba perfil y espalda: es donde aparecen los huecos.

## Subir

```
node herramientas/personaje.mjs revisar entrada/<id>.glb
```

Con todo resuelto, usa la herramienta `subir_personaje`, o `node herramientas/personaje.mjs subir …`. Para una versión nueva, `actualizar_modelo`: conserva los retoques si mantienes los nombres de las piezas. Termina con `ver_personaje` en estado `todos` y en vista `vueltas`, y enseña esas dos imágenes a Iris.

Si algo falta o quedó peor que en el dibujo, dilo. No lo presentes como terminado.
