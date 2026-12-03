// Hospital 3D · recorrido real de las redes (sin Three.js).
// Con las 32 rutas de los metadatos arma el grafo de cada red (dónde termina
// cada cable y sobre qué otro cable cae) y calcula, para cualquier punto, cuántos
// metros de cable lo separan del origen: los racks en la red de datos y la base
// del montante en el BMS. El cable se dibuja hasta donde llega esa distancia, así
// que crece en el sentido real aunque una derivación salga a mitad de un tramo.
import type { Ruta } from './modelo';

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * Rutas cuyos puntos vienen en sentido contrario al de sus equivalentes de los
 * otros pisos. Se invierten UNA vez, aquí, antes de medir longitudes. Con el
 * grafo el sentido de dibujo sale de las conexiones, pero la longitud medida
 * (aS) queda coherente con el resto de la red.
 */
export const RUTAS_INVERTIDAS = new Set(['JY_AG_NET_P00_Principal_01']);

export interface Linea {
  nodo: string;
  puntos: V3[];
  /** Longitud acumulada en cada punto. */
  s: number[];
  largo: number;
  /** Puntos de entrada (s, metros desde el origen de la red). */
  entradas: [number, number][];
}

/** Proyección de un punto sobre una polilínea: distancia y longitud acumulada. */
export function proyectar(l: Pick<Linea, 'puntos' | 's'>, p: V3) {
  let mejor = { d: Infinity, s: 0 };
  for (let i = 0; i < l.puntos.length - 1; i++) {
    const a = l.puntos[i];
    const ab = sub(l.puntos[i + 1], a);
    const L2 = dot(ab, ab) || 1e-9;
    const k = Math.min(1, Math.max(0, dot(sub(p, a), ab) / L2));
    const q: V3 = [a[0] + ab[0] * k, a[1] + ab[1] * k, a[2] + ab[2] * k];
    const d = dist(p, q);
    if (d < mejor.d) mejor = { d, s: l.s[i] + k * Math.sqrt(L2) };
  }
  return mejor;
}

/** Metros de cable desde el origen hasta la posición s de la línea. */
export const llegada = (l: Linea, s: number) => l.entradas.reduce((m, [se, te]) => Math.min(m, te + Math.abs(s - se)), Infinity);

export interface Red {
  lineas: Map<string, Linea>;
  /** Metros hasta el punto más lejano: el avance va de 0 a este valor. */
  total: number;
  /** Metros de cable desde el origen hasta el punto de la red más cercano a p. */
  llegadaEn: (p: V3) => number;
  avisos: string[];
}

/**
 * @param rutas rutas de una sola red
 * @param origen qué rutas parten del origen (en su punto inicial)
 */
export function armarRed(rutas: Ruta[], origen: (r: Ruta) => boolean, tolerancia = 0.08): Red {
  const avisos: string[] = [];
  const lineas = new Map<string, Linea>();
  for (const r of rutas) {
    const puntos = (RUTAS_INVERTIDAS.has(r.nodo) ? [...r.puntos].reverse() : r.puntos) as V3[];
    const s = [0];
    for (let i = 1; i < puntos.length; i++) s.push(s[i - 1] + dist(puntos[i - 1], puntos[i]));
    lineas.set(r.nodo, { nodo: r.nodo, puntos, s, largo: s[s.length - 1], entradas: [] });
  }
  // Nodos del grafo: (línea, s). Uniones: un extremo de una línea que cae sobre otra.
  type Nodo = { l: Linea; s: number; t: number; hecho: boolean };
  const nodos: Nodo[] = [];
  const nodo = (l: Linea, s: number) => {
    const n = { l, s, t: Infinity, hecho: false };
    nodos.push(n);
    return n;
  };
  const uniones: [Nodo, Nodo][] = [];
  const ls = [...lineas.values()];
  for (const a of ls) {
    for (const [sa, pa] of [
      [0, a.puntos[0]],
      [a.largo, a.puntos[a.puntos.length - 1]],
    ] as [number, V3][]) {
      for (const b of ls) {
        if (b === a) continue;
        const p = proyectar(b, pa);
        if (p.d < tolerancia) uniones.push([nodo(a, sa), nodo(b, p.s)]);
      }
    }
  }
  for (const r of rutas) if (origen(r)) nodo(lineas.get(r.nodo)!, 0).t = 0;

  // Dijkstra: dentro de una línea el costo es la distancia a lo largo de ella; una unión cuesta 0
  for (;;) {
    let u: Nodo | null = null;
    for (const n of nodos) if (!n.hecho && n.t < (u?.t ?? Infinity)) u = n;
    if (!u) break;
    u.hecho = true;
    for (const v of nodos) {
      if (v.hecho) continue;
      if (v.l === u.l) v.t = Math.min(v.t, u.t + Math.abs(v.s - u.s));
    }
    for (const [a, b] of uniones) {
      if (a === u && !b.hecho) b.t = Math.min(b.t, u.t);
      if (b === u && !a.hecho) a.t = Math.min(a.t, u.t);
    }
  }
  for (const n of nodos) if (Number.isFinite(n.t)) n.l.entradas.push([n.s, n.t]);
  // Quitar entradas repetidas o cubiertas por otra (otra llega antes a ese punto)
  for (const l of lineas.values()) {
    l.entradas = l.entradas.filter(
      ([s, t], i) => !l.entradas.some(([s2, t2], j) => j !== i && t2 + Math.abs(s - s2) < t - 1e-4) &&
        l.entradas.findIndex(([s2, t2]) => Math.abs(s2 - s) < 1e-3 && Math.abs(t2 - t) < 1e-4) === i,
    );
  }
  let total = 0;
  for (const l of ls) {
    if (!l.entradas.length) {
      avisos.push(`${l.nodo}: no se conecta con el origen`);
      l.entradas.push([0, 0]);
    }
    // el punto más lejano está en un extremo o entre dos entradas
    const cand = [0, l.largo, ...l.entradas.map((e) => e[0])].sort((x, y) => x - y);
    for (let i = 0; i < cand.length; i++) {
      total = Math.max(total, llegada(l, cand[i]));
      if (i) total = Math.max(total, llegada(l, (cand[i] + cand[i - 1]) / 2));
    }
  }
  const llegadaEn = (p: V3) => {
    let mejor = { d: Infinity, t: 0 };
    for (const l of ls) {
      const q = proyectar(l, p);
      if (q.d < mejor.d) mejor = { d: q.d, t: llegada(l, q.s) };
    }
    return mejor.t;
  };
  return { lineas, total, llegadaEn, avisos };
}
