// Ecosistema J&Y (portada) · montaje: descarga el modelo, arma la escena y
// maneja la entrada, los rótulos, el paralaje del cursor y los pulsos ocasionales.
// Lo usan la portada y el laboratorio.
import * as THREE from 'three';
import { EscenaEco, cargarModelo, liberarModelo, type ModeloEco, type OpcionesEscena } from './motor';
import { ENTRADA, RENDER, ZONAS, cable, type IdZona } from './datos';

export type NombrePerfil = 'alta' | 'equilibrada' | 'ligera';
export const PERFILES: Record<NombrePerfil, OpcionesEscena> = {
  alta: { dprMax: 2, ao: true, sombra: 2048 },
  equilibrada: { dprMax: 1.75, ao: false, sombra: 2048 },
  ligera: { dprMax: 1.5, ao: false, sombra: 1024 },
};
/** Si un cuadro cuesta más que esto (ms), se baja un perfil al preparar. */
const PRESUPUESTO: Record<NombrePerfil, number> = { alta: 7, equilibrada: 9, ligera: Infinity };

export function perfilInicial(): NombrePerfil {
  const tactil = matchMedia('(pointer: coarse)').matches;
  if (tactil) return Math.min(screen.width, screen.height) < 600 ? 'ligera' : 'equilibrada';
  return (navigator.hardwareConcurrency || 4) >= 6 ? 'alta' : 'equilibrada';
}

const suave = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const campana = (t: number, centro: number, ancho: number) => Math.exp(-(((t - centro) / ancho) ** 2));

interface Anim {
  t0: number;
  dur: number;
  paso: (k: number, ms: number) => void;
  fin?: () => void;
}

export interface Montaje {
  escena: EscenaEco;
  modelo: ModeloEco;
  perfil: NombrePerfil;
  /** Reproduce la entrada desde el principio. */
  entrada(): void;
  /** Deja la escena en el instante t (ms) de la entrada, sin animar (laboratorio). */
  instante(t: number): void;
  /** Pulso suelto por una pista (y destello en su terminal). */
  pulso(i: number): void;
  /** Barrido de luz por una zona. */
  barrer(id: IdZona, brillo?: number): void;
  usarPerfil(p: NombrePerfil): void;
  ocasionales: boolean;
  paralaje: boolean;
  liberar(): void;
}

export interface OpcionesMontaje {
  /** Bytes del GLB o la promesa de su descarga. */
  glb: ArrayBuffer | Promise<ArrayBuffer>;
  perfil?: NombrePerfil;
  /** Laboratorio: no mide ni baja el perfil solo. */
  fijo?: boolean;
  /** Elemento que escucha el cursor (la sección completa). */
  zonaCursor?: HTMLElement;
}

