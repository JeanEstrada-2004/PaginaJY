// Hospital 3D · carga y preparación del modelo.
// Lee el GLB exportado desde Blender, comprueba que trae los grupos esperados y
// agrupa las mallas estáticas por grupo y material para bajar las llamadas de
// dibujo. Las rutas de cableado y las agujas de los relojes quedan como mallas
// propias: se recortan por longitud o se animan por separado. Cada parte
// (sistema o subparte) recibe sus propios materiales para animarse sola.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { SISTEMAS, AMBIENTES } from './sistemas';
import { presupuesto } from './ceder';

export { SISTEMAS, AMBIENTES };
const ARQ = 'ARQUITECTURA';

/** Estructura mínima de los metadatos que usa la web. */
export interface Ruta {
  nodo: string;
  sistema: string;
  grupo: string;
  orden: number;
  radio: number;
  puntos: [number, number, number][];
}
export interface Metadatos {
  sistemas: Record<string, { mallas: string[] }>;
  rutas: Ruta[];
}

/**
 * Partes que no siguen al grupo del GLB. Los monitores de la sala de monitoreo
 * son mobiliario (siempre visibles); lo que muestran (las vistas de cámara) se
 * enciende con el CCTV.
 */
function parteDe(grupo: string, nombre: string) {
  if (grupo === 'SYS_CCTV') {
    if (/^JY_06B_(Monitor\d_(Base|Soporte|Marco|Pantalla)|NVR_(Cuerpo|Frontal))$/.test(nombre)) return 'ROOM_P01_MONITORING';
    if (/^JY_06B_Monitor\d_Vista/.test(nombre)) return 'SYS_CCTV:pantallas';
  }
  return grupo;
}

/** Mallas que se animan una por una: no se fusionan. */
const esIndividual = (nombre: string, rutas: Set<string>) =>
  rutas.has(nombre) || /_CLOCK_.*_(Hora|Minuto)$/.test(nombre);

export interface Modelo {
  /** Escena agrupada (la que se muestra). */
  raiz: THREE.Group;
  /** Escena tal como sale del GLB, para comparar en el laboratorio. */
  original: THREE.Group;
  /** Un grupo por parte: 'SYS_CCTV', 'SYS_CCTV:pantallas', 'ARQUITECTURA'… */
  grupos: Map<string, THREE.Group>;
  rutas: Map<string, THREE.Mesh>;
  agujas: THREE.Mesh[];
  /** Losas en orden: sótano, piso 1, 2, 3 y techo (para los encuadres por nivel). */
  losas: THREE.Box3[];
  caja: THREE.Box3;
  metricas: {
    bytes: number;
    msDescarga: number;
    /** Lectura del GLB (incluye descomprimir Meshopt). */
    msDecodificado: number;
    /** Agrupado y preparación de atributos. */
    msProcesado: number;
    mallasOriginales: number;
    mallasAgrupadas: number;
    triangulos: number;
    avisos: string[];
  };
}

/**
 * Antes de agrupar, cada malla pasa por aquí con su geometría ya en coordenadas
 * del modelo: sirve para grabarle atributos propios (p. ej. cuándo aparece).
 */
export type PrepararGeo = (parte: string, nombre: string, geo: THREE.BufferGeometry) => void;

/** Descarga el GLB (con progreso si el servidor informa el tamaño). */
export async function descargar(url: string, onProgreso?: (f: number) => void): Promise<ArrayBuffer> {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`No se pudo descargar el modelo (${resp.status})`);
  const total = Number(resp.headers.get('content-length')) || 0;
  if (!resp.body || !total || !onProgreso) return resp.arrayBuffer();
  const lector = resp.body.getReader();
  const partes: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    partes.push(value);
    n += value.length;
    onProgreso(Math.min(1, n / total));
  }
  const todo = new Uint8Array(n);
  let o = 0;
  for (const p of partes) {
    todo.set(p, o);
    o += p.length;
  }
  return todo.buffer;
}

/** Geometría con todos sus atributos en Float32 (el GLB comprimido los trae cuantizados). */
function aFloat(geo: THREE.BufferGeometry) {
  for (const [nombre, a] of Object.entries(geo.attributes)) {
    if (a.array instanceof Float32Array && !(a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) continue;
    const f = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k);
    geo.setAttribute(nombre, new THREE.BufferAttribute(f, a.itemSize));
  }
  return geo;
}

