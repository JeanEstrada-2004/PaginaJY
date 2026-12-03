// Ecosistema J&Y (portada) · escena, modelo y efectos.
// Cámara ortográfica idéntica a la del render de Blender: el lienzo calza píxel a
// píxel con la imagen de respaldo, así el cambio de una a otro no se nota.
// Dibuja solo cuando algo cambia; fuera de pantalla o con la pestaña oculta, nada.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { META, ZONAS, type IdZona, type V3 } from './datos';

/* ======================= Efectos en los materiales ======================= */

/** Barrido de luz que recorre una zona y enciende pantallas y luces a su paso. */
export interface Barrido {
  /** Posición del frente: 0 = inicio de la zona, 1 = final (fuera de [−0.3, 1.3] no se ve). */
  pos: { value: number };
  /** Intensidad de la franja de luz. */
  brillo: { value: number };
  /** Pantallas y luces: 0 = apagadas detrás del frente, 1 = como en Blender. */
  base: { value: number };
}

const COLOR_BARRIDO = new THREE.Color(1, 0.52, 0.22);
const COLOR_PULSO = new THREE.Color(1, 0.42, 0.12);

function parcheMundo(sh: THREE.WebGLProgramParametersWithUniforms) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;');
}

function parcheZona(mat: THREE.MeshStandardMaterial, b: Barrido, a: V3, z: V3) {
  const ini = new THREE.Vector3(...a);
  const eje = new THREE.Vector3(...z).sub(ini);
  const largo = eje.length();
  eje.normalize();
  const emite = mat.emissive.getHex() !== 0;
  mat.onBeforeCompile = (sh) => {
    parcheMundo(sh);
    Object.assign(sh.uniforms, {
      uPos: b.pos,
      uBrillo: b.brillo,
      uBase: b.base,
      uIni: { value: ini },
      uEje: { value: eje },
      uLargo: { value: largo },
      uColorB: { value: COLOR_BARRIDO },
    });
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uPos, uBrillo, uBase, uLargo; uniform vec3 uIni, uEje, uColorB;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float kB = dot(vMundo - uIni, uEje) / uLargo;
        float dB = (kB - uPos) * uLargo;
        // franja: frente nítido y estela que se apaga detrás
        float fB = (dB > 0.0 ? exp(-dB * dB / 0.012) : exp(-dB * dB / 0.25)) * uBrillo;
        diffuseColor.rgb = mix(diffuseColor.rgb, uColorB, min(0.6, fB * 0.6));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        ${emite ? 'totalEmissiveRadiance *= mix(uBase, 1.0, smoothstep(uPos + 0.03, uPos - 0.03, kB));' : ''}
        totalEmissiveRadiance += uColorB * fB * 1.1;`,
      );
  };
  mat.customProgramCacheKey = () => `eco-zona-${emite ? 1 : 0}`;
}

/** Pulso que corre por una pista: `aT` es el recorrido (0–1) desde su extremo inicial. */
export interface Pulso {
  pos: { value: number };
  brillo: { value: number };
}
function parchePista(mat: THREE.MeshStandardMaterial, p: Pulso, largo: number) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uPulso: p.pos, uBrilloP: p.brillo, uLargoP: { value: largo }, uColorP: { value: COLOR_PULSO } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aT; varying float vT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vT; uniform float uPulso, uBrilloP, uLargoP; uniform vec3 uColorP;')
      // el metal claro lava el naranja: en el pulso también cambia el color base
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float dC = (vT - uPulso) * uLargoP;
        float tinte = (exp(-dC * dC / 0.05) + (dC < 0.0 ? 0.5 * exp(dC / 0.7) : 0.0)) * uBrilloP;
        diffuseColor.rgb = mix(diffuseColor.rgb, uColorP * 0.8, min(1.0, tinte));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float dP = (vT - uPulso) * uLargoP;
        float nucleo = exp(-dP * dP / 0.03);
        float estela = dP < 0.0 ? exp(dP / 0.9) : 0.0;
        totalEmissiveRadiance += (uColorP * (1.4 * nucleo + 0.5 * estela) + vec3(1.0, 0.9, 0.75) * nucleo * 0.7) * uBrilloP;`,
      );
  };
  mat.customProgramCacheKey = () => 'eco-pista';
}

/* ======================= Modelo ======================= */

export interface PistaM {
  nodo: string;
  malla: THREE.Mesh;
  pulso: Pulso;
  /** Terminal donde termina (se enciende cuando llega el pulso). */
  llegada: TerminalM | null;
}
export interface TerminalM {
  nodo: string;
  mats: THREE.MeshStandardMaterial[];
  destello: number;
}
export interface ZonaM {
  id: IdZona;
  grupo: THREE.Object3D;
  barrido: Barrido;
}
export interface ModeloEco {
  raiz: THREE.Object3D;
  pistas: PistaM[];
  terminales: TerminalM[];
  zonas: Map<IdZona, ZonaM>;
  caja: THREE.Box3;
  metricas: { bytes: number; msDecodificado: number; mallas: number; triangulos: number; avisos: string[] };
}

