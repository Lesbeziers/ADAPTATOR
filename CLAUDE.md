# Adaptator

Herramienta interna de Movistar+ que adapta grafismo audiovisual a ~73 formatos de
entrega. El diseñador aporta los assets, la herramienta los automaquetea formato a
formato y exporta. Es **determinista a propósito**: siempre deja margen a la
intervención humana, nunca intenta adivinar.

Tiene botón en **Aplicativo**, la herramienta oficial de asignación de tareas: abre
con los assets de la tarea ya cargados, asigna roles y autorecorta.

## Arquitectura

**Sitio estático sin paso de compilación.** Etiquetas `<script src>` planas en
`index.html`, sin bundler, sin npm. **El fuente ES el artefacto desplegable**: lo que
se edita es exactamente lo que sirve GitHub Pages. No hay build que olvidar.

El orden de los scripts en `index.html` importa (`state.js` primero, `app.js` casi
al final). Si añades un fichero, va en ese orden, no al final por comodidad.

| Fichero | Papel |
|---|---|
| `assets/js/auto-layout.js` | El motor de maquetación. `FORMAT_CONFIG`, `BIG_LAYOUT`, colocación de sujeto y título. **Casi todo el trabajo cae aquí.** |
| `assets/js/state.js` | Estado global: capas, roles, parámetros por formato |
| `assets/js/formats.js` | Catálogo de formatos, modalidades, visibilidad por rol |
| `assets/js/focal-frames.js` | Recortes focales por banda de proporción |
| `assets/js/layers.js` | Capas, ajuste de títulos a zonas |
| `assets/js/canvas.js` | Pintado y edición en viewport |
| `assets/js/export.js` | Exportación: entregable + `_MOCKUP` aparte |
| `assets/js/composicion.js` | Composiciones (p. ej. `COM. TITULO H`) |
| `assets/js/faldones.js` | Faldón comercial de AFILIACIONES y su precio |
| `assets/js/import-psd.js` + `ag-psd.js` | Carga de PSD |

## Convenciones que NO son evidentes

Equivocarse en una de estas cuesta horas. Están aquí porque ya costaron.

**Coordenadas.** `State.formatParams[formatId][layerId]` = `{scaleX, scaleY, rotation,
x, y}`. **`x` e `y` son desplazamientos desde el CENTRO del formato**, no desde la
esquina. Por eso salen negativos y parecen raros.

**Escala.** `scale` es porcentaje del tamaño **natural** de la capa, no del formato ni
del contenido opaco.

**`focusZone` es el rectángulo de la PIEZA que la imagen debe LLENAR.** No es la
ventana de seguridad donde debe caer lo importante. Confundir las dos cosas encoge la
imagen dentro del hueco pequeño del área de seguridad, y el síntoma es sutil: parece
que "se ha roto la automaquetación". Pista de diagnóstico: en una tabla sana, casi
todos los formatos tienen `h: 1.000`.

**Zona simétrica.** Para centrar sobre una guía descentrada Y seguir cubriendo la
pieza, la zona debe ser simétrica respecto a la guía y llegar al borde más lejano. Su
`w` puede pasar de 1. No es un error: es la técnica.

**Las zonas se despejan, no se estiman.** Cuando el diseñador da "escala 140 %, X=623,
Y=-393", eso es un *resultado*, no una regla. Lo que se guarda en `FORMAT_CONFIG` es la
ZONA que reproduce ese resultado, porque el porcentaje dependía del tamaño en píxeles
de *ese* asset y con otro material se va de madre.

## Las dos vías de maquetación

Son **excluyentes por definición**. Un proyecto es de una o de la otra.

**`_TRAD` (Multi-Asset).** La clásica: varios assets con roles (`subject`,
`background`, `title_h`, `title_v`, `fanart`). Cada formato tiene su `textZone`,
`focusZone`, `anchorPoint`, `crop`/`fit` con `fill` y `anchorFraction`, variantes
A/B/C/D. Validada formato a formato con los diseñadores.

**`_BIG` (Imagen BIG).** Una sola imagen ya compuesta por el diseñador, que se coloca
con valores medidos a mano formato a formato en la tabla `BIG_LAYOUT`
(`{ img: {scale, x, y} }`). Un formato ausente de la tabla cae a ajuste automático.
En `_BIG` los títulos **van siempre a la izquierda**, reaprovechando las zonas ya
afinadas de `_TRAD`. Tabla completa: 39 de 39 (35 + los 4 de POLARIS).

Asignar `imagen_big` en un proyecto ya maquetado `_TRAD` dispara un aviso, porque los
dos sistemas se anulan y el error era fácil de cometer (confundir IMAGEN BIG con
IMAGEN PRINCIPAL en el desplegable).

## Recortes focales: la regla de oro

El usuario define una vez por banda de proporción qué región del sujeto es la
importante (`FocalFrames`, bandas `VERTICAL · CUADRADO · 16:9 · PANO · ULTRA`,
deducidas por proporción).

> **Lo que se encuadra es lo que sale.** Desde el 2026-11-23 el recorte va
> **clavado**: ocupa exactamente el alto de la pieza, con su borde superior arriba
> del todo, aunque eso agrande el sujeto. El formato solo decide la posición
> horizontal. Si la pieza es más estrecha que el marco de su banda, el recorte se sale
> por los lados, igual que en el encuadre: nada obliga a que quepa a lo ancho.

**Excepciones, por decisión del diseñador:** las siluetas (`maskRect`
sin `maskCircle`) siguen con su `fill` y su anclaje, porque el sujeto se sale del marco
a propósito; MOD N y PERFIL tienen maquetación propia. Sin recorte, el `fill` de
siempre.