/**
 * Lee y prepara el modelo. `fuente` es la URL del GLB o sus bytes ya descargados
 * (para no descargarlo dos veces si se precargó).
 */
export async function cargarModelo(
  fuente: string | ArrayBuffer | Promise<ArrayBuffer>,
  meta: Metadatos,
  onProgreso?: (f: number) => void,
  preparar?: PrepararGeo,
): Promise<Modelo> {
  const t0 = performance.now();
  const datos = typeof fuente === 'string' ? await descargar(fuente, onProgreso) : await fuente;
  const t1 = performance.now();
  const lector = new GLTFLoader();
  lector.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await lector.parseAsync(datos, '');
  const t2 = performance.now();
  const original = gltf.scene;
  original.updateMatrixWorld(true);

  const avisos = validar(original, meta);
  const nombresRuta = new Set(meta.rutas.map((r) => r.nodo));

  // Grupo de cada malla: el SYS_/ROOM_ que la contiene, o arquitectura
  const grupoDe = (o: THREE.Object3D) => {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) {
      if (/^(SYS|ROOM)_/.test(p.name)) return p.name;
    }
    return ARQ;
  };
  const cubetas = new Map<string, Map<THREE.Material, THREE.BufferGeometry[]>>();
  const sueltas: { grupo: string; malla: THREE.Mesh }[] = [];
  let mallasOriginales = 0;
  // ~1000 mallas: se procesan en tandas cortas para no trabar el scroll
  const turno = presupuesto(8);
  const todas: THREE.Mesh[] = [];
  original.traverse((o) => (o as THREE.Mesh).isMesh && todas.push(o as THREE.Mesh));
  for (const m of todas) {
    await turno();
    mallasOriginales++;
    const g = parteDe(grupoDe(m), m.name);
    if (esIndividual(m.name, nombresRuta)) {
      sueltas.push({ grupo: g, malla: m });
      continue;
    }
    const geo = aFloat(m.geometry.clone());
    geo.applyMatrix4(m.matrixWorld);
    geo.deleteAttribute('uv'); // sin texturas: no se usan y evitan incompatibilidades al fusionar
    const plana = geo.index ? geo.toNonIndexed() : geo;
    if (plana !== geo) geo.dispose();
    preparar?.(g, m.name, plana);
    const mat = m.material as THREE.Material;
    if (!cubetas.has(g)) cubetas.set(g, new Map());
    const porMat = cubetas.get(g)!;
    if (!porMat.has(mat)) porMat.set(mat, []);
    porMat.get(mat)!.push(plana);
  }

  const raiz = new THREE.Group();
  raiz.name = 'HOSPITAL_JY';
  const grupos = new Map<string, THREE.Group>();
  // una subparte ('SYS_CCTV:pantallas') cuelga de su sistema: ocultar el sistema la oculta
  const grupo = (nombre: string): THREE.Group => {
    if (!grupos.has(nombre)) {
      const gr = new THREE.Group();
      gr.name = nombre;
      (nombre.includes(':') ? grupo(nombre.split(':')[0]) : raiz).add(gr);
      grupos.set(nombre, gr);
    }
    return grupos.get(nombre)!;
  };
  // materiales propios de cada parte (mismo programa de sombreado, distintos valores)
  const copias = new Map<string, THREE.Material>();
  const materialDe = (parte: string, mat: THREE.Material) => {
    if (parte === ARQ || parte.startsWith('ROOM_')) return mat;
    const k = parte + '|' + mat.uuid;
    if (!copias.has(k)) copias.set(k, mat.clone());
    return copias.get(k)!;
  };
  [ARQ, ...AMBIENTES, ...SISTEMAS.map((s) => s[0])].forEach(grupo);

  let mallasAgrupadas = 0;
  for (const [g, porMat] of cubetas) {
    for (const [mat, geos] of porMat) {
      await turno();
      const unida = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!unida) throw new Error(`No se pudo fusionar ${g} / ${mat.name}`);
      if (geos.length > 1) geos.forEach((x) => x.dispose());
      unida.computeBoundingBox();
      unida.computeBoundingSphere();
      const malla = new THREE.Mesh(unida, materialDe(g, mat));
      malla.name = `${g}__${mat.name}`;
      malla.matrixAutoUpdate = false;
      grupo(g).add(malla);
      mallasAgrupadas++;
    }
  }
  const rutas = new Map<string, THREE.Mesh>();
  const agujas: THREE.Mesh[] = [];
  for (const { grupo: g, malla } of sueltas) {
    // cada ruta recibe después su propio material (su recorte es independiente)
    const copia = new THREE.Mesh(malla.geometry, materialDe(g, malla.material as THREE.Material));
    copia.name = malla.name;
    malla.matrixWorld.decompose(copia.position, copia.quaternion, copia.scale);
    copia.userData = { ...malla.userData };
    grupo(g).add(copia);
    if (nombresRuta.has(malla.name)) rutas.set(malla.name, copia);
    else agujas.push(copia);
    mallasAgrupadas++;
  }
  raiz.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const emite = (m.material as THREE.MeshStandardMaterial).emissive?.getHex();
    m.castShadow = !emite; // los difusores encendidos no proyectan sombra
    m.receiveShadow = true;
  });
  raiz.updateMatrixWorld(true);

  const losas = ['Losa_00_Sotano', 'Losa_01_Piso1', 'Losa_02_Piso2', 'Losa_03_Piso3', 'Losa_04_Techo'].map((n) => {
    const o = original.getObjectByName(n);
    if (!o) throw new Error(`Falta la losa ${n}`);
    return new THREE.Box3().setFromObject(o);
  });
  let triangulos = 0;
  raiz.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) triangulos += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
  });
  return {
    raiz,
    original,
    grupos,
    rutas,
    agujas,
    losas,
    caja: new THREE.Box3().setFromObject(raiz),
    metricas: {
      bytes: datos.byteLength,
      msDescarga: t1 - t0,
      msDecodificado: t2 - t1,
      msProcesado: performance.now() - t2,
      mallasOriginales,
      mallasAgrupadas,
      triangulos: Math.round(triangulos),
      avisos,
    },
  };
}

