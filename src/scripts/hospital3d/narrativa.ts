// Hospital 3D · capa narrativa (sin Three.js).
// Textos, velos de lectura e indicador de progreso según la posición s. Funciona
// sola mientras el modelo carga (o si el 3D falla, sobre el render de Blender) y
// la usa la dirección visual cuando el 3D está listo: un solo dueño a la vez.
import { ETAPAS, N_ETAPAS, ventanaTexto, type Lado } from './etapas';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const suave = (v: number) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};
const entre = (s: number, a: number, b: number) => suave((s - a) / (b - a));

export type Caja2D = { x: number; y: number; w: number; h: number };

export interface DomNarrativa {
  /** Escenario fijo (mide la pantalla y contiene las capas). */
  escenario: HTMLElement;
  /** Un bloque de texto por etapa, en el mismo orden. */
  textos: HTMLElement[];
  velos: Partial<Record<'izq' | 'der' | 'arriba' | 'abajo', HTMLElement>>;
  avance?: HTMLElement | null;
  puntos?: HTMLElement[];
}

export class Narrativa {
  /** Pantalla vertical: texto abajo y hospital arriba. Se mide al cambiar de tamaño. */
  retrato = false;
  ancho = 1;
  alto = 1;
  /** Cajas de los textos sin desplazamiento (px del escenario). */
  cajas: (Caja2D | null)[] = [];
  /** Opacidad actual de cada texto. */
  opacidades: number[] = ETAPAS.map(() => 0);
  /** Al enfocar con el teclado un enlace de una etapa oculta, se pide llevar el scroll a esa etapa. */
  alEnfocar?: (etapa: number) => void;

  constructor(readonly dom: DomNarrativa) {
    dom.textos.forEach((t, i) =>
      t.addEventListener('focusin', () => {
        if (this.opacidades[i] < 0.9) this.alEnfocar?.(i);
      }),
    );
    this.medir();
  }

  /** Mide pantalla y textos. Solo al cambiar de tamaño o al cargar la tipografía. */
  medir() {
    const base = this.dom.escenario.getBoundingClientRect();
    this.ancho = Math.max(1, base.width);
    this.alto = Math.max(1, base.height);
    // mismo criterio que el CSS (@media max-aspect-ratio: 9/10)
    this.retrato = matchMedia('(max-aspect-ratio: 9/10)').matches;
    this.cajas = this.dom.textos.map((t) => {
      const prev = t.style.transform;
      t.style.transform = 'none';
      const r = t.getBoundingClientRect();
      t.style.transform = prev;
      return r.width ? { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height } : null;
    });
  }

  /** Fracción del alto ocupada por los títulos de arriba (inicio y cierre). */
  get despeje() {
    if (this.retrato) return 0;
    let d = 0;
    ETAPAS.forEach((e, i) => {
      const c = this.cajas[i];
      if (e.lado === 'arriba' && c) d = Math.max(d, (c.y + c.h) / this.alto + 0.025);
    });
    return d;
  }

  /** En pantallas verticales: dónde empieza el texto de una etapa (fracción del alto). */
  techoTexto(etapa: number) {
    const c = this.cajas[Math.min(ETAPAS.length - 1, Math.max(0, etapa))];
    return c ? Math.min(0.82, Math.max(0.45, c.y / this.alto - 0.02)) : 0.6;
  }

  aplicar(s: number) {
    const velo: Record<string, number> = { izq: 0, der: 0, arriba: 0, abajo: 0 };
    ETAPAS.forEach((e, i) => {
      const t = this.dom.textos[i];
      const [a, b] = ventanaTexto(i);
      const entra = entre(s, a, a + 0.1);
      const sale = entre(s, b - 0.08, b);
      const o = entra * (1 - sale);
      this.opacidades[i] = o;
      // entra subiendo y sale subiendo: mientras se lee, el texto está quieto
      const lado: Lado | 'abajo' = this.retrato ? 'abajo' : e.lado;
      const dx = lado === 'izq' || lado === 'izq-arriba' ? -18 : lado === 'der' ? 18 : 0;
      const dy = (1 - entra) * 26 - sale * 22;
      t.style.opacity = o.toFixed(3);
      t.style.setProperty('--dx', `${((1 - entra) * dx).toFixed(1)}px`);
      t.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      // invisibles no reciben clics, pero sí foco de teclado (que trae su etapa)
      t.classList.toggle('is-activo', o > 0.5);
      const v = lado === 'izq-arriba' ? 'izq' : lado;
      velo[v] = Math.max(velo[v], o);
    });
    for (const [lado, el] of Object.entries(this.dom.velos)) if (el) el.style.opacity = (velo[lado] ?? 0).toFixed(3);
    if (this.dom.avance) this.dom.avance.style.transform = `scaleY(${(s / N_ETAPAS).toFixed(4)})`;
    this.dom.puntos?.forEach((p, i) => {
      p.classList.toggle('is-hecho', s >= i + 0.1);
      p.classList.toggle('is-on', s >= i && s < i + 1);
    });
  }
}