/** Recorrido de cada vértice sobre la polilínea de su pista (en el plano del piso). */
function recorrido(geo: THREE.BufferGeometry, m: THREE.Matrix4, puntos: V3[]) {
  const seg: { a: THREE.Vector2; d: THREE.Vector2; l: number; acum: number }[] = [];
  let total = 0;
  for (let i = 0; i < puntos.length - 1; i++) {
    const a = new THREE.Vector2(puntos[i][0], puntos[i][2]);
    const b = new THREE.Vector2(puntos[i + 1][0], puntos[i + 1][2]);
    const l = a.distanceTo(b);
    seg.push({ a, d: b.clone().sub(a).normalize(), l, acum: total });
    total += l;
  }
  const pos = geo.attributes.position;
  const t = new Float32Array(pos.count);
  const v = new THREE.Vector3();
  const q = new THREE.Vector2();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m);
    q.set(v.x, v.z);
    let mejor = Infinity;
    let s = 0;
    for (const g of seg) {
      const k = THREE.MathUtils.clamp(q.clone().sub(g.a).dot(g.d), 0, g.l);
      const d = g.a.clone().addScaledVector(g.d, k).distanceToSquared(q);
      if (d < mejor) {
        mejor = d;
        s = g.acum + k;
      }
    }
    t[i] = s / total;
  }
  geo.setAttribute('aT', new THREE.BufferAttribute(t, 1));
  return total;
}

export async function cargarModelo(datos: ArrayBuffer): Promise<ModeloEco> {
  const t0 = performance.now();
  const lector = new GLTFLoader();
  lector.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await lector.parseAsync(datos, '');
  const raiz = gltf.scene;
  raiz.updateMatrixWorld(true);
  const msDecodificado = performance.now() - t0;
  const avisos: string[] = [];
  const nodo = (n: string) => {
    const o = raiz.getObjectByName(n);
    if (!o) avisos.push(`Falta ${n}`);
    return o;
  };
  ['ECO_ARQUITECTURA', 'ECO_CIRCUITOS'].forEach(nodo);

  // Cada malla con sus propios materiales (las zonas y pistas se animan por separado)
  let mallas = 0;
  let triangulos = 0;
  raiz.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    mallas++;
    triangulos += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    m.material = (m.material as THREE.Material).clone();
    m.castShadow = true;
    m.receiveShadow = true;
  });

  const terminales: TerminalM[] = META.terminales.map((t) => {
    const o = nodo(t.nodo);
    const mats: THREE.MeshStandardMaterial[] = [];
    o?.traverse((x) => (x as THREE.Mesh).isMesh && mats.push((x as THREE.Mesh).material as THREE.MeshStandardMaterial));
    return { nodo: t.nodo, mats, destello: 0 };
  });
  const terminalCerca = (p: V3) => {
    let mejor: TerminalM | null = null;
    let d = 0.45; // m: más lejos no se considera conectado
    META.terminales.forEach((t, i) => {
      const dd = Math.hypot(t.centro[0] - p[0], t.centro[2] - p[2]);
      if (dd < d) {
        d = dd;
        mejor = terminales[i];
      }
    });
    return mejor;
  };

  const pistas: PistaM[] = [];
  for (const r of META.rutas) {
    const o = nodo(r.nodo);
    const malla = o && ((o as THREE.Mesh).isMesh ? (o as THREE.Mesh) : (o.getObjectByProperty('isMesh', true) as THREE.Mesh));
    if (!malla) continue;
    const largo = recorrido(malla.geometry, malla.matrixWorld, r.puntos);
    const pulso: Pulso = { pos: { value: -1 }, brillo: { value: 0 } };
    parchePista(malla.material as THREE.MeshStandardMaterial, pulso, largo);
    pistas.push({ nodo: r.nodo, malla, pulso, llegada: terminalCerca(r.puntos[r.puntos.length - 1]) });
  }

  const zonas = new Map<IdZona, ZonaM>();
  for (const z of ZONAS) {
    const grupo = nodo(META.zonas[z.id].nodo);
    if (!grupo) continue;
    const barrido: Barrido = { pos: { value: 2 }, brillo: { value: 0 }, base: { value: 1 } };
    grupo.traverse((x) => {
      const m = x as THREE.Mesh;
      if (m.isMesh) parcheZona(m.material as THREE.MeshStandardMaterial, barrido, z.barrido[0], z.barrido[1]);
    });
    zonas.set(z.id, { id: z.id, grupo, barrido });
  }

  // Validación contra los metadatos: cajas de las zonas (±3 cm)
  for (const z of ZONAS) {
    const g = zonas.get(z.id)?.grupo;
    if (!g) continue;
    const c = new THREE.Box3().setFromObject(g);
    const { min, max } = META.zonas[z.id];
    const err = Math.max(...[0, 1, 2].map((i) => Math.max(Math.abs(c.min.getComponent(i) - min[i]), Math.abs(c.max.getComponent(i) - max[i]))));
    if (err > 0.03) avisos.push(`${z.id}: la caja difiere ${(err * 100).toFixed(1)} cm de los metadatos`);
  }

  return {
    raiz,
    pistas,
    terminales,
    zonas,
    caja: new THREE.Box3().setFromObject(raiz),
    metricas: { bytes: datos.byteLength, msDecodificado, mallas, triangulos: Math.round(triangulos), avisos },
  };
}

