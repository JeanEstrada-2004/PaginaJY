// Hospital 3D · perfiles de calidad gráfica.
// Se elige un nivel de partida con lo que se sabe del equipo (GPU por software,
// pantalla táctil chica, núcleos) y se confirma UNA vez midiendo el costo real de
// un cuadro. Durante el recorrido solo se puede bajar un nivel, una sola vez:
// nunca sube y baja, para que no haya parpadeos ni cambios de nitidez.

export type Nivel = 'alta' | 'equilibrada' | 'ligera';
export interface Perfil {
  nivel: Nivel;
  /** Nitidez máxima (device pixel ratio). */
  dpr: number;
  /** Oclusión ambiental (sombreado de contacto). */
  ao: boolean;
  /** Tamaño del mapa de sombras. */
  sombra: number;
  /** Etiquetas a la vez sobre los equipos. */
  etiquetas: number;
}
export const PERFILES: Record<Nivel, Perfil> = {
  alta: { nivel: 'alta', dpr: 1.5, ao: true, sombra: 2048, etiquetas: 3 },
  equilibrada: { nivel: 'equilibrada', dpr: 1.25, ao: false, sombra: 2048, etiquetas: 3 },
  ligera: { nivel: 'ligera', dpr: 1, ao: false, sombra: 1024, etiquetas: 1 },
};
const ORDEN: Nivel[] = ['alta', 'equilibrada', 'ligera'];
export const bajar = (n: Nivel): Nivel | null => ORDEN[ORDEN.indexOf(n) + 1] ?? null;

/** Costo máximo aceptable de un cuadro (ms) en cada nivel, medido al preparar. */
export const PRESUPUESTO: Record<Nivel, number> = { alta: 7, equilibrada: 9, ligera: 22 };

/** Nivel de partida, antes de medir. */
export function nivelInicial(gl: WebGLRenderingContext | WebGL2RenderingContext): Nivel {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'ligera';
  const tactil = matchMedia('(pointer: coarse)').matches;
  const corto = Math.min(screen.width, screen.height) < 820;
  if (tactil && corto) return 'ligera';
  if (tactil) return 'equilibrada';
  return (navigator.hardwareConcurrency ?? 4) >= 6 ? 'alta' : 'equilibrada';
}

/**
 * Confirma el nivel midiendo un cuadro. Baja mientras se pase del presupuesto.
 * Un celular de partida ligera que resulta holgado sube a equilibrada (sin
 * oclusión): no se asume que todo celular es poco potente.
 * Devuelve null si ni el nivel ligero es viable (se queda la versión sin 3D).
 */
export function confirmarNivel(inicial: Nivel, medir: (p: Perfil) => number): { nivel: Nivel; ms: number } | null {
  let nivel: Nivel | null = inicial;
  let ms = medir(PERFILES[inicial]);
  if (inicial === 'ligera' && ms < PRESUPUESTO.ligera / 6) {
    const ms2 = medir(PERFILES.equilibrada);
    if (ms2 < PRESUPUESTO.equilibrada / 2) return { nivel: 'equilibrada', ms: ms2 };
    medir(PERFILES.ligera);
  }
  while (nivel && ms > PRESUPUESTO[nivel]) {
    nivel = bajar(nivel);
    if (nivel) ms = medir(PERFILES[nivel]);
  }
  return nivel ? { nivel, ms } : null;
}

/**
 * Vigila la fluidez durante el recorrido: si 45 cuadros seguidos promedian más
 * de 45 ms (menos de 22 por segundo), pide bajar un nivel. Solo actúa una vez.
 */
export function vigilante(alBajar: () => void) {
  let previo = 0;
  let suma = 0;
  let n = 0;
  let hecho = false;
  return (t: number) => {
    if (hecho) return false;
    const dt = t - previo;
    previo = t;
    if (dt > 250 || dt <= 0) {
      suma = 0;
      n = 0;
      return false;
    }
    suma += dt;
    n++;
    if (n >= 45) {
      if (suma / n > 45) {
        hecho = true;
        alBajar();
      }
      suma = 0;
      n = 0;
    }
    return false;
  };
}
