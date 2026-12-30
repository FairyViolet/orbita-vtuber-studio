# Iris · Mariposa

Avatar 2D de Mi Mundo Nix para Órbita. Se eligió la segunda propuesta de vestuario, camiseta rosa con mariposa y mangas de rayas. El pelo y la ropa se reconstruyeron bajo los accesorios.

[Cuatro poses](poses.jpg) · [Vista en el editor](editor.png) · [Ejemplo con cambio de color](variante.png) · [Arte fuente](arte/) · [Prompts](arte/prompts.md)

## Personalizar sin perder la versión original

1. Abre **Abrir editor.cmd**, elige **Iris · Mariposa** y entra en **Capas**.
2. Filtra por **Cabello**, selecciona el flequillo y marca **Aplicar color a todo el grupo**. Mueve Color para teñir las cinco piezas juntas.
3. Prueba **Ropa → Ocultar grupo**. Quedan visibles los brazos y la camiseta interior del grupo Cuerpo. Para cambiar solo la mariposa selecciona **Estampado de mariposa**.
4. En **Ojos** edita los dos iris si quieres cambiar solo sus colores. En **Boca** usa Habla para ajustar lengua y dientes. Las vistas previas cambian la pose del directo. Vuelve a Reposo al terminar.
5. Guarda el conjunto con un nombre nuevo. Para restaurar el inicial, usa **Ropa → Mariposa original**. Si lo sustituyes por accidente, pulsa Deshacer.
6. Usa **Exportar 4 PNG** para crear una copia en `personajes/iris/exportados/<nombre>/`. Usa otro nombre si quieres conservar una exportación anterior.

## Despiece

El lienzo mide 1254 × 1254. Hay 41 PNG individuales. Los centros se definen en coordenadas del lienzo, incluidos los recortes pequeños. Derecha e izquierda en rasgos faciales son las del personaje.

| Grupo | Contenido |
| --- | --- |
| Cabello | Melena trasera, coronilla, flequillo y dos laterales |
| Cuerpo | Cuello y clavículas, brazos y torso con camiseta interior |
| Ropa | Camiseta, dos mangas cortas, mangas a rayas y mariposa |
| Rostro | Óvalo con orejas, pecas con rubor, lunar y nariz |
| Cejas | Dos piezas |
| Ojos | Esclerótica, iris, pupila, brillo, pestañas y párpado por ojo |
| Boca | Labios de reposo, labios de voz, interior, lengua y dientes |
| Accesorios | Dos pasadores, gargantilla, pendientes y auriculares |

El grupo Efectos queda disponible para nuevas piezas. Las capas se diseñaron para una pose frontal. No hay esqueleto, articulaciones ni seguimiento facial. Hay detalles pintados juntos, por ejemplo los dos brazos, las orejas con el rostro y las sombras sobre la piel. Si desplazas mucho una pieza pueden verse bordes de los recortes. El conjunto original se compone exclusivamente con las piezas. Mantén desmarcado **Mostrar el PNG base** para evitar superponer el retrato completo.

## Procedencia

Diseño de Iris de Mi Mundo Nix y elementos de Luma aportados como referencia en este proyecto. Retrato elegido y cuatro variantes de trabajo generados con ImageGen para la usuaria. No se añadieron archivos privados de la web ni se publicó el personaje. Conserva copias de los originales y verifica derechos antes de distribuirlos.

El script opcional [separar-iris.mjs](../../herramientas/separar-iris.mjs) usa máscaras específicas de estas ilustraciones. Se ejecuta únicamente sobre una copia nueva con `arte/` y `estudio/` y sin vestuario ni PNG previos, con ORBITA_RAIZ apuntando a la copia. La aplicación normal ya trae todos los resultados.
