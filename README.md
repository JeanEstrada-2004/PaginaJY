# Web de J&Y Ingenieros Consultores — propuesta 2026

Sitio estático hecho con [Astro](https://astro.build). El resultado es HTML, CSS e
imágenes que se suben a cualquier hosting, igual que la web anterior, sin servidor
especial ni base de datos.

Concepto visual: **«Infraestructura conectada»**. Las trazas de circuito del logo
(líneas paralelas, quiebres a 45° y nodos de anillo) conectan todo el sitio sobre una
base blanca y azul marino.

## Cómo trabajar

Requiere Node.js 18 o superior.

```bash
npm install        # una sola vez
npm run dev        # vista local en http://localhost:4321
npm run build      # genera la carpeta dist/ lista para subir
npm run preview    # revisa dist/ antes de publicar
```

## Páginas

| Ruta | Qué es |
|---|---|
| `/` | Inicio: portada con el Ecosistema J&Y en 3D, fortalezas, especialidades, hospital 3D por scroll, proyectos, sectores, mapa, partners, contacto y soporte |
| `/nosotros/` | Trayectoria, misión, visión, valores, a quién servimos, forma de trabajo |
| `/servicios/` | Red de capacidades (mapa de nodos) y las cuatro áreas |
| `/servicios/[servicio]/` | Ficha de cada servicio (25 fichas desde una sola plantilla; CCTV es la más completa) |
| `/proyectos/` | Portafolio con filtro por sector (acepta `?sector=salud`) |
| `/proyectos/[cliente]/` | Caso de cada cliente del registro (42, una plantilla) |
| `/partners/` | Representaciones, certificaciones, plataformas y aliados |
| `/contacto/` | Formulario que abre WhatsApp, datos de contacto y acceso al HelpDesk |
| `/helpdesk/` | Puente hacia el sistema de tickets existente |

## Dónde se cambia cada cosa

| Quiero cambiar… | Archivo |
|---|---|
| Teléfono, WhatsApp, correos, dirección, horario, menú | `src/data/site.ts` → `EMPRESA`, `NAV` |
| Texto base de los servicios (Brochure) | `src/data/site.ts` → `LINEAS`, `DETALLES` |
| Fichas de servicio (soluciones, componentes, marcas, foto) | `src/data/catalogo.ts` → `SERVICIOS` |
| Clientes y trabajos | `src/data/site.ts` → `REGISTRO` (sector y ubicación por cliente) |
| Contexto de los casos destacados | `src/data/catalogo.ts` → `DESTACADOS` |
| Partners | `src/data/site.ts` → `CERTIFICACIONES`, `REPRESENTACIONES`; roles en `catalogo.ts` → `PARTNERS` |
| Portada (Ecosistema 3D): rótulos, tiempos de la entrada | `src/scripts/ecosistema/datos.ts` (guía en `docs/portada-ecosistema.md`) |
| Hospital 3D: textos, ritmo, cámaras, etiquetas | `src/scripts/hospital3d/etapas.ts` (guía completa en `docs/hospital-3d.md`) |
| Regiones del mapa | `src/data/site.ts` → `MAPA` |
| Créditos de imágenes | `src/data/catalogo.ts` → `CREDITOS` |
| Colores, tipografía, botones, etiquetas | `src/styles/global.css` (variables al inicio) |

Los proyectos se relacionan solos con los servicios: cada servicio tiene un `patron`
(palabras clave) que se busca en los trabajos del registro. Si se agrega un cliente a
`REGISTRO`, aparece en Proyectos, en su caso propio y en las fichas de los servicios
que mencione.

## Fondos vivos

Se ponen con `data-fondo="nombre"` en cualquier sección (código en `src/scripts/fondos.ts`):

| Nombre | Dónde se usa hoy |
|---|---|
| `fibra` | Guardado (la portada ahora es clara, con el Ecosistema 3D) |
| `red` | Guardado para más adelante (el hospital ahora es 3D) |
| `circuito` | Contacto final, Partners, misión y visión, «Dónde se aplica» |
| `relieve`, `puntos` | Guardados para más adelante |

Con `data-fondo-tono="claro"` se dibujan para fondo blanco.

## Pendiente de confirmar con la empresa

1. **Número de WhatsApp.** Hoy apunta al fijo `054-718200`, igual que la web anterior.
   Si hay un celular de WhatsApp Business, se cambia en `EMPRESA.whatsapp`.
2. **Logos de clientes y fabricantes.** Hoy aparecen como texto. Si se confirma el
   permiso, se pueden añadir.
3. **Servicios sin proyecto registrado** (vías, movimiento de tierras, aire
   acondicionado, domótica, paneles solares). Figuran porque están en el brochure 2024;
   se quitan de `SERVICIOS` si ya no se ofrecen.
4. **Fotos reales.** Las fotos actuales son de bancos de imágenes con licencia libre
   (ver `/creditos/`) y están marcadas como ilustrativas. Los casos de proyecto muestran
   la galería como pendiente hasta tener fotos de obra.
5. **Hitos con fecha.** La línea de tiempo de Nosotros solo fecha la fundación (2007)
   y el año actual; los hitos intermedios necesitan fechas de la empresa.
6. **Arquero.** Figura como representación oficial (CV 2024) sin descripción del
   rubro; conviene confirmarlo.
7. **Publicación.** El HelpDesk vive en `jy-ingenieros.com/erp-jy/ticket/`. Al subir
   esta web hay que hacerlo sin borrar esa carpeta del servidor.

## Accesibilidad y movimiento

Todas las animaciones respetan la opción del sistema «reducir movimiento»: el hospital
y el mapa se muestran completos y estáticos. El contenido también se lee sin
JavaScript (el filtro de proyectos muestra todo).

## Hospital 3D y laboratorio

La sección del hospital usa Three.js con carga diferida y tiene versiones de
respaldo sin JavaScript, sin WebGL y con movimiento reducido. Mantenimiento,
perfiles de calidad y cómo reemplazar el modelo: `docs/hospital-3d.md`.

El laboratorio (`/laboratorio/hospital-3d/`) solo existe con `npm run dev`; no se
genera en `npm run build`. Para revisar la versión de producción:
`npm run build` y luego `npm run preview`.

## Carpetas

- `src/data/` — contenido (`site.ts`: datos de la empresa; `catalogo.ts`: fichas derivadas).
- `src/components/` — piezas reutilizables (hero, hospital, mapa, tarjetas, trazas…).
- `src/pages/` — una página por ruta; `[slug].astro` son plantillas.
- `src/scripts/` — `chrome.ts` (común), `home.ts` (coreografía del Home), `ecosistema/` (portada 3D) y `hospital3d/`.
- `_fuentes-img/portada/` — imagen original de la portada anterior (edificio); esa portada está guardada en `_archivo/portada-edificio/`.
- `public/img/` — imágenes optimizadas que se publican; cada una lleva su `.json` de procedencia.
- `src/scripts/hospital3d/` y `src/assets/hospital-3d/` — motor y modelo del hospital 3D.
- `src/scripts/ecosistema/` y `src/assets/ecosistema/` — motor y modelo de la portada (Ecosistema J&Y).
- `src/laboratorio/` — laboratorios del hospital 3D, de la portada y de tipografía (solo desarrollo).
- `docs/` — documentación técnica.
- `_archivo/hospital-svg/` — la sección anterior del hospital en SVG, guardada para poder restaurarla (no se publica).
