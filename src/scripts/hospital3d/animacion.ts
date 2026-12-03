// Hospital 3D · estado de los sistemas según la posición en el guion.
// (La cámara, los textos y las etiquetas los maneja direccion.ts.)
// aplicar(s) es una función pura de s (0 a 9 etapas): sin historia ni
// animaciones sueltas, así que subir, bajar rápido, saltar o recargar dan el
// mismo resultado. Técnicas:
//  - fundido: los equipos aparecen con un tramado por píxel (descarte), sin
//    transparencia: no hay problemas de orden ni de escritura de profundidad;
//  - recorrido: cables, soportes, controladores y gases se dibujan hasta donde
//    llega el avance (metros de cable desde el origen, o altura en los gases);
//  - encendido: pantallas e indicadores suben su emisión, con un realce breve
//    mientras su etapa está en pantalla.
import * as THREE from 'three';
import type { Metadatos, Modelo, PrepararGeo } from './modelo';
import { armarRed, proyectar, type Red } from './recorrido';
import { SINCRONIZA_RELOJES, TRAMOS } from './etapas';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const suave = (v: number) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};
const entre = (s: number, a: number, b: number) => suave((s - a) / (b - a));

/* ---------- Redes y atributos previos a la agrupación ---------- */
export interface Redes {
  red: Red;
  bms: Red;
  /** Altura máxima de la red de gases (su "largo" de recorrido). */
  gases: { total: number };
}
export function armarRedes(meta: Metadatos): Redes {
  return {
    red: armarRed(
      meta.rutas.filter((r) => r.sistema === 'SYS_NETWORK'),
      (r) => /_Rack_0\d$/.test(r.nodo),
    ),
    bms: armarRed(
      meta.rutas.filter((r) => r.sistema === 'SYS_BMS'),
      (r) => r.nodo === 'JY_AF_BMS_Montante_01',
    ),
    gases: { total: 0 },
  };
}

/** Partes que se dibujan por recorrido; las demás aparecen por fundido. */
const RECORRIDO = new Set(['SYS_NETWORK', 'SYS_BMS', 'SYS_MEDICAL_GAS']);
const TUBO_GAS = /_(Colector|Ramal_\d+)$/;

/** Graba en cada malla de las partes por recorrido cuándo aparece (aT, en metros). */
export function preparador(redes: Redes): PrepararGeo {
  return (parte, nombre, geo) => {
    if (!RECORRIDO.has(parte)) return;
    const pos = geo.attributes.position;
    const aT = new Float32Array(pos.count);
    geo.computeBoundingBox();
    const c = geo.boundingBox!.getCenter(new THREE.Vector3());
    if (parte === 'SYS_MEDICAL_GAS') {
      // los gases suben desde la central del sótano: tubos por altura de cada vértice,
      // equipos (cilindros, paneles, tomas) por la altura de su centro
      for (let i = 0; i < pos.count; i++) aT[i] = TUBO_GAS.test(nombre) ? pos.getY(i) : c.y;
      for (let i = 0; i < pos.count; i++) redes.gases.total = Math.max(redes.gases.total, aT[i]);
    } else {
      const red = parte === 'SYS_NETWORK' ? redes.red : redes.bms;
      aT.fill(red.llegadaEn([c.x, c.y, c.z]));
    }
    geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  };
}

/* ---------- Materiales: fundido, recorrido y rutas ---------- */
interface Uniformes {
  vis: { value: number };
  avance: { value: number };
  brillo: { value: number };
  colorFrente: { value: THREE.Color };
}
const COMUN = /* glsl */ `
uniform float uVis;
uniform float uAvance;
uniform float uBrillo;
uniform vec3 uColorFrente;
float jyRuido(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;
type Modo = 'fundido' | 'recorrido' | 'ruta';

function parchear(mat: THREE.MeshStandardMaterial, u: Uniformes, modo: Modo, entradas?: THREE.Vector2[]) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVis = u.vis;
    sh.uniforms.uAvance = u.avance;
    sh.uniforms.uBrillo = u.brillo;
    sh.uniforms.uColorFrente = u.colorFrente;
    if (entradas) sh.uniforms.uEntradas = { value: entradas };
    const attr = modo === 'ruta' ? 'aS' : 'aT';
    if (modo !== 'fundido') {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\nattribute float ${attr};\nvarying float vJy;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvJy = ${attr};`);
    }
    const llegada =
      modo === 'ruta'
        ? `float t = 1e6; for (int i = 0; i < 8; i++) t = min(t, uEntradas[i].y + abs(vJy - uEntradas[i].x));`
        : `float t = vJy;`;
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${COMUN}${modo !== 'fundido' ? 'varying float vJy;\n' : ''}${modo === 'ruta' ? 'uniform vec2 uEntradas[8];\n' : ''}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (uVis < 1.0 && jyRuido(gl_FragCoord.xy) >= uVis) discard;
        ${modo === 'fundido' ? '' : `${llegada}\n        if (t > uAvance) discard;`}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        modo === 'fundido'
          ? '#include <emissivemap_fragment>'
          : `#include <emissivemap_fragment>
        totalEmissiveRadiance += uColorFrente * uBrillo * (1.0 - smoothstep(0.0, 0.9, uAvance - t));`,
      );
  };
  mat.customProgramCacheKey = () => 'jy-' + modo;
  mat.needsUpdate = true;
}

