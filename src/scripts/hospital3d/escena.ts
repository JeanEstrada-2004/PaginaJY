// Hospital 3D · escena, luz y cámara.
// Dibuja solo cuando algo cambia (scroll, cámara, visibilidad); la sombra se
// calcula de nuevo solo cuando cambia lo que se ve. Pensado para que la sección
// final le pase estados desde el scroll; aquí no hay lógica de etapas.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { Zona } from './etapas';
import type { Perfil } from './calidad';

export type Tono = 'agx' | 'neutral' | 'aces';
const TONOS: Record<Tono, THREE.ToneMapping> = {
  agx: THREE.AgXToneMapping,
  neutral: THREE.NeutralToneMapping,
  aces: THREE.ACESFilmicToneMapping,
};

/** Vista: hacia dónde mira la cámara (azimut y elevación en grados) y qué encuadra. */
export interface Vista {
  caja: THREE.Box3;
  azimut: number;
  elevacion: number;
  margen?: number;
}

export interface OpcionesEscena {
  dprMax?: number;
  sombras?: boolean;
  ao?: boolean;
}

export class Escena {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camara: THREE.PerspectiveCamera;
  readonly orto: THREE.OrthographicCamera;
  activa: THREE.Camera;
  readonly sol: THREE.DirectionalLight;
  readonly cielo: THREE.HemisphereLight;
  readonly relleno: THREE.DirectionalLight;
  /** Relleno cálido y sin sombra: da el tono de luz interior que en Blender ponen las luminarias. */
  readonly calido: THREE.DirectionalLight;
  private composer: EffectComposer;
  private gtao: GTAOPass;
  private envRT: THREE.WebGLRenderTarget;
  private pendiente = false;
  private viaje: { desde: Estado; hasta: Estado; t0: number; dur: number } | null = null;
  private obs: ResizeObserver;
  private visible = true;
  private io: IntersectionObserver;
  ao: boolean;
  /** Oclusión en pausa (el edificio en plano: lo que aún no se ve no debe oscurecer). */
  aoPausa = false;
  dprMax: number;
  /** Tamaño del lienzo en px CSS, medido solo al cambiar de tamaño (nunca en cada cuadro). */
  ancho = 1;
  alto = 1;
  /** Se llama tras cada cuadro (para estadísticas). */
  alDibujar?: (ms: number) => void;
  /**
   * Se llaman antes de cada cuadro (scroll suavizado, medición de FPS…). Mientras
   * alguno devuelva true se siguen pidiendo cuadros; si ninguno lo hace, la
   * escena queda quieta y no consume nada.
   */
  readonly ganchos = new Set<(t: number) => boolean>();
  /** Objetos que no deben marcar la oclusión ambiental (p. ej. a medio aparecer). */
  excluirAO?: () => THREE.Object3D[];
  objetivo = new THREE.Vector3();

