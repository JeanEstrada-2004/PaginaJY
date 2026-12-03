# Hospital 3D — guía de mantenimiento

Sección «Un hospital, sistema por sistema» del Home: un hospital modelado en
Blender que se equipa sistema por sistema mientras se hace scroll. Este documento
explica dónde está cada cosa y cómo cambiarla sin romper el resto.

## Cómo funciona, en una línea

La posición del scroll se convierte en un número **s de 0 a 9** (las nueve etapas).
Todo lo que se ve — sistemas, cables, cámara, textos, etiquetas, progreso — se
calcula **solo a partir de s**. Por eso subir, bajar rápido, recargar a mitad o
cambiar el tamaño de la ventana siempre da el mismo resultado.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/components/Hospital3D.astro` | La sección: textos (también son la versión sin 3D), capas y estilos |
| `src/layouts/Base.astro` (script del `<head>`) | Pone `html.h3d-3d` antes del primer pintado si el 3D es posible |
| `src/scripts/hospital3d/cargador.ts` | Liviano (sin Three.js): decide la versión, guía los textos mientras carga y pide el 3D cerca de la sección |
| `src/scripts/hospital3d/montaje.ts` | Trae Three.js (carga diferida) y arma todo; lo usan el Home y el laboratorio |
| `src/scripts/hospital3d/etapas.ts` | **El guion**: textos, ritmo del scroll, tomas de cámara, aparición de sistemas, etiquetas |
| `src/scripts/hospital3d/narrativa.ts` | Textos, velos de lectura, progreso y foco de teclado (sin Three.js) |
| `src/scripts/hospital3d/direccion.ts` | Cámara por toma y zona de pantalla, y etiquetas sobre los equipos |
| `src/scripts/hospital3d/animacion.ts` | Estado de los 13 sistemas: fundidos, crecimiento de cables, encendidos, relojes |
| `src/scripts/hospital3d/recorrido.ts` | Grafo de las 32 rutas: metros de cable desde el origen hasta cada punto |
| `src/scripts/hospital3d/scrolly.ts` | Une el scroll (ScrollTrigger) con la escena; suaviza y deja de dibujar en reposo |
| `src/scripts/hospital3d/escena.ts` | Three.js: renderer, luz, sombra, oclusión, cámara y dibujo bajo demanda |
| `src/scripts/hospital3d/modelo.ts` | Carga el GLB (Meshopt), valida los grupos y agrupa mallas por material |
| `src/scripts/hospital3d/calidad.ts` | Perfiles alta / equilibrada / ligera |
| `src/scripts/hospital3d/sistemas.ts` | Nombres de los 13 sistemas y los 2 ambientes |
| `src/assets/hospital-3d/` | `hospital_jy.web.glb` (producción), `hospital_jy.web.json`, render de respaldo; `hospital_jy.glb` y `hospital_jy_metadata.json` son los originales (no se publican) |
| `src/laboratorio/hospital-3d.astro` + `src/scripts/hospital3d/laboratorio.ts` | Laboratorio con panel de pruebas: **solo existe con `npm run dev`** |

## Versiones de la sección (mejora progresiva)

| Situación | Qué ve el visitante |
|---|---|
| Sin JavaScript, sin WebGL 2, «reducir movimiento» o ahorro de datos | Lista normal: render de Blender fijo al costado y los 9 pasos con sus enlaces |
| Con 3D posible, mientras carga | Escena de pantalla completa con el render y los textos guiados por el scroll |
| 3D listo | Fundido al hospital 3D |
| Falla la descarga, el equipo no alcanza el nivel mínimo o se pierde la GPU | Vuelve al render con los textos guiados (sin mensajes para el visitante) |
| El módulo no llega a ejecutarse | Al terminar de cargar la página, vuelve a la lista normal |

## Carga

- Al abrir el Home solo se cargan ~6 KB (gzip) del cargador. Three.js + montaje
  (~185 KB gzip) y el GLB (~120 KB gzip, 660 KB sin comprimir) se piden en un
  momento libre después de la carga, y el 3D se arma cuando la sección está a
  ~1,2 pantallas.
- Además se arma solo en un momento libre unos segundos después de la carga, y
  siempre con el scroll quieto (`scripts/quieto.ts`); el armado se reparte en tareas
  cortas (`ceder.ts`) para que el scroll no se trabe.
- El GLB de producción está comprimido con Meshopt (decodificador incluido en
  Three.js, sin dependencias nuevas). Posiciones a 16 bits: diferencia máxima con
  el original de 1 mm.

## Perfiles de calidad (`calidad.ts`)

| Perfil | Nitidez máx. | Oclusión | Sombra | Etiquetas |
|---|---|---|---|---|
| Alta | 1,5 | Sí | 2048 | 3 |
| Equilibrada | 1,25 | No | 2048 | 3 |
| Ligera | 1 | No | 1024 | 1 |

Se parte de un nivel según el equipo (GPU por software → ligera; táctil con
pantalla chica → ligera; táctil grande → equilibrada; escritorio con 6+ núcleos →
alta) y se **confirma midiendo un cuadro real** al preparar. Un celular holgado
sube a equilibrada. Durante el recorrido, si va lento, baja **un** nivel **una**
vez (nunca sube y baja). Los umbrales están en `PRESUPUESTO`.

## Cambios frecuentes

- **Textos de una etapa:** `ETAPAS` en `etapas.ts` (título, texto, servicios con
  su `slug`, y `lado`: dónde va el texto en escritorio).
- **Cuánto scroll recibe cada etapa:** `RITMO` (pesos) y `UNIDAD_SVH`
  (escritorio) / `UNIDAD_SVH_RETRATO` (vertical).
- **Cámara:** `PLANOS` (qué caja del modelo encuadrar, azimut y elevación),
  `PLANOS_RETRATO` (versión vertical) y `TOMAS` (en qué tramo de s se sostiene
  cada plano y en qué zona de la pantalla va el hospital). La regla: en los
  acercamientos la caja llega hasta el borde del edificio del lado del texto.
- **Entrada «del plano al modelo» (etapa 1):** `PLANO` en `animacion.ts` (tramo de s
  en que la franja de luz sube del sótano al techo). Mientras dura, la oclusión
  ambiental se pausa (`escena.aoPausa`).
- **Cuándo aparece cada sistema:** `TRAMOS` (`desde`/`hasta` en s; `enciende`
  para pantallas e indicadores).
- **Etiquetas:** `ETIQUETAS` (texto, malla donde se ancla y tramo).
- Para ver encuadres y zonas: laboratorio → «Ver zonas de encuadre».

## Laboratorio

`npm run dev` y abrir `http://localhost:4321/laboratorio/hospital-3d/`. Panel:
modo scroll / inspección, saltar a etapas, control de progreso, forzar sistemas,
cámaras y exploración con el mouse, perfil de calidad, GLB original o comprimido
(`?glb=original`), sombras, oclusión, comparación con el render de Blender,
estadísticas, costo por cuadro y medición del recorrido completo.
Si Vite muestra «Outdated Optimize Dep» o el modelo no carga tras instalar o
importar algo nuevo, reiniciar `npm run dev`.

