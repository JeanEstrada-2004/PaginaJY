// Ecosistema J&Y (portada) · cargador liviano (sin Three.js).
// Mientras llega el 3D se ve el render de Blender; Three.js y el modelo se piden
// después de cargar la página, para no competir con la imagen y el texto principales.
// Si algo falla, queda el render con sus rótulos (sin mensajes al visitante).
import glbUrl from '../../assets/ecosistema/ecosistema_jy.web.glb?url';
import type { Montaje } from './montaje';
import { cuandoQuieto } from '../quieto';

declare global {
  interface Window {
    /** Laboratorio: el montaje cuando está listo (o null si se quedó en el render). */
    __eco?: Promise<Montaje | null>;
  }
}

/** ¿Vale la pena el 3D? Lo decide el script del <head> (Base.astro) con la clase h3d-3d. */
const con3D = () => document.documentElement.classList.contains('h3d-3d');

function webglUtil() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    // GPU por software: el render se ve mejor que un 3D lento
    return !/swiftshader|llvmpipe|software|basic render/i.test(gpu);
  } catch {
    return false;
  }
}

function sinTresD(raiz: HTMLElement) {
  raiz.classList.add('is-entra');
  return null;
}

export function iniciar(raiz: HTMLElement) {
  raiz.dataset.ecoVivo = '';
  const lab = 'ecoLab' in raiz.dataset;
  if (!con3D() || !webglUtil()) {
    window.__eco = Promise.resolve(sinTresD(raiz));
    return;
  }
  // El 3D no compite con la carga de la página: se pide después del evento load,
  // en un momento libre (mientras tanto se ve el render, que es idéntico)
  const libre = new Promise<void>((ok) => {
    const pedir = () => ('requestIdleCallback' in window ? requestIdleCallback(() => ok(), { timeout: 800 }) : setTimeout(ok, 200));
    if (document.readyState === 'complete') pedir();
    else addEventListener('load', pedir, { once: true });
  });
  const glb = libre.then(() =>
    fetch(raiz.dataset.ecoGlb || glbUrl).then((r) => {
      if (!r.ok) throw new Error(`GLB ${r.status}`);
      return r.arrayBuffer();
    }),
  );
  glb.catch(() => {}); // el error se maneja abajo
  window.__eco = libre
    .then(() => import('./montaje'))
    .then(async ({ montar }) => {
      await cuandoQuieto();
      const m = await montar(raiz, {
        glb,
        fijo: lab,
        zonaCursor: raiz.closest<HTMLElement>('[data-eco-seccion]') ?? raiz,
      });
      // Se pierde la GPU: volver al render
      m.escena.lienzo.addEventListener('webglcontextlost', () => {
        m.liberar();
        sinTresD(raiz);
      });
      // La entrada se reproduce cuando el modelo está a la vista (en celular queda
      // debajo del texto). Si se recargó más abajo en la página, queda lista sin entrada.
      const cuadro = raiz.querySelector<HTMLElement>('[data-eco-cuadro]')!;
      const r = cuadro.getBoundingClientRect();
      if (r.bottom < 0) {
        m.instante(Infinity);
        raiz.classList.add('is-entra');
      } else {
        const io = new IntersectionObserver(
          ([e]) => {
            if (!e.isIntersecting) return;
            io.disconnect();
            m.entrada();
          },
          { threshold: 0.4 },
        );
        io.observe(cuadro);
      }
      return m;
    })
    .catch((e) => {
      console.warn('[ecosistema] se queda el render:', e);
      return sinTresD(raiz);
    });
}