/* ======================= Escena ======================= */

export interface OpcionesEscena {
  dprMax: number;
  ao: boolean;
  sombra: number;
}

export class EscenaEco {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  readonly sol = new THREE.DirectionalLight(0xfff6ec, 2.6);
  readonly cielo = new THREE.HemisphereLight(0xf4f8ff, 0x8a96a8, 0.9);
  readonly piso: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private composer: EffectComposer;
  private gtao: GTAOPass;
  private envRT: THREE.WebGLRenderTarget;
  private pendiente = false;
  private visible = true;
  private io: IntersectionObserver;
  private ro: ResizeObserver;
  private alVolver = () => !document.hidden && this.pedir();
  /** Mientras alguno devuelva true se siguen pidiendo cuadros. */
  readonly ganchos = new Set<(t: number) => boolean>();
  /** Tras cada cuadro (rótulos, estadísticas). */
  readonly despues = new Set<(ms: number) => void>();
  ancho = 1;
  alto = 1;
  /** Giro de la cámara alrededor del objetivo, en grados (paralaje del cursor). */
  readonly giro = { x: 0, y: 0 };
  private base: { pos: THREE.Vector3; objetivo: THREE.Vector3; arriba: THREE.Vector3 };
  op: OpcionesEscena;

  constructor(
    readonly lienzo: HTMLCanvasElement,
    readonly contenedor: HTMLElement,
    op: OpcionesEscena,
  ) {
    this.op = { ...op };
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    // valores elegidos comparando con el render de Blender en el laboratorio
    r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap; // con radio: sombra suave
    r.shadowMap.autoUpdate = false;
    r.info.autoReset = false;

    const pmrem = new THREE.PMREMGenerator(r);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();
    this.scene.environment = this.envRT.texture;
    // 2026-11-30: menos luz ambiente (antes 1.4 / cielo 1.5 / exposición 1.05): sobre el
    // fondo claro el modelo se veía lavado. Más sol y sombra = más contraste.
    this.scene.environmentIntensity = 0.7;

    // Luz de estudio: desde arriba a la izquierda del encuadre, como en el render
    const c = META.camara;
    const objetivo = new THREE.Vector3(...c.target);
    this.base = { pos: new THREE.Vector3(...c.position), objetivo, arriba: new THREE.Vector3(...c.up).normalize() };
    const adelante = objetivo.clone().sub(this.base.pos).normalize();
    const derecha = new THREE.Vector3().crossVectors(adelante, this.base.arriba).normalize();
    const dirSol = derecha.clone().multiplyScalar(-0.55).add(new THREE.Vector3(0, 1.25, 0)).addScaledVector(adelante, -0.35).normalize();
    this.sol.position.copy(objetivo).addScaledVector(dirSol, 14);
    this.sol.target.position.copy(objetivo);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(op.sombra, op.sombra);
    this.sol.shadow.bias = -0.0003;
    this.sol.shadow.normalBias = 0.012;
    this.sol.shadow.radius = 5;
    const s = this.sol.shadow.camera;
    Object.assign(s, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: 1, far: 30 });
    s.updateProjectionMatrix();
    this.scene.add(this.cielo, this.sol, this.sol.target);