**Franja de clavado.** Por defecto, la pieza entera. AD PAUSE (37 px más abajo, por la
pastilla de publicidad) y DEST. DOBLE 4 (debajo de la franja verde del texto) llevan
`recorteClavado: {y, h}` medido por el diseñador. No se deriva de la `focusZone`:
muchos formatos la tienen más baja y en ellos la regla es la pieza entera.

**Siluetas: se pega el píxel, no el marco.** Arriba va lo más bajo entre el borde del
recorte y el primer píxel opaco. Si el recorte empieza en zona transparente, pegar el
marco dejaba la cabeza separada del borde.

**MOD N** coloca el sujeto relativo a su recorte 16:9 (no con un porcentaje fijo, que
solo valía para un asset) y su IMAGEN BLUR va enlazada al sujeto.

Antes regía "el recorte manda en QUÉ se ve; el `fill` del formato, en CUÁNTO y DÓNDE",
y medido con Celeste el recorte acababa un 8 % por debajo del borde en casi todos los
formatos y encogido al 54–88 % en CARÁTULA, CARTEL, MOVIL MUX FONDO o
Cabecera-Detalle-Movil. El diseñador lo vio como un error: si decide cuánto se ve, debe
verse eso.

Sigue habiendo **un solo camino** (`_applySubject`): el clavado es la misma fórmula con
otros dos parámetros. Hubo un segundo algoritmo que, con recorte, hacía un cover
genérico y tiraba el `fill` afinado (AD PAUSE pasaba de 145 % a 48 %). Si alguna vez
vuelves a ver dos caminos para colocar el sujeto, es un bug, no un diseño.

**No hay margen superior mínimo, y es deliberado.** Siluetas, FANART MÓVIL y PERFIL
colocan el sujeto a ras del borde porque ESE es el diseño. Está documentado en
`auto-layout.js` para que no se reponga por intuición.

## Cómo se prueba

No se prueba "a ojo" ni se pide al usuario que mire. Hay un runner que arranca un
servidor, inyecta un harness en la app, abre Chrome y recoge lo que el harness reporta.
Está en `.claude/tools/run.sh` (copia local, no versionada).

```bash
~/.adaptator/run.sh salida.txt harness.js
```

Dos cosas que están ahí porque costaron caras:

- **Token único por ejecución.** Una pestaña vieja contamina los resultados.
- **Rompecachés en todas las URL de `assets/`.** Sin él Chrome sirve el JS viejo de su
  caché heurística **sin revalidar**, y mides código que ya no existe.

Al medir, compara el mismo caso en dos estados; no compares dos casos que puedan estar
los dos atascados en el mismo modo cacheado.

## Publicar

`main` vive en el worktree **`00 PROYECTO SEPTIEMBRE`**; el desarrollo, en
**`00 PROYECTO NOVIEMBRE`**. Publicar es: fusionar en `main` *allí*, empujar, y Pages
reconstruye en ~15 s.

Se verifica **sobre el sitio en vivo**, no sobre el repo: descargar el JS publicado con
rompecachés y comprobar marcadores (número de formatos en `BIG_LAYOUT`, bandas,
ausencia de código que se quitó), y que coincida byte a byte con `main`.

URL pública: https://lesbeziers.github.io/ADAPTATOR/

## Afiliaciones y su faldón

Modalidad de 19 formatos (2026-12-02). Todo sale de **una sola tabla**,
`AFILIACIONES` (`state.js`): tamaño, pastilla, nombre completo, nombre de
exportación (es el `id`, fijado por los peticionarios) y faldón.

Cada formato lleva encima de todo un **faldón comercial** (`faldones.js`): un PNG
del tamaño exacto de la pieza, transparente salvo el faldón, en
`assets/img/faldones/`. Se pinta en (0,0) a tamaño completo en el editor, en VER
TODAS y en lo exportado; está **bloqueado** (los clics lo atraviesan). El precio
(9,99 / 4,99) es **uno por proyecto** (`State.precioAfiliacion`) y se elige en el
panel de Modalidades. Rediseñar el faldón = sustituir los PNG con el mismo nombre.

Pendiente: zonas `_TRAD` y `BIG_LAYOUT` de los 19 formatos, con el diseñador.

## Modo de fallo recurrente

**Las listas enumeradas repetidas a mano.** Es el error que más veces ha vuelto: la
misma lista de formatos o la misma decisión escrita en dos sitios, que se desincronizan
y el síntoma aparece en un solo formato, el único donde los dos valores diferían. Si
te encuentras repitiendo una lista, **resuélvela en un único sitio** (así nació
`_resolverTextZone`, que unificó la elección de `textZone` entre `applyToFormat` y
`repositionTextComp`).

Las composiciones de texto que hornea un lienzo maestro (TEXTO H/V, COM TITULO H,
Tittle 1x1) viven en `COMPOSICIONES_TEXTO` (`state.js`). Añadir una es añadir una
entrada ahí, no buscar los doce sitios donde antes se enumeraban.

## Cómo trabajar aquí

- **Medir, no suponer.** Las dos veces que se dio por buena una hipótesis sin medirla,
  era falsa. Un cambio global basado en UN pantallazo rompió toda la automaquetación.
- **Un formato a la vez.** El diseñador describe y mide en lenguaje de diseño; se
  deriva la configuración y se verifica antes de pasar al siguiente.
- **Cambios acotados.** Nunca un cambio global por un caso observado.
- **Los comentarios son parte del código.** Aquí explican *por qué* un número es ese
  número y de qué medición sale. Si cambias el comportamiento, el comentario que lo
  justificaba miente: actualízalo o bórralo.