## Reemplazar el GLB

1. Exportar desde Blender con el script `JY_08_Exportacion_Web.py` (conservar los
   nombres `SYS_*`, `ROOM_*` y de las rutas).
2. Copiar `hospital_jy.glb` y `hospital_jy_metadata.json` a `src/assets/hospital-3d/`.
3. Comprimir:
   `npx @gltf-transform/cli@4 meshopt hospital_jy.glb hospital_jy.web.glb --level medium --quantize-position 16 --quantize-normal 10`
4. Regenerar `hospital_jy.web.json` desde los metadatos (solo `sistemas.*.mallas`,
   `rutas` y `camera_general`).
5. Abrir el laboratorio: la lista de avisos debe decir «Modelo y redes
   validados». Revisar `PLANOS`, `ETIQUETAS` y `RUTAS_INVERTIDAS` (en
   `recorrido.ts`) si cambió la geometría.

## Limitaciones conocidas

- Rendimiento medido solo en esta PC y en emulación de Chromium: **falta probar en
  celulares reales** antes de publicar.
- La preparación del 3D (evaluar Three.js) ocupa el procesador ~0,15 s en
  escritorio y ~1 s en un celular emulado lento, en un momento libre después de la
  carga.
- El hosting debe servir `.glb` (tipo `model/gltf-binary` u `octet-stream`);
  idealmente con gzip o brotli.
- La versión anterior en SVG está guardada en `_archivo/hospital-svg/` (con
  instrucciones para restaurarla).
