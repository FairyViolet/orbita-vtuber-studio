---
name: orbita-retocar-personaje
description: Cambia colores, ropa, accesorios, luz o piezas de un personaje que ya está en Órbita, sea 3D o 2D, sin perder lo anterior. Úsala cuando Iris pida retocar, vestir, recolorear o mejorar un personaje existente.
---

# Retocar un personaje

1. `ver_vestuario` y `ver_personaje` antes de tocar nada. Si aparece `modelo`, es 3D; si no, 2D.
2. Si el cambio es grande, guarda el aspecto actual con `guardar_conjunto`.
3. Haz el cambio más pequeño que cumpla lo pedido:

| Pedido | 3D | 2D |
|---|---|---|
| Color, ocultar o mostrar | `ajustar_pieza_3d` | `ajustar_capa`, `ajustar_grupo` |
| Añadir algo | `agregar_accesorio_3d` con `.glb` o PNG | `agregar_capa`, `agregar_prenda` con SVG |
| Luz, aspecto de dibujo | `ajustar_luz_3d` | No aplica |
| Cambiar la forma | Edita su pieza en `taller/<id>/`, vuelve a esculpir y usa `actualizar_modelo` | `sustituir_capa` |

4. Comprueba con `ver_personaje`. En 3D mira también `vueltas`: un accesorio puede quedar bien de frente y flotar de perfil.
5. Si empeora, `deshacer`.

Los accesorios 3D se colocan en porcentaje de la altura del personaje, desde el hueso elegido: `x` hacia su izquierda, `y` hacia arriba, `z` hacia delante. En una cabeza grande, unas gafas suelen quedar cerca de `y` 8 y `z` 12.

No edites `vestuario.js` a mano, no toques personajes que Iris no haya nombrado y no borres versiones anteriores.