    // Piso invisible que solo recibe la sombra
    this.piso = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: 0x0f2240, opacity: 0.2 }));
    this.piso.rotation.x = -Math.PI / 2;
    this.piso.position.y = -0.001;
    this.piso.receiveShadow = true;
    this.scene.add(this.piso);

    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camara));
    this.gtao = new GTAOPass(this.scene, this.camara, 1, 1);
    this.gtao.blendIntensity = 0.75;
    this.gtao.updateGtaoMaterial({ radius: 0.22, distanceExponent: 1.4, thickness: 0.6, scale: 1 });
    this.composer.addPass(this.gtao);
    this.composer.addPass(new OutputPass());

    this.aplicarGiro();
    this.ro = new ResizeObserver(() => this.medir());
    this.ro.observe(contenedor);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.pedir();
    });
    this.io.observe(contenedor);
    document.addEventListener('visibilitychange', this.alVolver);
    this.medir();
  }

  get enPantalla() {
    return this.visible && !document.hidden;
  }

  agregar(m: ModeloEco) {
    this.scene.add(m.raiz);
    this.sombra();
  }

  /** Recalcular la sombra en el próximo cuadro. */
  sombra() {
    this.renderer.shadowMap.needsUpdate = true;
    this.pedir();
  }

  pedir() {
    if (this.pendiente) return;
    this.pendiente = true;
    requestAnimationFrame((t) => this.cuadro(t));
  }

  private cuadro(t: number) {
    this.pendiente = false;
    if (!this.enPantalla) return;
    let sigue = false;
    for (const g of this.ganchos) if (g(t)) sigue = true;
    this.aplicarGiro();
    const a = performance.now();
    this.renderer.info.reset();
    this.dibujar();
    const ms = performance.now() - a;
    for (const d of this.despues) d(ms);
    if (sigue) this.pedir();
  }

  private dibujar() {
    if (this.op.ao) this.composer.render();
    else this.renderer.render(this.scene, this.camara);
  }

  /** Costo real de un cuadro en ms (CPU + GPU). Bloquea: solo al preparar. */
  costo(n = 6) {
    const gl = this.renderer.getContext();
    const px = new Uint8Array(4);
    this.dibujar();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t = performance.now();
    for (let i = 0; i < n; i++) this.dibujar();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return (performance.now() - t) / n;
  }

  ajustes(op: Partial<OpcionesEscena>) {
    Object.assign(this.op, op);
    if (op.sombra && this.sol.shadow.mapSize.x !== op.sombra) {
      this.sol.shadow.mapSize.set(op.sombra, op.sombra);
      this.sol.shadow.map?.dispose();
      this.sol.shadow.map = null;
    }
    this.medir();
    this.sombra();
  }

  medir() {
    const w = Math.max(1, this.contenedor.clientWidth);
    const h = Math.max(1, this.contenedor.clientHeight);
    this.ancho = w;
    this.alto = h;
    const dpr = Math.min(window.devicePixelRatio || 1, this.op.dprMax);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    // Encuadre de Blender: la escala ortográfica es el ancho para su proporción;
    // si el lienzo tiene otra, se agranda el lado que sobra (nunca se recorta).
    const c = META.camara;
    let ancho = c.ortho_scale_blender;
    let alto = ancho / c.aspect;
    if (w / h > c.aspect) ancho = alto * (w / h);
    else alto = ancho / (w / h);
    Object.assign(this.camara, { left: -ancho / 2, right: ancho / 2, top: alto / 2, bottom: -alto / 2 });
    this.camara.updateProjectionMatrix();
    this.pedir();
  }

  private q = new THREE.Quaternion();
  private aplicarGiro() {
    const { pos, objetivo, arriba } = this.base;
    const rel = pos.clone().sub(objetivo);
    const up = arriba.clone();
    const derecha = new THREE.Vector3().crossVectors(rel.clone().negate(), up).normalize();
    // horizontal: alrededor del eje vertical del mundo; vertical: alrededor del eje derecho de la cámara
    this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(this.giro.x));
    rel.applyQuaternion(this.q);
    up.applyQuaternion(this.q);
    derecha.applyQuaternion(this.q);
    this.q.setFromAxisAngle(derecha, THREE.MathUtils.degToRad(this.giro.y));
    rel.applyQuaternion(this.q);
    up.applyQuaternion(this.q);
    this.camara.position.copy(objetivo).add(rel);
    this.camara.up.copy(up);
    this.camara.lookAt(objetivo);
    this.camara.updateMatrixWorld();
  }

  /** Posición de un punto del modelo en px del contenedor. */
  aPantalla(p: THREE.Vector3) {
    const v = p.clone().project(this.camara);
    return { x: ((v.x + 1) / 2) * this.ancho, y: ((1 - v.y) / 2) * this.alto };
  }

  liberar() {
    this.ganchos.clear();
    this.despues.clear();
    this.io.disconnect();
    this.ro.disconnect();
    document.removeEventListener('visibilitychange', this.alVolver);
    this.composer.dispose();
    this.gtao.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
  }
}

/** Libera geometrías y materiales del modelo. */
export function liberarModelo(raiz: THREE.Object3D) {
  raiz.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    (m.material as THREE.Material).dispose();
  });
}