export async function montar(raiz: HTMLElement, op: OpcionesMontaje): Promise<Montaje> {
  const cuadro = raiz.querySelector<HTMLElement>('[data-eco-cuadro]')!;
  const lienzo = raiz.querySelector<HTMLCanvasElement>('[data-eco-lienzo]')!;
  const modelo = await cargarModelo(await op.glb);
  let perfil = op.perfil ?? perfilInicial();
  const escena = new EscenaEco(lienzo, cuadro, PERFILES[perfil]);
  escena.agregar(modelo);

  // Preparar: compila los sombreadores (sin trabar el primer cuadro visible) y
  // confirma el perfil midiendo un cuadro real.
  escena.renderer.compile(escena.scene, escena.camara);
  if (!op.fijo) {
    let ms = escena.costo();
    while (ms > PRESUPUESTO[perfil] && perfil !== 'ligera') {
      perfil = perfil === 'alta' ? 'equilibrada' : 'ligera';
      escena.ajustes(PERFILES[perfil]);
      ms = escena.costo();
    }
  }

  /* ---------- Animaciones bajo demanda ---------- */
  const anims = new Set<Anim>();
  const animar = (dur: number, paso: Anim['paso'], fin?: () => void) => {
    const a: Anim = { t0: performance.now(), dur, paso, fin };
    anims.add(a);
    escena.pedir();
    return a;
  };
  escena.ganchos.add((t) => {
    for (const a of anims) {
      const ms = t - a.t0;
      const k = Math.min(1, Math.max(0, ms / a.dur));
      a.paso(k, ms);
      if (k >= 1) {
        anims.delete(a);
        a.fin?.();
      }
    }
    return anims.size > 0;
  });

  /* ---------- Estado de la entrada en el instante t ---------- */
  const COLOR_DESTELLO = new THREE.Color(1, 0.5, 0.2);
  const aplicarTerminales = () => {
    for (const tm of modelo.terminales)
      for (const m of tm.mats) m.emissive.copy(COLOR_DESTELLO).multiplyScalar(tm.destello * 1.3);
  };
  function instante(t: number) {
    modelo.terminales.forEach((tm) => (tm.destello = 0));
    modelo.pistas.forEach((p, i) => {
      const [ini, dur] = ENTRADA.pulsos[i] ?? [0, 1];
      const k = (t - ini) / dur;
      p.pulso.pos.value = -0.06 + k * 1.12;
      p.pulso.brillo.value = k > 0 && k < 1 ? Math.min(1, k * 8) * (1 - suave((k - 0.9) / 0.1)) : 0;
      if (p.llegada) p.llegada.destello = Math.max(p.llegada.destello, campana(t, ini + dur * 0.95, 220));
    });
    for (const z of ZONAS) {
      const b = modelo.zonas.get(z.id)?.barrido;
      if (!b) continue;
      const k = (t - z.t) / ENTRADA.barrido;
      b.pos.value = -0.25 + Math.min(1, Math.max(0, k)) * 1.5;
      b.brillo.value = k > 0 && k < 1 ? 0.85 * Math.min(1, k * 6) * (1 - suave((k - 0.8) / 0.2)) : 0;
      b.base.value = t >= ENTRADA.fin ? 1 : 0.12;
    }
    aplicarTerminales();
  }
  function reposo() {
    instante(ENTRADA.fin);
    modelo.pistas.forEach((p) => (p.pulso.brillo.value = 0));
    modelo.zonas.forEach((z) => {
      z.barrido.pos.value = 2;
      z.barrido.brillo.value = 0;
      z.barrido.base.value = 1;
    });
  }

  /* ---------- Rótulos: el cable sigue al punto del modelo ---------- */
  const cables = new Map<IdZona, SVGPathElement>();
  const nodos = new Map<IdZona, SVGGElement>();
  raiz.querySelectorAll<SVGPathElement>('[data-eco-cable]').forEach((el) => cables.set(el.dataset.ecoCable as IdZona, el));
  raiz.querySelectorAll<SVGGElement>('[data-eco-nodo]').forEach((el) => nodos.set(el.dataset.ecoNodo as IdZona, el));
  const puntos = new Map(ZONAS.map((z) => [z.id, new THREE.Vector3(...z.punto)]));
  let ultimoGiro = '';
  const trazar = () => {
    const clave = `${escena.giro.x.toFixed(3)},${escena.giro.y.toFixed(3)},${escena.ancho}`;
    if (clave === ultimoGiro) return;
    ultimoGiro = clave;
    const fx = RENDER.w / escena.ancho;
    const fy = RENDER.h / escena.alto;
    for (const z of ZONAS) {
      const p = escena.aPantalla(puntos.get(z.id)!);
      const b = { x: p.x * fx, y: p.y * fy };
      const a = { x: (z.rotulo.x / 100) * RENDER.w, y: (z.rotulo.y / 100) * RENDER.h };
      cables.get(z.id)?.setAttribute('d', cable(a, b, z.rotulo.de.startsWith('arriba')));
      nodos.get(z.id)?.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`);
    }
  };
  escena.despues.add(trazar);

  /* ---------- Paralaje del cursor (solo con mouse) ---------- */
  const destinoGiro = { x: 0, y: 0 };
  const conMouse = matchMedia('(pointer: fine)').matches;
  let ultimoT = 0;
  escena.ganchos.add((t) => {
    const dt = ultimoT ? Math.min(64, t - ultimoT) : 16;
    ultimoT = t;
    const k = 1 - Math.exp(-dt / 260);
    escena.giro.x += (destinoGiro.x - escena.giro.x) * k;
    escena.giro.y += (destinoGiro.y - escena.giro.y) * k;
    const sigue = Math.abs(destinoGiro.x - escena.giro.x) + Math.abs(destinoGiro.y - escena.giro.y) > 0.004;
    if (!sigue) ultimoT = 0;
    return sigue;
  });
  const zonaCursor = op.zonaCursor ?? raiz;
  const alMover = (e: PointerEvent) => {
    if (!m.paralaje || e.pointerType !== 'mouse') return;
    const r = zonaCursor.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    destinoGiro.x = THREE.MathUtils.clamp(nx, -1, 1) * 2.6;
    destinoGiro.y = THREE.MathUtils.clamp(ny, -1, 1) * -1.4;
    escena.pedir();
  };
  const alSalir = () => {
    destinoGiro.x = destinoGiro.y = 0;
    escena.pedir();
  };
  if (conMouse) {
    zonaCursor.addEventListener('pointermove', alMover, { passive: true });
    zonaCursor.addEventListener('pointerleave', alSalir);
  }

  /* ---------- Entrada ---------- */
  let entrando: Anim | null = null;
  const fundido = () => {
    raiz.classList.add('is-3d');
  };
  function entrada() {
    if (entrando) anims.delete(entrando);
    raiz.classList.remove('is-entra');
    void raiz.offsetWidth; // reinicia las animaciones CSS de los rótulos
    raiz.classList.add('is-entra');
    instante(0);
    entrando = animar(
      ENTRADA.fin,
      (_k, ms) => instante(ms),
      () => {
        entrando = null;
        reposo();
        programar();
      },
    );
    fundido();
  }

  /* ---------- Rótulo señalado: barrido en su zona ---------- */
  const barridos = new Map<IdZona, Anim>();
  function barrer(id: IdZona, brillo = 0.6) {
    const b = modelo.zonas.get(id)?.barrido;
    if (!b || entrando) return;
    const previo = barridos.get(id);
    if (previo) anims.delete(previo);
    barridos.set(
      id,
      animar(
        820,
        (k) => {
          b.pos.value = -0.25 + suave(k) * 1.5;
          b.brillo.value = brillo * Math.min(1, k * 6) * (1 - suave((k - 0.75) / 0.25));
        },
        () => {
          b.pos.value = 2;
          b.brillo.value = 0;
          barridos.delete(id);
        },
      ),
    );
  }
  const alSenalar = (e: Event) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-eco-zona]')?.dataset.ecoZona as IdZona | undefined;
    if (id) barrer(id);
  };
  raiz.addEventListener('pointerover', alSenalar);
  raiz.addEventListener('focusin', alSenalar);

  /* ---------- Pulsos ocasionales: de vez en cuando corre una señal ---------- */
  function pulso(i: number) {
    const p = modelo.pistas[i];
    if (!p) return;
    const dur = (ENTRADA.pulsos[i]?.[1] ?? 900) * 1.1;
    animar(
      dur,
      (k, ms) => {
        p.pulso.pos.value = -0.06 + k * 1.12;
        p.pulso.brillo.value = 0.85 * Math.min(1, k * 8) * (1 - suave((k - 0.9) / 0.1));
        if (p.llegada) {
          p.llegada.destello = 0.8 * campana(ms, dur * 0.95, 240);
          aplicarTerminales();
        }
      },
      () => {
        p.pulso.brillo.value = 0;
        if (p.llegada) p.llegada.destello = 0;
        aplicarTerminales();
      },
    );
  }
  // Para cuidar la batería: como mucho MAX_PULSOS seguidos; vuelven cuando el
  // visitante mueve el cursor sobre la portada o la portada vuelve a la vista.
  const MAX_PULSOS = 8;
  let reloj = 0;
  let siguiente = 0;
  let quedan = MAX_PULSOS;
  let estabaVisible = true;
  const recargar = () => (quedan = MAX_PULSOS);
  zonaCursor.addEventListener('pointermove', recargar, { passive: true });
  function programar() {
    clearTimeout(reloj);
    reloj = window.setTimeout(() => {
      const visible = escena.enPantalla;
      if (visible && !estabaVisible) recargar();
      estabaVisible = visible;
      if (m.ocasionales && visible && !entrando && quedan > 0) {
        quedan--;
        pulso(siguiente % modelo.pistas.length);
        siguiente += 2; // alterna entre el grupo de arriba y el de la derecha
        if (siguiente % modelo.pistas.length === 0) siguiente++;
      }
      programar();
    }, 5200);
  }

  const m: Montaje = {
    escena,
    modelo,
    perfil,
    entrada,
    instante: (t) => {
      if (entrando) anims.delete(entrando);
      entrando = null;
      fundido();
      if (t >= ENTRADA.fin) reposo();
      else instante(t);
      escena.pedir();
    },
    pulso,
    barrer,
    usarPerfil(p) {
      m.perfil = perfil = p;
      escena.ajustes(PERFILES[p]);
    },
    ocasionales: true,
    paralaje: conMouse,
    liberar() {
      clearTimeout(reloj);
      zonaCursor.removeEventListener('pointermove', alMover);
      zonaCursor.removeEventListener('pointerleave', alSalir);
      zonaCursor.removeEventListener('pointermove', recargar);
      raiz.removeEventListener('pointerover', alSenalar);
      raiz.removeEventListener('focusin', alSenalar);
      raiz.classList.remove('is-3d');
      escena.scene.remove(modelo.raiz);
      liberarModelo(modelo.raiz);
      escena.liberar();
    },
  };
  reposo();
  trazar();
  return m;
}
