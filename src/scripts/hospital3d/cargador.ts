// Hospital 3D · cargador (liviano: no trae Three.js).
// Mejora progresiva de la sección:
//   sin JS, sin WebGL, movimiento reducido o ahorro de datos → lista estática
//     con el render de Blender (sin la clase html.h3d-3d);
//   html.h3d-3d (la pone el <head> de Base.astro antes del primer pintado) →
//     escena fija con el render y los textos guiados por el scroll;
//   .is-listo → el hospital 3D reemplaza al render con un fundido.
// Three.js y el modelo se piden cerca de la sección (o en un momento libre tras
// la carga), nunca durante el primer pintado. Si algo falla, la sección se
// queda con el render y los textos: la información sigue disponible.
import { ScrollTrigger, motionOk } from '../chrome';
import { Narrativa } from './narrativa';
import { cuandoQuieto } from '../quieto';
import { progresoDeS, sDeProgreso } from './etapas';
import type { Montaje, OpcionesMontaje } from './montaje';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode) => r.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode) => Array.from(r.querySelectorAll<T>(s));

export interface OpcionesCargador extends Omit<OpcionesMontaje, 'alPerderContexto'> {
  /** Montar en cuanto se pueda, sin esperar a que la sección se acerque (laboratorio). */
  inmediato?: boolean;
  /** Se llama cada vez que el 3D queda listo (también tras recuperarse). */
  alMontar?: (m: Montaje) => void;
}

function webgl2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
function conexionLimitada() {
  const c = (navigator as any).connection;
  return !!c && (c.saveData || /(^|-)2g$/.test(c.effectiveType ?? ''));
}

export function iniciar(seccion: HTMLElement, op: OpcionesCargador = {}) {
  seccion.dataset.h3dVivo = '';
  const raiz = document.documentElement;
  if (!motionOk || conexionLimitada() || !webgl2()) {
    if (raiz.classList.contains('h3d-3d')) {
      raiz.classList.remove('h3d-3d');
      ScrollTrigger.refresh();
    }
    return;
  }
  if (!raiz.classList.contains('h3d-3d')) {
    raiz.classList.add('h3d-3d');
    ScrollTrigger.refresh();
  }

  const pista = $('[data-h3d-pista]', seccion);
  const narrativa = new Narrativa({
    escenario: $('[data-h3d-fijo]', seccion),
    textos: $$('[data-h3d-texto]', seccion),
    velos: Object.fromEntries($$('[data-velo]', seccion).map((v) => [v.dataset.velo!, v])),
    avance: seccion.querySelector<HTMLElement>('[data-h3d-avance]'),
    puntos: $$('[data-h3d-punto]', seccion),
  });
  const header = () => document.querySelector<HTMLElement>('[data-header]')?.offsetHeight ?? 76;

  /* Mientras no hay 3D (cargando o tras un fallo): solo textos sobre el render */
  let previo: ScrollTrigger | null = null;
  const conTextos = () => {
    previo?.kill();
    previo = ScrollTrigger.create({
      trigger: pista,
      start: () => `top top+=${header()}`,
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (self) => narrativa.aplicar(sDeProgreso(self.progress)),
      onRefresh: (self) => narrativa.aplicar(sDeProgreso(self.progress)),
    });
    narrativa.alEnfocar = (i) => {
      const st = previo!;
      const y = st.start + progresoDeS(i + 0.55) * (st.end - st.start);
      (window as any).__lenis?.scrollTo(y) ?? window.scrollTo({ top: y });
    };
    narrativa.aplicar(sDeProgreso(previo.progress));
  };
  // la altura de la pista ya la fijó el script en línea antes del primer pintado:
  // no hace falta recalcular todos los disparadores de la página
  conTextos();
  const remedir = () => {
    narrativa.medir();
    if (previo) narrativa.aplicar(sDeProgreso(previo.progress));
  };
  addEventListener('resize', remedir);
  document.fonts?.ready.then(remedir);

  /* Carga diferida del 3D */
  const modulo = () => import('./montaje');
  let montaje: Montaje | null = null;
  let intentando = false;
  const arrancar = async () => {
    if (intentando || montaje) return;
    intentando = true;
    try {
      const { montar } = await modulo();
      // armar la escena con el scroll quieto (mientras tanto se ve el render con sus textos)
      await cuandoQuieto();
      montaje = await montar(
        {
          pista,
          contenedor: $('[data-h3d-escena]', seccion),
          lienzo: $<HTMLCanvasElement>('[data-h3d-lienzo]', seccion),
          lineas: $<SVGSVGElement>('[data-h3d-lineas]', seccion),
          rotulos: $('[data-h3d-rotulos]', seccion),
          depuracion: seccion.querySelector<HTMLElement>('[data-h3d-depuracion]'),
        },
        narrativa,
        {
          ...op,
          alPerderContexto: () => {
            // el navegador quitó la GPU: volver al render con textos, sin errores visibles
            montaje?.destruir();
            montaje = null;
            seccion.classList.remove('is-listo');
            conTextos();
          },
        },
      );
      previo?.kill();
      previo = null;
      seccion.classList.add('is-listo');
      op.alMontar?.(montaje);
    } catch (e) {
      // queda la versión con el render: la información sigue disponible
      console.warn('[hospital 3D] se usa la versión sin 3D:', (e as Error).message);
      seccion.classList.add('is-sin3d');
    } finally {
      intentando = false;
    }
  };

  if (op.inmediato) {
    arrancar();
    return;
  }
  // precarga (módulo y modelo) en el siguiente momento libre: iniciar() ya corre después de la carga
  const libre = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 6000 }) : setTimeout(f, 2500));
  // Y se arma también en un momento libre, unos segundos después (cuando ya pasó
  // la entrada de la portada): así no coincide con el scroll hacia el hospital.
  libre(() =>
    modulo()
      .then((m) => m.precargar())
      .then(() => setTimeout(() => libre(() => arrancar()), 3500))
      .catch(() => {}),
  );
  // montaje cuando la sección está a poco más de una pantalla
  new IntersectionObserver(
    (entradas, io) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      io.disconnect();
      arrancar();
    },
    { rootMargin: '0px 0px 120% 0px' },
  ).observe(seccion);
}