/* ---------- Del plano al modelo (entrada de la etapa 1) ----------
 * Al empezar, el edificio es un plano de líneas; una franja de luz sube desde el
 * sótano hasta el techo y, por debajo de ella, queda el modelo a color. Todo sale
 * de s, así que también se deshace al subir. */
export const PLANO: [number, number] = [0.1, 0.9];
const COLOR_CORTE = new THREE.Color(1, 0.6, 0.3);
function parchearCorte(mat: THREE.MeshStandardMaterial, corte: { value: number }) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uCorte = corte;
    sh.uniforms.uColorCorte = { value: COLOR_CORTE };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vJyY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvJyY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vJyY;\nuniform float uCorte;\nuniform vec3 uColorCorte;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vJyY > uCorte) discard;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float dCorte = uCorte - vJyY;
        totalEmissiveRadiance += uColorCorte * exp(-dCorte * dCorte / 0.02) * step(uCorte, 900.0) * 1.4;`,
      );
  };
  mat.customProgramCacheKey = () => 'jy-corte';
  mat.needsUpdate = true;
}

/** Aristas de la arquitectura y los ambientes: el «plano» del edificio. */
function armarPlano(modelo: Modelo, corte: { value: number }) {
  const trozos: Float32Array[] = [];
  let n = 0;
  for (const [parte, grupo] of modelo.grupos) {
    if (parte !== 'ARQUITECTURA' && !parte.startsWith('ROOM_')) continue;
    for (const o of grupo.children) {
      const m = o as THREE.Mesh;
      if (!m.isMesh) continue;
      const e = new THREE.EdgesGeometry(m.geometry, 30);
      const a = e.attributes.position.array as Float32Array;
      trozos.push(a);
      n += a.length;
      e.dispose();
    }
  }
  const pos = new Float32Array(n);
  let o = 0;
  for (const t of trozos) {
    pos.set(t, o);
    o += t.length;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uCorte: corte, uColor: { value: new THREE.Color(0x9fc4e8) }, uColorCorte: { value: COLOR_CORTE } },
    vertexShader: /* glsl */ `
      varying float vY;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vY = w.y;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uCorte;
      uniform vec3 uColor, uColorCorte;
      varying float vY;
      void main() {
        float d = vY - uCorte;
        if (d < -0.02) discard;
        float cerca = exp(-d * d / 0.03);
        gl_FragColor = vec4(mix(uColor, uColorCorte, cerca), 0.5 + 0.5 * cerca);
        #include <colorspace_fragment>
      }`,
  });
  const lineas = new THREE.LineSegments(geo, mat);
  lineas.name = 'PLANO';
  lineas.frustumCulled = false;
  lineas.renderOrder = 2;
  return lineas;
}

/* ---------- Encendido de pantallas e indicadores ---------- */
const ENCIENDE: Record<string, { color?: number; propio?: number; fuerza: number }> = {
  MAT_LED: { color: 0x3aa0ff, fuerza: 1.6 },
  MAT_Seguridad_LED: { color: 0x3ddc84, fuerza: 1.3 },
  MAT_Pantalla: { color: 0x3f86c4, fuerza: 0.7 },
  MAT_06_Pantalla: { color: 0x2f6f9e, fuerza: 0.6 },
  MAT_06_CCTV_Imagen1: { propio: 0.9, fuerza: 1 },
  MAT_06_CCTV_Imagen2: { propio: 0.9, fuerza: 1 },
  MAT_06_CCTV_Imagen3: { propio: 0.9, fuerza: 1 },
  MAT_AE_Indicador: { color: 0xff9a3c, fuerza: 1.5 },
  MAT_Incendios_Rojo: { color: 0xff4a3a, fuerza: 0.18 }, // discreto: no es una alarma
};

/* ---------- Relojes: cada uno marca otra hora hasta sincronizarse ---------- */
const DESFASE_MIN: Record<string, number> = { P1: 23, P2: -37, P3: 52 };

export interface EstadoAplicado {
  etapa: number;
  /** El edificio todavía está en plano (o pasando a color): sin oclusión ambiental. */
  plano: boolean;
  /** Cambió qué proyecta sombra: hay que recalcular la sombra. */
  sombra: boolean;
}

export class Animacion {
  private u = new Map<string, Uniformes>();
  private totales = new Map<string, number>();
  private emisivos: { parte: string; mat: THREE.MeshStandardMaterial; color: THREE.Color; fuerza: number }[] = [];
  private agujas: { malla: THREE.Mesh; pivote: THREE.Vector3; pos: THREE.Vector3; rot: THREE.Quaternion; desfase: number; hora: boolean }[] = [];
  private firmaSombra = '';
  /** Partes forzadas desde el panel de pruebas (true visible, false oculta). */
  forzado = new Map<string, boolean>();
  readonly rutas: THREE.Mesh[] = [];
  /** Altura del corte entre plano y modelo (m); muy alta = todo a color. */
  private corte = { value: 1e6 };
  private alturas: [number, number];
  readonly plano: THREE.LineSegments;

  constructor(
    readonly modelo: Modelo,
    readonly redes: Redes,
  ) {
    this.totales.set('SYS_NETWORK', redes.red.total);
    this.totales.set('SYS_BMS', redes.bms.total);
    this.totales.set('SYS_MEDICAL_GAS', redes.gases.total);
    const colorFrente: Record<string, number> = { SYS_NETWORK: 0xffa04d, SYS_BMS: 0x5cc3ff, SYS_MEDICAL_GAS: 0x000000 };

    // Uniformes por parte y parcheo de sus materiales
    const hechos = new Set<THREE.Material>();
    for (const [parte, grupo] of modelo.grupos) {
      if (parte === 'ARQUITECTURA' || parte.startsWith('ROOM_')) continue;
      const sistema = parte.split(':')[0];
      const u: Uniformes = {
        vis: { value: 1 },
        avance: { value: 1e6 },
        brillo: { value: 0 },
        colorFrente: { value: new THREE.Color(colorFrente[sistema] ?? 0) },
      };
      this.u.set(parte, u);
      const modo: Modo = RECORRIDO.has(sistema) ? 'recorrido' : 'fundido';
      for (const o of grupo.children) {
        const m = o as THREE.Mesh;
        if (!m.isMesh || modelo.rutas.has(m.name)) continue;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (hechos.has(mat)) continue;
        hechos.add(mat);
        parchear(mat, u, modo);
        const e = ENCIENDE[mat.name];
        if (e) {
          const color = e.propio ? mat.color.clone().multiplyScalar(e.propio) : new THREE.Color(e.color);
          this.emisivos.push({ parte, mat, color, fuerza: e.fuerza });
          mat.emissive.copy(color);
          mat.emissiveIntensity = 0;
        }
      }
    }

    // Rutas: material propio con sus puntos de entrada y la longitud de cada vértice
    for (const [nombre, malla] of modelo.rutas) {
      const sistema = nombre.includes('_AF_BMS_') ? 'SYS_BMS' : 'SYS_NETWORK';
      const linea = (sistema === 'SYS_BMS' ? redes.bms : redes.red).lineas.get(nombre)!;
      const geo = malla.geometry;
      if (!geo.attributes.aS) {
        malla.updateMatrixWorld(true);
        const pos = geo.attributes.position;
        const aS = new Float32Array(pos.count);
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(malla.matrixWorld);
          aS[i] = proyectar(linea, [v.x, v.y, v.z]).s;
        }
        geo.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
      }
      const entradas = Array.from({ length: 8 }, (_, i) => {
        const e = linea.entradas[i];
        return e ? new THREE.Vector2(e[0], e[1]) : new THREE.Vector2(0, 1e6);
      });
      if (linea.entradas.length > 8) console.warn(`${nombre}: más de 8 entradas`);
      const mat = (malla.material as THREE.MeshStandardMaterial).clone();
      malla.material = mat;
      if (sistema === 'SYS_BMS') {
        // azul de control, más claro que el original para leerse sobre la pared del fondo
        mat.color.set(0x3b8fd6);
        mat.emissive.set(0x0d3c66);
        mat.emissiveIntensity = 0.7;
      }
      parchear(mat, this.u.get(sistema)!, 'ruta', entradas);
      malla.castShadow = false;
      this.rutas.push(malla);
    }

    // Plano: corte por altura en la arquitectura y los ambientes, y sus aristas
    const conCorte = new Set<THREE.Material>();
    for (const [parte, grupo] of modelo.grupos) {
      if (parte !== 'ARQUITECTURA' && !parte.startsWith('ROOM_')) continue;
      grupo.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && !conCorte.has(m.material as THREE.Material)) {
          conCorte.add(m.material as THREE.Material);
          parchearCorte(m.material as THREE.MeshStandardMaterial, this.corte);
        }
      });
    }
    this.alturas = [modelo.caja.min.y - 0.1, modelo.caja.max.y + 0.4];
    this.plano = armarPlano(modelo, this.corte);
    modelo.raiz.add(this.plano);

    // Relojes
    for (const m of modelo.agujas) {
      const prefijo = m.name.replace(/(Hora|Minuto)$/, '');
      const eje = modelo.original.getObjectByName(prefijo + 'Eje')!;
      const piso = /_(P\d)_/.exec(m.name)?.[1] ?? 'P1';
      this.agujas.push({
        malla: m,
        pivote: eje.getWorldPosition(new THREE.Vector3()),
        pos: m.position.clone(),
        rot: m.quaternion.clone(),
        desfase: DESFASE_MIN[piso] ?? 0,
        hora: m.name.endsWith('Hora'),
      });
    }

  }

  /** Total de metros  }

  /** Total de metros (o altura) de una parte por recorrido. */
  total(parte: string) {
    return this.totales.get(parte) ?? 0;
  }

  aplicar(s: number): EstadoAplicado {
    const etapa = Math.min(8, Math.max(0, Math.floor(s)));
    // Del plano al modelo
    const kPlano = this.forzado.size ? 1 : clamp01((s - PLANO[0]) / (PLANO[1] - PLANO[0]));
    this.corte.value = kPlano >= 1 ? 1e6 : THREE.MathUtils.lerp(this.alturas[0], this.alturas[1], suave(kPlano));
    this.plano.visible = kPlano < 1;
    for (const t of TRAMOS) {
      const u = this.u.get(t.parte);
      const grupo = this.modelo.grupos.get(t.parte);
      if (!u || !grupo) continue;
      let k = clamp01((s - t.desde) / (t.hasta - t.desde));
      const f = this.forzado.get(t.parte.split(':')[0]);
      if (f !== undefined) k = f ? 1 : 0;
      if (t.modo === 'fundido') {
        u.vis.value = suave(k);
      } else {
        u.vis.value = 1;
        u.avance.value = k >= 1 ? 1e6 : k * this.total(t.parte);
        u.brillo.value = k > 0 && k < 1 ? 1 : 0;
      }
      grupo.visible = k > 0;
      // sombra solo cuando la parte está completa (el tramado no se ve en la sombra)
      grupo.userData.completa = k >= 1;
    }
    // Encendido y realce mientras la etapa de la parte está en pantalla
    for (const e of this.emisivos) {
      const t = TRAMOS.find((x) => x.parte === e.parte);
      if (!t?.enciende) continue;
      const f = this.forzado.get(e.parte.split(':')[0]);
      const on = f !== undefined ? (f ? 1 : 0) : entre(s, ...t.enciende);
      const fin = Math.floor(t.desde) + 1;
      const realce = f !== undefined ? 0 : on * (1 - entre(s, fin - 0.15, fin));
      e.mat.emissiveIntensity = e.fuerza * on * (1 + 0.8 * realce);
    }
    // Relojes: cada uno con su hora; se alinean en la sincronización
    const sync = this.forzado.get('SYS_CLOCKS') !== undefined ? 1 : entre(s, ...SINCRONIZA_RELOJES);
    const eje = new THREE.Vector3(0, 0, 1);
    const q = new THREE.Quaternion();
    for (const a of this.agujas) {
      const minutos = a.desfase * (1 - sync);
      const ang = -THREE.MathUtils.degToRad(minutos * (a.hora ? 0.5 : 6));
      q.setFromAxisAngle(eje, ang);
      a.malla.position.copy(a.pos).sub(a.pivote).applyQuaternion(q).add(a.pivote);
      a.malla.quaternion.copy(q).multiply(a.rot);
    }
    // Sombras: solo partes completas; las rutas y los difusores nunca
    let firma = '';
    for (const [parte, grupo] of this.modelo.grupos) {
      if (!this.u.has(parte)) continue;
      const si = !!grupo.userData.completa && this.visibleEnArbol(grupo);
      firma += si ? '1' : '0';
      for (const o of grupo.children) {
        const m = o as THREE.Mesh;
        if (m.isMesh && !this.modelo.rutas.has(m.name)) m.castShadow = si && !(m.material as THREE.MeshStandardMaterial).emissiveIntensity;
      }
    }
    const sombra = firma !== this.firmaSombra;
    this.firmaSombra = firma;
    return { etapa, sombra, plano: kPlano < 1 };
  }

  private visibleEnArbol(o: THREE.Object3D) {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }

  /** Mallas a medio aparecer: no deben dejar huella en la oclusión ambiental. */
  parciales(): THREE.Object3D[] {
    const r: THREE.Object3D[] = [...this.rutas];
    for (const [parte, grupo] of this.modelo.grupos) {
      const u = this.u.get(parte);
      if (!u || !grupo.visible) continue;
      if (!grupo.userData.completa) r.push(grupo);
    }
    return r;
  }


}