/** Comprueba que el GLB y los metadatos coinciden. Devuelve avisos legibles. */
function validar(escena: THREE.Object3D, meta: Metadatos): string[] {
  const avisos: string[] = [];
  const nombres = new Set<string>();
  escena.traverse((o) => {
    if (nombres.has(o.name) && o.name) avisos.push(`Nombre repetido: ${o.name}`);
    nombres.add(o.name);
  });
  for (const g of [...SISTEMAS.map((s) => s[0]), ...AMBIENTES]) {
    const nodo = escena.getObjectByName(g);
    if (!nodo) {
      avisos.push(`Falta el grupo ${g}`);
      continue;
    }
    const mallas = new Set<string>();
    nodo.traverse((o) => (o as THREE.Mesh).isMesh && mallas.add(o.name));
    const esperadas = meta.sistemas[g]?.mallas ?? [];
    const faltan = esperadas.filter((m) => !mallas.has(m));
    const sobran = [...mallas].filter((m) => !esperadas.includes(m));
    if (faltan.length || sobran.length) avisos.push(`${g}: ${faltan.length} faltan, ${sobran.length} sobran`);
  }
  for (const r of meta.rutas) if (!nombres.has(r.nodo)) avisos.push(`Falta la ruta ${r.nodo}`);
  // Ningún servidor fuera del centro de datos (problema corregido en la fase 0)
  escena.traverse((o) => {
    if (!o.name.startsWith('DC_Server_')) return;
    let p = o.parent;
    while (p && p.name !== 'SYS_DATACENTER') p = p.parent;
    if (!p) avisos.push(`${o.name} está fuera de SYS_DATACENTER`);
  });
  return avisos;
}

/** Libera geometrías y materiales de un árbol. */
export function liberar(raiz: THREE.Object3D) {
  const mats = new Set<THREE.Material>();
  raiz.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh && !(o as THREE.LineSegments).isLineSegments) return;
    m.geometry.dispose();
    (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => mats.add(x));
  });
  mats.forEach((m) => m.dispose());
}
