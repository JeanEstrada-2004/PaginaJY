// Hospital 3D · enlace entre el scroll y la escena.
// ScrollTrigger da el progreso absoluto de la pista (0 a 1); el ritmo de cada
// etapa (etapas.ts) lo convierte en la posición del guion s (0 a 9). Cada cuadro,
// la posición mostrada se acerca suavemente a ese objetivo y todo se calcula a
// partir de ella: los sistemas (animacion.ts) y la composición (direccion.ts).
// No hay estados intermedios que puedan quedar mal si se baja o sube rápido, y al
// llegar al objetivo deja de dibujar.
import { ScrollTrigger } from '../chrome';
import type { Escena } from './escena';
import type { Animacion } from './animacion';
import type { Direccion } from './direccion';
import { N_ETAPAS, progresoDeS, sDeProgreso } from './etapas';

export interface OpcionesRecorrido {
  pista: HTMLElement;
  escena: Escena;
  animacion: Animacion;
  direccion: Direccion;
  /** Se llama tras cada actualización (panel de pruebas). */
  alterado?: () => void;
}

export class Recorrido {
  /** Posición mostrada y posición pedida (en etapas, 0 a 9). */
  s = 0;
  objetivo = 0;
  modo: 'scroll' | 'manual' = 'scroll';
  suavizar = true;
  /** Si es true, la cámara no sigue el guion (inspección con el mouse). */
  camaraLibre = false;
  private st: ScrollTrigger;
  private sucio = true;
  private previo = 0;
  private ro: ResizeObserver;
  private gancho = (t: number) => this.cuadro(t);

  constructor(readonly op: OpcionesRecorrido) {
    const header = () => document.querySelector<HTMLElement>('[data-header]')?.offsetHeight ?? 76;
    this.st = ScrollTrigger.create({
      trigger: op.pista,
      start: () => `top top+=${header()}`,
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (this.modo !== 'scroll') return;
        this.objetivo = sDeProgreso(self.progress);
        op.escena.pedir();
      },
    });
    // al cargar (o recargar a mitad de la sección) se arranca donde está el scroll, sin animar
    this.s = this.objetivo = sDeProgreso(this.st.progress);
    op.escena.ganchos.add(this.gancho);
    // teclado: enfocar un enlace de otra etapa lleva el scroll a esa etapa
    op.direccion.narrativa.alEnfocar = (i) => this.irA(i + 0.55);
    this.ro = new ResizeObserver(() => {
      op.direccion.narrativa.medir();
      this.sucio = true;
      op.escena.pedir();
    });
    this.ro.observe(op.direccion.narrativa.dom.escenario);
    op.escena.pedir();
  }

  /** Lleva la escena a s: en modo scroll desplaza la página; en modo manual solo la escena. */
  irA(s: number, inmediato = false) {
    const destino = Math.min(N_ETAPAS, Math.max(0, s));
    if (this.modo === 'scroll') {
      const y = this.st.start + progresoDeS(destino) * (this.st.end - this.st.start);
      const lenis = (window as any).__lenis;
      if (lenis) lenis.scrollTo(y, { immediate: inmediato });
      else window.scrollTo({ top: y, behavior: inmediato ? 'auto' : 'smooth' });
    } else {
      this.objetivo = destino;
      if (inmediato) this.s = destino;
      this.sucio = true;
      this.op.escena.pedir();
    }
  }

  /** Vuelve a calcular la escena aunque s no haya cambiado (p. ej. tras forzar partes). */
  refrescar() {
    this.sucio = true;
    this.op.escena.pedir();
  }

  set modoActual(m: 'scroll' | 'manual') {
    this.modo = m;
    if (m === 'scroll') this.objetivo = sDeProgreso(this.st.progress);
    this.refrescar();
  }

  private cuadro(t: number) {
    const dt = Math.min(0.1, (t - (this.previo || t)) / 1000);
    this.previo = t;
    const antes = this.s;
    if (this.suavizar) {
      // la escena sigue al scroll con un poco de retraso: se desliza en vez de saltar
      this.s += (this.objetivo - this.s) * (1 - Math.exp(-dt * 3.8));
      if (Math.abs(this.objetivo - this.s) < 0.0008) this.s = this.objetivo;
    } else this.s = this.objetivo;
    const sigue = this.s !== this.objetivo;
    if (this.s !== antes || this.sucio) this.actualizar();
    if (!sigue) this.previo = 0;
    return sigue;
  }

  private actualizar() {
    this.sucio = false;
    const r = this.op.animacion.aplicar(this.s);
    if (r.sombra) this.op.escena.sombra();
    this.op.escena.aoPausa = r.plano;
    this.op.direccion.aplicar(this.s, this.camaraLibre);
    this.op.alterado?.();
  }

  destruir() {
    this.op.direccion.narrativa.alEnfocar = undefined;
    this.st.kill();
    this.ro.disconnect();
    this.op.escena.ganchos.delete(this.gancho);
  }
}
