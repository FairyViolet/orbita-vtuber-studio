---
name: orbita-personaje-capas
description: Separa un dibujo en capas PNG transparentes y prepara el paquete que Órbita abre para animarlo en 2D. Úsala cuando Iris pida un personaje 2D, tipo Live2D o PNGTuber por capas, o cuando la subida diga que falta una capa.
---

# Preparar un personaje 2D por capas

Lee el apartado «Personaje 2D» de [las reglas](../../../docs/CREAR-PERSONAJE.md): formato de `personaje.json`, grupos, planos y estados. Hace falta un dibujo frontal aprobado.

1. Trabaja en `entrada/<id>/`. Guarda el original intacto y elige el lienzo: 1254 × 1254 para busto, 1254 × 2200 para cuerpo entero.
2. Haz la lista de capas de atrás hacia delante antes de recortar. **Obligatorias, cada una en su PNG:** cara sin ojos ni boca, ojos abiertos, ojos cerrados, boca cerrada, boca abierta.
3. Genera o recorta cada capa sobre el mismo lienzo, sin mover ni escalar. Completa lo que queda tapado: piel bajo el flequillo y los ojos, pelo tras la cara, cuello bajo la barbilla.
4. Revisa cada PNG: transparencia real, sin halo, sin restos de la capa vecina.
5. Superpón todas las capas en reposo y compáralas con el original. Deben coincidir. Repite con ojos cerrados y con boca abierta.
6. Escribe `personaje.json` y comprueba el paquete:

```
node herramientas/personaje.mjs revisar entrada/<id>
```

7. Corrige todo lo que salga con ✗ u ○. Después usa `subir_personaje`.
8. Comprueba con `ver_personaje` en estado `todos`. Pide a Iris que encienda el modo Vivo y mueva la cabeza: ahí se ven los huecos.

No sustituyas a un personaje existente: cada subida crea uno nuevo.
