// Hospital 3D · montaje de la escena (carga diferida: este módulo trae Three.js).
// Lo usan igual el Home y el laboratorio: crea la escena, carga el modelo, arma
// sistemas, dirección visual y recorrido, elige el perfil de calidad y devuelve
// todo listo, o falla con un error (y libera lo que alcanzó a crear).
import glbWeb from '../../assets/hospital-3d/hospital_jy.web.glb?url';
import meta from '../../assets/hospital-3d/hospital_jy.web.json';
import { cargarModelo, descargar, liberar, type Metadatos, type Modelo } from './modelo';
import { Escena } from './escena';
import { Animacion, armarRedes, preparador } from './animacion';
import { Direccion, type DomEtiquetas } from './direccion';
import { Recorrido } from './scrolly';
import { N_ETAPAS } from './etapas';
import { ceder } from './ceder';
import { PERFILES, bajar, confirmarNivel, nivelInicial, vigilante, type Nivel, type Perfil } from './calidad';
import type { Narrativa } from './narrativa';

export const METADATOS = meta as unknown as Metadatos & { camera_general: { position: number[]; target: number[]; ortho_scale_blender: number } };

/* ---------- Precarga: el GLB se pide una sola vez ---------- */
let precarga: Promise<ArrayBuffer> | null = null;
let progresoPrecarga: ((f: number) => void) | undefined;
/** Empieza a descargar el modelo (sin crear la escena). Llamarla varias veces no repite la descarga. */
export function precargar(url = glbWeb) {
  if (!precarga || url !== glbWeb) {
    const p = descargar(url, (f) => progresoPrecarga?.(f));
    if (url !== glbWeb) return p;
    precarga = p;
    precarga.catch(() => (precarga = null)); // un fallo permite reintentar
  }
  return precarga;
}

export interface DomEscena extends DomEtiquetas {
  pista: HTMLElement;
  contenedor: HTMLElement;
  lienzo: HTMLCanvasElement;
}
export interface OpcionesMontaje {
  /** GLB alternativo (laboratorio: comparar con el original sin comprimir). */
  glb?: string;
  /** Forzar un nivel de calidad (laboratorio). */
  nivel?: Nivel;
  onProgreso?: (f: number) => void;
  /** El navegador quitó el contexto gráfico: quien montó debe volver a la versión sin 3D. */
  alPerderContexto?: () => void;
}
export interface Montaje {
  escena: Escena;
  modelo: Modelo;
  animacion: Animacion;
  direccion: Direccion;
  recorrido: Recorrido;
  perfil: Perfil;
  medicion: { msPrimerCuadro: number; nivelInicial: Nivel; msCompilacion: number };
  avisos: string[];
  cambiarPerfil: (n: Nivel) => void;
  destruir: () => void;
}

export async function montar(dom: DomEscena, narrativa: Narrativa, op: OpcionesMontaje = {}): Promise<Montaje> {
  const escena = new Escena(dom.lienzo, dom.contenedor, { dprMax: 1, sombras: true, ao: false });
  let modelo: Modelo | null = null;
  let recorrido: Recorrido | null = null;
  const perdido = (e: Event) => {
    e.preventDefault();
    op.alPerderContexto?.();
  };
  dom.lienzo.addEventListener('webglcontextlost', perdido);
  const destruir = () => {
    dom.lienzo.removeEventListener('webglcontextlost', perdido);
    recorrido?.destruir();
    if (modelo) liberar(modelo.raiz);
    escena.liberar();
  };
  try {
    await ceder(); // crear el renderer y su entorno ya fue una tarea
    const inicial = op.nivel ?? nivelInicial(escena.renderer.getContext());
    performance.mark('h3d:inicio');
    const redes = armarRedes(METADATOS);
    progresoPrecarga = op.onProgreso;
    const fuente = op.glb ? precargar(op.glb) : precargar();
    modelo = await cargarModelo(fuente, METADATOS, undefined, preparador(redes));
    performance.mark('h3d:modelo');
    await ceder();
    const animacion = new Animacion(modelo, redes);
    performance.mark('h3d:animacion');
    await ceder();
    escena.excluirAO = () => animacion.parciales();
    escena.scene.add(modelo.raiz);
    escena.iluminar(modelo.caja);
    const direccion = new Direccion(escena, modelo, narrativa, dom);
    await ceder();

    // Compilar todos los sombreadores con todo a la vista: sin tirones al bajar
    const t0 = performance.now();
    animacion.aplicar(N_ETAPAS);
    animacion.plano.visible = true; // también el plano de la entrada
    escena.entre(direccion.vistas.general, direccion.vistas.general, 0);
    await escena.renderer.compileAsync(escena.scene, escena.camara);
    const msCompilacion = performance.now() - t0;
    performance.mark('h3d:compilado');
    await ceder();

    // Calidad: se confirma una vez midiendo un cuadro real
    let perfil = PERFILES[inicial];
    let msPrimerCuadro = 0;
    if (op.nivel) {
      escena.aplicarPerfil(perfil);
      msPrimerCuadro = escena.costo(4);
    } else {
      const r = confirmarNivel(inicial, (p) => {
        escena.aplicarPerfil(p);
        return escena.costo(4);
      });
      if (!r) throw new Error('El equipo no alcanza el nivel gráfico mínimo');
      perfil = PERFILES[r.nivel];
      escena.aplicarPerfil(perfil);
      msPrimerCuadro = r.ms;
    }
    direccion.maxEtiquetas = perfil.etiquetas;
    performance.mark('h3d:calidad');
    await ceder();

    recorrido = new Recorrido({ pista: dom.pista, escena, animacion, direccion });
    const cambiarPerfil = (n: Nivel) => {
      perfil = PERFILES[n];
      m.perfil = perfil;
      escena.aplicarPerfil(perfil);
      direccion.maxEtiquetas = perfil.etiquetas;
      recorrido?.refrescar();
    };
    // si el recorrido va lento en este equipo, baja un nivel (una sola vez)
    if (!op.nivel) {
      escena.ganchos.add(
        vigilante(() => {
          const n = bajar(perfil.nivel);
          if (n) cambiarPerfil(n);
        }),
      );
    }
    const m: Montaje = {
      escena,
      modelo,
      animacion,
      direccion,
      recorrido,
      perfil,
      medicion: { msPrimerCuadro, nivelInicial: inicial, msCompilacion },
      avisos: [...modelo.metricas.avisos, ...redes.red.avisos, ...redes.bms.avisos],
      cambiarPerfil,
      destruir,
    };
    return m;
  } catch (e) {
    destruir();
    throw e;
  }
}