  constructor(
    readonly lienzo: HTMLCanvasElement,
    readonly contenedor: HTMLElement,
    op: OpcionesEscena = {},
  ) {
    this.dprMax = op.dprMax ?? 1.5;
    this.ao = op.ao ?? true;
    this.renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Neutral conserva los colores del modelo mejor que AgX/ACES (probado en el laboratorio)
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = op.sombras ?? true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false; // un cuadro con varias pasadas cuenta como uno

    // Reflejos suaves de un estudio neutro: da volumen sin luces de colores
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.3;

    this.cielo = new THREE.HemisphereLight(0xf2f6ff, 0x3a4658, 0.7);
    this.sol = new THREE.DirectionalLight(0xfff4e6, 3);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0004;
    this.sol.shadow.normalBias = 0.03;
    this.sol.shadow.radius = 4;
    this.relleno = new THREE.DirectionalLight(0xdfe8ff, 0.2);
    this.calido = new THREE.DirectionalLight(0xffd6a8, 0.45);
    this.scene.add(this.cielo, this.sol, this.sol.target, this.relleno, this.relleno.target, this.calido, this.calido.target);

    this.camara = new THREE.PerspectiveCamera(22, 1, 1, 400);
    this.orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
    this.activa = this.camara;

    this.composer = new EffectComposer(
      this.renderer,
      new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
    );
    this.composer.addPass(new RenderPass(this.scene, this.camara));
    this.gtao = new GTAOPass(this.scene, this.camara, 1, 1);
    this.gtao.blendIntensity = 0.85;
    this.gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1 });
    // La oclusión se calcula con un material propio que no conoce el tramado ni el
    // recorte: lo que está a medio aparecer se oculta solo durante esa pasada.
    const gtaoRender = this.gtao.render.bind(this.gtao);
    this.gtao.render = (...args: Parameters<GTAOPass['render']>) => {
      const ocultos = (this.excluirAO?.() ?? []).filter((o) => o.visible);
      ocultos.forEach((o) => (o.visible = false));
      gtaoRender(...args);
      ocultos.forEach((o) => (o.visible = true));
    };
    this.composer.addPass(this.gtao);
    this.composer.addPass(new OutputPass());

    this.obs = new ResizeObserver(() => this.medir());
    this.obs.observe(contenedor);
    // fuera de pantalla no se dibuja
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.pedir();
    });
    this.io.observe(contenedor);
    this.medir();
  }

  /** Ubica la luz principal y su sombra alrededor del modelo. */
  iluminar(caja: THREE.Box3) {
    const c = caja.getCenter(new THREE.Vector3());
    const r = caja.getSize(new THREE.Vector3()).length() / 2;
    // de frente, algo a la derecha y bajo: entra por el corte hasta el fondo de cada piso.
    // (Más alto, las losas dejan los ambientes a oscuras: en Blender los iluminan
    // 12 luces de techo que no se exportan.)
    this.sol.position.copy(c).add(new THREE.Vector3(0.3, 0.34, 1).normalize().multiplyScalar(r * 2));
    this.sol.target.position.copy(c);
    const s = this.sol.shadow.camera;
    s.left = -r;
    s.right = r;
    s.top = r;
    s.bottom = -r;
    s.near = 0.1;
    s.far = r * 4;
    s.updateProjectionMatrix();
    this.relleno.position.copy(c).add(new THREE.Vector3(-0.8, 0.25, 0.6).multiplyScalar(r * 2));
    this.relleno.target.position.copy(c);
    // desde el frente, a la izquierda y bajo: entibia el interior de los ambientes
    this.calido.position.copy(c).add(new THREE.Vector3(-0.45, 0.12, 1).multiplyScalar(r * 2));
    this.calido.target.position.copy(c);
    this.sombra();
  }

  /** Recalcular la sombra en el próximo cuadro (tras mostrar u ocultar algo). */
  sombra() {
    this.renderer.shadowMap.needsUpdate = true;
    this.pedir();
  }

  set tono(t: Tono) {
    this.renderer.toneMapping = TONOS[t];
    this.pedir();
  }
  set exposicion(v: number) {
    this.renderer.toneMappingExposure = v;
    this.pedir();
  }

  /** Pide un cuadro; varios pedidos en el mismo instante cuentan como uno. */
  pedir() {
    if (this.pendiente) return;
    this.pendiente = true;
    requestAnimationFrame((t) => this.cuadro(t));
  }

  private cuadro(t: number) {
    this.pendiente = false;
    if (!this.visible) return;
    let sigue = false;
    if (this.viaje) {
      const k = Math.min(1, (t - this.viaje.t0) / this.viaje.dur);
      aplicar(this, mezclar(this.viaje.desde, this.viaje.hasta, suave(k)));
      if (k < 1) sigue = true;
      else this.viaje = null;
    }
    for (const g of this.ganchos) if (g(t)) sigue = true;
    const a = performance.now();
    this.renderer.info.reset();
    if (this.ao && !this.aoPausa && this.activa === this.camara) this.composer.render();
    else {
      // sin AO se dibuja directo: más barato y conserva la transparencia
      this.renderer.render(this.scene, this.activa);
    }
    this.alDibujar?.(performance.now() - a);
    if (sigue) this.pedir();
  }

  /** Aplica un perfil de calidad (nitidez, oclusión y tamaño de la sombra). */
  aplicarPerfil(p: Perfil) {
    this.dprMax = p.dpr;
    this.ao = p.ao;
    if (this.sol.shadow.mapSize.x !== p.sombra) {
      this.sol.shadow.mapSize.set(p.sombra, p.sombra);
      this.sol.shadow.map?.dispose();
      this.sol.shadow.map = null;
    }
    this.medir();
    this.sombra();
  }

  /**
   * Costo real de un cuadro en ms (CPU + GPU): dibuja n cuadros seguidos y espera
   * a que la GPU termine. Bloquea unos milisegundos: usar solo al preparar.
   */
  costo(n = 8) {
    const gl = this.renderer.getContext();
    const px = new Uint8Array(4);
    const uno = () => (this.ao && this.activa === this.camara ? this.composer.render() : this.renderer.render(this.scene, this.activa));
    uno();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t = performance.now();
    for (let i = 0; i < n; i++) uno();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return (performance.now() - t) / n;
  }

  medir() {
    const w = Math.max(1, this.contenedor.clientWidth);
    const h = Math.max(1, this.contenedor.clientHeight);
    this.ancho = w;
    this.alto = h;
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprMax);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.camara.aspect = w / h;
    this.camara.updateProjectionMatrix();
    this.ajustarOrto();
    this.pedir();
  }

  /** Lleva la cámara a una vista; con duración, viaja suavemente. */
  ir(v: Vista, dur = 0) {
    this.activa = this.camara;
    this.camara.clearViewOffset();
    const hasta = estadoPara(this.camara, v);
    if (!dur) {
      this.viaje = null;
      aplicar(this, hasta);
    } else {
      this.viaje = { desde: estadoActual(this), hasta, t0: performance.now(), dur };
    }
    this.pedir();
  }

  /**
   * Cámara entre dos vistas (k = 0 → a, 1 → b), con el encuadre calculado para el
   * lienzo actual. Cada vista se ajusta a una zona de la pantalla: la caja se
   * encuadra al tamaño de la zona y una proyección descentrada (setViewOffset)
   * la lleva a su lugar. Así el hospital se corre a un lado sin mover el lienzo
   * ni deformar la perspectiva.
   */
  entre(a: Vista, b: Vista, k: number, za?: Zona, zb?: Zona) {
    this.activa = this.camara;
    this.viaje = null;
    const kk = suave(Math.min(1, Math.max(0, k)));
    const ea = estadoPara(this.camara, a, za);
    aplicar(this, kk <= 0 ? ea : mezclar(ea, estadoPara(this.camara, b, zb ?? za), kk));
    const z = za && (kk <= 0 || !zb ? za : mezclarZona(za, zb, kk));
    this.zona = z ?? null;
    const w = this.ancho;
    const h = this.alto;
    if (z) this.camara.setViewOffset(w, h, (0.5 - (z.x0 + z.x1) / 2) * w, (0.5 - (z.y0 + z.y1) / 2) * h, w, h);
    else this.camara.clearViewOffset();
  }
  /** Zona de pantalla en uso (para depurar encuadres). */
  zona: Zona | null = null;

  /** Posición en pantalla (px del contenedor) de un punto del modelo; null si queda detrás. */
  aPantalla(p: THREE.Vector3) {
    // la matriz de la cámara se actualiza al dibujar: aquí puede venir de otra posición
    this.activa.updateMatrixWorld();
    const v = p.clone().project(this.activa);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * this.ancho, y: ((1 - v.y) / 2) * this.alto };
  }

  /** Cámara ortográfica igual a la de Blender (para comparar con el render). */
  comoBlender(pos: THREE.Vector3, objetivo: THREE.Vector3, escalaOrto: number) {
    this.orto.position.copy(pos);
    this.orto.lookAt(objetivo);
    this.orto.userData.escala = escalaOrto;
    this.activa = this.orto;
    this.ajustarOrto();
    this.pedir();
  }

  private ajustarOrto() {
    const e = this.orto.userData.escala as number | undefined;
    if (!e) return;
    const asp = this.camara.aspect;
    // Blender aplica la escala al lado mayor de la imagen
    const w = asp >= 1 ? e : e * asp;
    const h = w / asp;
    Object.assign(this.orto, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    this.orto.updateProjectionMatrix();
  }

  set aoActivo(v: boolean) {
    this.ao = v;
    this.pedir();
  }

  liberar() {
    this.ganchos.clear();
    this.obs.disconnect();
    this.io.disconnect();
    this.composer.dispose();
    this.gtao.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
  }
}

