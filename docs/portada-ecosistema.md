# Portada · Ecosistema J&Y — guía de mantenimiento

Maqueta del isotipo (Blender) con las cuatro especialidades. Es la portada del Home
desde el 2026-11-29 (fase D). Laboratorio con panel: `npm run dev` → `/laboratorio/ecosistema/`.

## Carga

- Primero se pinta el render WebP (es la imagen principal de la página) y el texto.
- Después del evento `load`, en un momento libre, se piden Three.js (bloque compartido
  con el hospital 3D: se descarga una sola vez) y el GLB (~280 KB con gzip).
- La escena se arma con el scroll quieto (`scripts/quieto.ts`).
- La entrada se reproduce cuando el modelo está al menos 40 % a la vista.
- Pulsos ocasionales cada 5,2 s, como mucho 8 seguidos; vuelven al mover el cursor
  sobre la portada o cuando la portada vuelve a la vista. Fuera de pantalla no dibuja.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/components/PortadaEcosistema.astro` | Sección de portada clara (texto, acciones, modelo) |
| `src/components/Ecosistema.astro` | Render + lienzo 3D + rótulos con cables (funcionan sin JavaScript) |
| `src/scripts/ecosistema/datos.ts` | **Guion**: zonas, rótulos, orden y tiempos de la entrada, proyección de la cámara |
| `src/scripts/ecosistema/cargador.ts` | Liviano: decide si hay 3D, pide Three.js y el modelo, inicia la entrada al verse |
| `src/scripts/ecosistema/montaje.ts` | Entrada, pulsos ocasionales, paralaje del cursor, rótulos, perfiles de calidad |
| `src/scripts/ecosistema/motor.ts` | Three.js: escena, luz, sombra, oclusión, efectos de pulso y barrido |
| `src/assets/ecosistema/` | `ecosistema_jy.web.glb` y `.web.json` (web), render `.webp`; `ecosistema_jy.glb` y `_metadata.json` son los originales |
| `src/laboratorio/ecosistema.astro` | Laboratorio con panel (solo `npm run dev`) |

## Cambios frecuentes

- **Mover un rótulo:** `ZONAS[].rotulo` en `datos.ts` (% del render; `de` = por qué lado entra el cable).
- **Punto al que apunta el cable:** `ZONAS[].punto` (coordenadas del modelo).
- **Tiempos de la entrada:** `ENTRADA` y `ZONAS[].t`.
- **Luz:** constructor de `EscenaEco` en `motor.ts` (se ajustó comparando con el render: panel → «Render de Blender encima»).

## Reemplazar el modelo

1. Exportar desde Blender (script 06) y copiar `ecosistema_jy.glb` y `ecosistema_jy_metadata.json` a `src/assets/ecosistema/`.
2. `npx @gltf-transform/cli@4 meshopt ecosistema_jy.glb ecosistema_jy.web.glb --level high --quantize-position 16 --quantize-normal 10`
3. Regenerar `ecosistema_jy.web.json` (cámara, cajas y anclas de las zonas, rutas y terminales).
4. Convertir el render PNG a `ecosistema_jy_render.webp` (con transparencia, mismo encuadre).
5. En el laboratorio: «Modelo validado» en el panel y revisar los rótulos.

Evidencias de la fase A: `Animaciones/Ecosistema_JY/Validacion_Fase_A/`.
