// Ecosistema J&Y (portada) · datos y guion. Sin Three.js: lo usan también el
// componente Astro (para ubicar los rótulos sobre el render sin JavaScript) y el
// cargador liviano.
import meta from '../../assets/ecosistema/ecosistema_jy.web.json';

export type V3 = [number, number, number];
export interface Meta {
  camara: { position: V3; target: V3; up: V3; ortho_scale_blender: number; aspect: number };
  zonas: Record<string, { nodo: string; min: V3; max: V3; ancla: V3 }>;
  rutas: { nodo: string; puntos: V3[] }[];
  terminales: { nodo: string; centro: V3 }[];
}
export const META = meta as unknown as Meta;

/** Proporción del render de Blender (2000 × 1800): el lienzo 3D usa la misma. */
export const ASPECTO = META.camara.aspect;

export type IdZona = 'TIC' | 'ELECTRICIDAD' | 'CIVIL' | 'SEGURIDAD';

export interface Zona {
  id: IdZona;
  /** Para los enlaces y los íconos (mismos ids que /servicios/#…). */
  slug: 'infraestructura' | 'electricidad' | 'construccion' | 'seguridad';
  titulo: [string, string];
  href: string;
  /** Punto del modelo al que apunta el cable del rótulo (coordenadas glTF). */
  punto: V3;
  /**
   * Dónde entra el cable al rótulo, en % del cuadro del render, y por qué lado:
   * 'izq' (el rótulo queda a la derecha del punto), 'der' (queda a la izquierda)
   * o 'arriba-der' (el cable entra por arriba, cerca de su extremo derecho).
   */
  rotulo: { x: number; y: number; de: 'izq' | 'der' | 'arriba-der' };
  /** Barrido de encendido: de qué extremo a qué extremo de la zona (coordenadas glTF, en el piso). */
  barrido: [V3, V3];
  /** Cuándo empieza su encendido en la entrada (ms). */
  t: number;
}

const z = META.zonas;
const centro = (id: string, y = 0.3): V3 => [(z[id].min[0] + z[id].max[0]) / 2, y, (z[id].min[2] + z[id].max[2]) / 2];

/**
 * Orden de encendido: la señal llega por las pistas de la derecha a la zona TIC
 * (el extremo de la J más cercano a los terminales), corre por el brazo azul hasta
 * electricidad y obras civiles, y por la pista corta llega a seguridad (la C).
 */
export const ZONAS: Zona[] = [
  {
    id: 'TIC',
    slug: 'infraestructura',
    titulo: ['Infraestructura', 'y equipamiento TIC'],
    href: '/servicios/#infraestructura',
    punto: [2.49, 0.55, -0.75],
    rotulo: { x: 93, y: 73.5, de: 'arriba-der' },
    barrido: [[2.5, 0.3, -1.45], [2.5, 0.3, 0.35]],
    t: 1150,
  },
  {
    id: 'SEGURIDAD',
    slug: 'seguridad',
    titulo: ['Seguridad', 'electrónica'],
    href: '/servicios/#seguridad',
    punto: [0.35, 0.45, 0.3],
    rotulo: { x: 31, y: 41, de: 'der' },
    barrido: [[-0.2, 0.3, -0.3], [1.5, 0.3, 2.45]],
    t: 1350,
  },
  {
    id: 'ELECTRICIDAD',
    slug: 'electricidad',
    titulo: ['Electricidad', 'y automatización'],
    href: '/servicios/#electricidad',
    punto: [2.48, 0.5, 1.2],
    rotulo: { x: 76, y: 89.5, de: 'arriba-der' },
    barrido: [[2.5, 0.3, 0.35], [2.5, 0.3, 2.05]],
    t: 1550,
  },
  {
    id: 'CIVIL',
    slug: 'construccion',
    titulo: ['Construcción', 'y obras civiles'],
    href: '/servicios/#construccion',
    punto: centro('CIVIL', 0.45),
    rotulo: { x: 17, y: 82, de: 'der' },
    barrido: [[2.85, 0.3, 2.9], [-0.35, 0.3, 3.0]],
    t: 1750,
  },
];

/* ---------- Guion de la entrada (ms desde que el 3D está listo) ---------- */
export const ENTRADA = {
  /** Fundido del render de Blender al lienzo 3D. */
  fundido: 350,
  /** Pulso por pista: [inicio, duración]. Las tres largas vienen de arriba; las cortas, de la derecha. */
  pulsos: [
    [120, 1150],
    [230, 1150],
    [340, 1150],
    [420, 760],
    [520, 760],
    [600, 760],
  ] as [number, number][],
  /** Duración del barrido de cada zona. */
  barrido: 900,
  /** Cuando ya terminó todo. */
  fin: 2900,
};

/* ---------- Rótulos: cable con quiebre a 45° (como las pistas del logo) ---------- */
/** Tamaño del render en px: el SVG de los cables usa este sistema de coordenadas. */
export const RENDER = { w: 2000, h: 1800 };

/**
 * Trazo del cable desde el rótulo (a) hasta el punto del modelo (b), en px del
 * render: tramos rectos y a 45°. Con `vertical`, sale de a hacia arriba o abajo
 * (rótulos donde el cable entra por arriba).
 */
export function cable(a: { x: number; y: number }, b: { x: number; y: number }, vertical = false) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const r = (n: number) => Math.round(n * 10) / 10;
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (vertical && Math.abs(dx) > Math.abs(dy)) {
    // un tramo corto vertical, la diagonal y lo que falte en horizontal
    const tramo = Math.min(30, Math.abs(dy) / 2);
    const y1 = a.y + sy * tramo;
    const x2 = a.x + sx * (Math.abs(dy) - tramo);
    return `M${r(a.x)} ${r(a.y)}V${r(y1)}L${r(x2)} ${r(b.y)}H${r(b.x)}`;
  }
  if (!vertical && Math.abs(dx) >= Math.abs(dy)) {
    const h = a.x + sx * (Math.abs(dx) - Math.abs(dy));
    return `M${r(a.x)} ${r(a.y)}H${r(h)}L${r(b.x)} ${r(b.y)}`;
  }
  const v = a.y + sy * (Math.abs(dy) - Math.abs(dx));
  return `M${r(a.x)} ${r(a.y)}V${r(v)}L${r(b.x)} ${r(b.y)}`;
}

/* ---------- Proyección (cámara ortográfica de Blender), sin Three.js ---------- */
const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Posición de un punto del modelo en % del cuadro del render (0–100). */
export function enCuadro(p: V3) {
  const c = META.camara;
  const f = unit(resta(c.target, c.position));
  const r = unit(cruz(f, c.up));
  const u = cruz(r, f);
  const w = c.ortho_scale_blender;
  const h = w / c.aspect;
  const d = resta(p, c.position);
  return { x: (punto(d, r) / w + 0.5) * 100, y: (0.5 - punto(d, u) / h) * 100 };
}
