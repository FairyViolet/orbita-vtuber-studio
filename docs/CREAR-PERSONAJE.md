# Crear un personaje y subirlo a Órbita

Reglas para Codex y Claude. Salen del Short [«Make 3D Characters with Claude Opus 5.6 in 2 hours»](https://www.youtube.com/shorts/qD48VnZ99pQ) de dallaegames, visto fotograma a fotograma, más lo que Órbita necesita para mover al personaje. El aspecto se decide con la [guía de estilo](ESTILO-PERSONAJES.md).

## Elige el camino

| | Personaje 3D | Personaje 2D por capas |
|---|---|---|
| Qué se sube | `.glb` o `.vrm` | `.zip` con PNG y `personaje.json` |
| Cómo se ve | Se gira por todos los lados | Dibujo de frente, tipo Live2D |
| Quién lo fabrica | Codex o Claude escriben Python para Blender | Codex o Claude dibujan y separan las capas |
| Skill | `orbita-personaje-3d` | `orbita-personaje-capas` |

Si Iris no lo dice, pregunta una sola vez cuál quiere. Si pide «como el del vídeo», es 3D.

## El método del vídeo, paso a paso

1. **Un dibujo de frente aprobado.** Cuerpo entero, brazos en cruz o en A, fondo liso, sin sombras ni objetos tapando el cuerpo. No se modela nada hasta que Iris lo apruebe.
2. **Cada prenda dibujada aparte.** Pelo, cabeza, ropa de arriba, falda o pantalón, medias y zapatos, accesorios. Una lámina por pieza. El vídeo usa además versiones en gris, de relieve y de profundidad: ayudan, pero no son obligatorias.
3. **Un archivo de Python por pieza.** `01_cabeza.py`, `07_pelo.py`… Así se corrige una bota sin tocar el pelo.
4. **Comparar y corregir.** Se fotografía el modelo de frente y se superpone al dibujo: silueta del dibujo en magenta, la del modelo en cian. Se corrige la zona con más diferencia y se repite. Este paso es el que da el parecido.
5. **Montar de abajo arriba.** Botas, medias, cuerpo, ropa, cabeza, pelo, accesorios.
6. **Color al final,** con pocos materiales y nombres claros.
7. **Huesos.** Principales para el cuerpo y secundarios para falda, abrigo y pelo.
8. **Probarlo en movimiento** antes de darlo por bueno.

El vídeo enseña también dos avisos. El programa se quedó colgado creando eslabones de cadena sin fin: **todo bucle lleva un límite**. Y su personaje no mueve la cara: **aquí los ojos y la boca son obligatorios**.

## Personaje 3D: lo que tiene que traer

| Parte | Nombre que Órbita reconoce | Si falta |
|---|---|---|
| Cerrar los ojos | Forma `parpadeo`. Mejor aún `parpadeo_I` y `parpadeo_D` para guiñar | No parpadea |
| Abrir la boca | Forma `boca_abierta` | No se ve hablar |
| Cabeza | Hueso `cabeza` (y `cuello`) | Se mueve el cuerpo entero |
| Brazos | Huesos `brazo_I`, `brazo_D`, `antebrazo_I`, `antebrazo_D` | Se queda en cruz |
| Mirada | Huesos `ojo_I`, `ojo_D` | Mira siempre al frente |
| Tronco | Huesos `cadera`, `columna`, `pecho` | Respira menos |
| Pelo y tela | Huesos `pelo_…`, `falda_…`, `abrigo_…`, `lazo_…` | Van rígidos |
| Más gestos | Formas `sonrisa`, `boca_u`, `cejas_arriba`, `sorpresa`, `triste`, `rubor` | Menos expresivo |

- **I** es la izquierda del personaje y **D** su derecha. También valen los nombres de VRM, Mixamo, VRoid y ARKit.
- Si no hay formas de cara, valen dos piezas que se alternan: `ojos_abiertos` y `ojos_cerrados`, `boca_cerrada` y `boca_abierta`.
- **Una pieza por cosa que Iris quiera cambiar.** Cada malla y cada material aparecen como una pieza en Órbita. Nombra en español: `Pelo`, `Vestido`, `Botas`. Si una versión nueva mantiene los nombres, conserva los retoques.
- Color en el material o en su textura, no pintado en los vértices.
- `.glb` con texturas dentro, sin compresión Draco, meshopt ni KTX2. Mirando a `-Y` en Blender, pies en el suelo. Menos de 150.000 triángulos para el directo; máximo 400 piezas y 200 MB.

### Fabricarlo con la plantilla

[plantillas/personaje-3d](../plantillas/personaje-3d) contiene una muñeca completa hecha con código. [base.py](../plantillas/personaje-3d/base.py) trae las herramientas: tornos para vestidos, mechones, dibujos pegados a la cara, formas de cara, huesos y pesos.

```powershell
# 1. Copia ficha.json y piezas/ a taller/nix/ y cambia las piezas
# 2. Esculpe, fotografía y compara con el dibujo
node herramientas/esculpir.mjs taller/nix --salida entrada/nix.glb --arte entrada/nix-frente.png
# 3. Comprueba qué falta y súbelo
node herramientas/personaje.mjs revisar entrada/nix.glb
node herramientas/personaje.mjs subir entrada/nix.glb --nombre "Nix" --procedencia "Diseño de Iris, hecho con Codex"
# Versiones siguientes
node herramientas/personaje.mjs version nix entrada/nix.glb
```

`--solo 02,07` monta solo esas piezas para ir más rápido. Necesita Blender 5; si no está en su sitio habitual, indica la ruta en `ORBITA_BLENDER`. Salen `nix.glb`, `nix.blend`, `nix-vistas.png` (frente, tres cuartos, perfil y espalda) y `nix-comparacion.png`.

## Personaje 2D: lo que tiene que traer

Una carpeta o `.zip` con los PNG transparentes y `personaje.json`:

```json
{
  "tipo": "capas",
  "nombre": "Nix",
  "autoria": "Iris",
  "permiso": "Diseño propio",
  "lienzo": [1254, 1254],
  "capas": [
    {"archivo": "capas/01-melena.png", "nombre": "Melena trasera", "grupo": "Cabello", "plano": "fondo"},
    {"archivo": "capas/02-ovalo.png", "nombre": "Óvalo y orejas", "grupo": "Rostro", "plano": "rostro"},
    {"archivo": "capas/03-iris-i.png", "nombre": "Iris izquierdo", "grupo": "Ojos", "plano": "rostro", "estado": "abiertos"},
    {"archivo": "capas/04-parpado-i.png", "nombre": "Párpado izquierdo", "grupo": "Ojos", "plano": "rostro", "estado": "cerrados"},
    {"archivo": "capas/05-labios.png", "nombre": "Labios en reposo", "grupo": "Boca", "plano": "rostro", "estado": "silencio"},
    {"archivo": "capas/06-boca.png", "nombre": "Interior de la boca", "grupo": "Boca", "plano": "rostro", "estado": "hablando"}
  ]
}
```

- **Cinco capas obligatorias para el modo Vivo:** cara (`Rostro`), ojos abiertos, ojos cerrados, boca cerrada y boca abierta, cada una en su PNG.
- Las capas van de atrás hacia delante. Cada PNG ocupa el lienzo entero, o indica `x`, `y` (centro) y `ancho` en píxeles.
- `grupo`: Cabello, Rostro, Ojos, Cejas, Boca, Maquillaje, Cuerpo, Ropa, Accesorios, Efectos.
- `plano`: `fondo`, `cuerpo`, `rostro`, `frente`. `estado`: `siempre`, `abiertos`, `cerrados`, `silencio`, `hablando`.
- Ojos por lado y por partes, con estos nombres: «Esclerótica», «Iris», «Pupila», «Brillo», «Pestañas», «Párpado». La boca abierta: «Interior», «Dientes», «Lengua».
- **Dibuja lo que queda debajo:** la piel tras el flequillo, el cuello tras la barbilla, el pelo tras la cara. Al moverse se ve.
- Cuerpo entero: lienzo bastante más alto que ancho, por ejemplo 1254 × 2200, con «Brazo izquierdo», «Brazo derecho» (grupo Cuerpo), «Falda» y «Lazo» (grupo Ropa).

## Subirlo y seguir retocándolo

En Órbita: **＋ Subir personaje**, elige el archivo y pulsa **Revisar y subir**. Órbita lo revisa, explica lo que falta, crea sus cuatro PNG y lo añade a la lista. Con las IA: `revisar_personaje`, `subir_personaje` y `actualizar_modelo`.

| Quiero | En Órbita | Herramienta para la IA |
|---|---|---|
| Cambiar un color, ocultar una prenda | Capas → pulsa la pieza o su círculo | `ajustar_pieza_3d` |
| Añadir gafas, cruces, objetos | Capas → Añadir accesorio (`.glb` o PNG) | `agregar_accesorio_3d`, `ajustar_accesorio_3d` |
| Luz de luna o aspecto de dibujo | Capas → Luz y acabado | `ajustar_luz_3d` |
| Guardar un look | Guardar conjunto | `guardar_conjunto` |
| Cambiar la forma de una pieza | Se corrige su `.py` y se sube como versión nueva | `actualizar_modelo` |
| Retocar un personaje 2D | Capas, igual que con Iris · Mariposa | `ajustar_capa`, `sustituir_capa` |

Todo se deshace y ninguna versión del modelo se borra.

## Antes de decir que está terminado

- [ ] `revisar` no deja nada en ○ sin explicárselo a Iris.
- [ ] Frente, tres cuartos, perfil y espalda mirados de verdad, no solo generados: `ver_personaje` con vista `vueltas`.
- [ ] Reposo, habla, parpadeo y ambos, distintos y sin saltos de la cabeza.
- [ ] Se reconoce en pequeño, a 120 px, y sobre fondo claro y oscuro.
- [ ] El pelo no atraviesa la cara ni los hombros al girar 25°.
- [ ] Autoría, permiso y herramientas anotados.

## Permisos

Las imágenes de otras personas son inspiración: no se copian sus personajes ni se guardan en el proyecto. No subas arte a servicios nuevos ni gastes créditos sin que Iris lo pida. El repositorio es público: `taller/` y los modelos no se publican sin su permiso.