/* ---------- Cámara: encuadre de una caja desde una dirección ---------- */
interface Estado {
  objetivo: THREE.Vector3;
  dir: THREE.Vector3;
  dist: number;
}
const suave = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

export function direccion(azimut: number, elevacion: number) {
  const a = THREE.MathUtils.degToRad(azimut);
  const e = THREE.MathUtils.degToRad(elevacion);
  // desde el objetivo hacia la cámara; azimut 0 = de frente (+z), positivo = desde la derecha
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
}

function mezclarZona(a: Zona, b: Zona, k: number): Zona {
  const l = THREE.MathUtils.lerp;
  return { x0: l(a.x0, b.x0, k), x1: l(a.x1, b.x1, k), y0: l(a.y0, b.y0, k), y1: l(a.y1, b.y1, k) };
}

/** Distancia mínima para que toda la caja entre en su zona de la pantalla, con margen. */
function estadoPara(cam: THREE.PerspectiveCamera, v: Vista, zona?: Zona): Estado {
  const dir = direccion(v.azimut, v.elevacion);
  const centro = v.caja.getCenter(new THREE.Vector3());
  const adelante = dir.clone().negate();
  const derecha = new THREE.Vector3().crossVectors(adelante, new THREE.Vector3(0, 1, 0)).normalize();
  const arriba = new THREE.Vector3().crossVectors(derecha, adelante);
  // la zona es una fracción del lienzo: el campo útil se achica en esa proporción
  const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (zona ? zona.y1 - zona.y0 : 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect * (zona ? zona.x1 - zona.x0 : 1);
  const m = v.margen ?? 1.08;
  let dist = 0;
  const { min, max } = v.caja;
  for (const x of [min.x, max.x])
    for (const y of [min.y, max.y])
      for (const z of [min.z, max.z]) {
        const p = new THREE.Vector3(x, y, z).sub(centro);
        const prof = p.dot(adelante);
        dist = Math.max(dist, prof + (Math.abs(p.dot(derecha)) * m) / th, prof + (Math.abs(p.dot(arriba)) * m) / tv);
      }
  return { objetivo: centro, dir, dist };
}
function estadoActual(e: Escena): Estado {
  const dir = e.camara.position.clone().sub(e.objetivo);
  const dist = dir.length();
  return { objetivo: e.objetivo.clone(), dir: dir.normalize(), dist };
}
function mezclar(a: Estado, b: Estado, k: number): Estado {
  return {
    objetivo: a.objetivo.clone().lerp(b.objetivo, k),
    dir: a.dir.clone().lerp(b.dir, k).normalize(),
    dist: THREE.MathUtils.lerp(a.dist, b.dist, k),
  };
}
function aplicar(e: Escena, s: Estado) {
  e.objetivo.copy(s.objetivo);
  e.camara.position.copy(s.objetivo).addScaledVector(s.dir, s.dist);
  e.camara.lookAt(s.objetivo);
}
