// Hospital 3D · guion de las nueve etapas (sin Three.js).
// Todo el estado de la escena se calcula a partir de una sola posición `s`,
// medida en etapas: s = 0 al comenzar la etapa 1 y s = 9 al terminar la 9.
// Así, bajar o subir el scroll, saltar o recargar dan siempre el mismo resultado.
//
// Aquí está el guion completo: textos, ritmo del scroll, tomas de cámara (qué se
// encuadra y en qué zona de la pantalla), aparición de cada sistema y etiquetas.
import type { Sistema } from './sistemas';

export const N_ETAPAS = 9;

/** Textos: solo afirmaciones que ya están en el catálogo o el brochure. */
/** Dónde se ubica el texto: deja libre la zona donde está el hospital en esa etapa. */
export type Lado = 'arriba' | 'izq' | 'izq-arriba' | 'der';
export interface Etapa {
  id: string;
  titulo: string;
  texto: string;
  servicios: { nombre: string; slug: string }[];
  lado: Lado;
  enlace?: { texto: string; href: string };
  /** Solo la primera: etiqueta sobre el titular y segunda línea en otro tono. */
  ceja?: string;
  tono?: string;
}
export const ETAPAS: Etapa[] = [
  {
    id: 'edificio',
    ceja: 'Ingeniería aplicada · un hospital, sistema por sistema',
    titulo: 'La integración',
    tono: 'cobra vida.',
    texto:
      'Así integramos la tecnología de un edificio: un solo contratista diseña, instala y mantiene cada sistema, del centro de datos en el sótano a la cabecera de cada cama.',
    servicios: [],
    lado: 'arriba',
  },
  {
    id: 'datos-energia',
    lado: 'izq',
    titulo: 'Centro de datos y energía',
    texto:
      'Racks, servidores y UPS en la sala técnica: desde aquí se alimentan y gestionan los demás sistemas, con el tablero eléctrico al lado.',
    servicios: [
      { nombre: 'Centro de datos', slug: 'centro-de-datos' },
      { nombre: 'Servidores y almacenamiento', slug: 'servidores-y-almacenamiento' },
      { nombre: 'Tableros eléctricos', slug: 'tableros-electricos' },
    ],
  },
  {
    id: 'fibra-cableado',
    lado: 'izq-arriba',
    titulo: 'La fibra y el cableado recorren cada piso',
    texto:
      'Del centro de datos sube el montante y se reparte por cada nivel: una sola red lleva voz, datos y video, certificada con OTDR.',
    servicios: [
      { nombre: 'Cableado estructurado y fibra óptica', slug: 'cableado-estructurado-y-fibra-optica' },
      { nombre: 'Networking', slug: 'networking' },
    ],
  },
  {
    id: 'seguridad',
    lado: 'izq',
    titulo: 'Ver y controlar quién entra',
    texto:
      'Cámaras IP en pasillos y accesos, grabadas y vistas desde la sala de monitoreo. Lectoras en las zonas restringidas, con horarios y niveles por persona.',
    servicios: [
      { nombre: 'Videovigilancia CCTV', slug: 'cctv' },
      { nombre: 'Control de accesos', slug: 'control-de-accesos' },
    ],
  },
  {
    id: 'detectar-avisar',
    lado: 'izq',
    titulo: 'Detectar a tiempo y avisar a todos',
    texto:
      'Detectores de humo y calor y pulsadores en cada piso. Los altavoces llevan avisos generales y la evacuación por voz a todo el edificio.',
    servicios: [
      { nombre: 'Detección y extinción de incendios', slug: 'deteccion-y-extincion-de-incendios' },
      { nombre: 'Sonorización y perifoneo', slug: 'sonorizacion-y-perifoneo' },
    ],
  },
  {
    id: 'cabecera-cama',
    lado: 'der',
    titulo: 'En cada habitación',
    texto:
      'Del pulsador de cama al puesto de enfermería, con lámpara de pasillo (Gerión). Un reloj maestro da la misma hora a todos los relojes (Sapling). Y señal de televisión en cada habitación.',
    servicios: [
      { nombre: 'Llamado de enfermeras', slug: 'llamado-de-enfermeras' },
      { nombre: 'Relojes sincronizados', slug: 'relojes-sincronizados' },
      { nombre: 'Sistemas CATV', slug: 'catv' },
    ],
  },
  {
    id: 'gases',
    lado: 'der',
    titulo: 'Gases medicinales hasta la cabecera',
    texto:
      'Redes de oxígeno, aire y vacío medicinal: tuberías desde la central de gases hasta las tomas de las habitaciones y del quirófano.',
    servicios: [{ nombre: 'Redes de gases medicinales', slug: 'gases-medicinales' }],
  },
  {
    id: 'clima-bms',
    lado: 'der',
    titulo: 'Clima y supervisión del edificio',
    texto:
      'Equipos de climatización en la azotea y controladores en cada piso. El BMS reúne en una sola plataforma la supervisión de climatización, energía y alarmas; cada sistema conserva su propio control.',
    servicios: [
      { nombre: 'Aire acondicionado', slug: 'aire-acondicionado' },
      { nombre: 'BMS', slug: 'bms' },
    ],
  },
  {
    id: 'todo-conectado',
    titulo: 'Un hospital conectado, un solo responsable',
    texto:
      'Diseño, instalación, puesta en marcha y mantenimiento de todos los sistemas, con un solo interlocutor.',
    servicios: [],
    lado: 'arriba',
    enlace: { texto: 'Ver todos los servicios', href: '/servicios/' },
  },
];

/* ---------- Ritmo: cuánto scroll recibe cada etapa ---------- */
/**
 * Peso de cada etapa en la distancia de scroll (1 = una unidad). Más para la
 * presentación, el cableado, las habitaciones y el cierre; menos para las
 * transiciones que continúan la etapa anterior (alarmas) o son cortas.
 */
export const RITMO = [1.35, 0.9, 1.45, 1.0, 0.8, 1.3, 1.05, 1.0, 1.25];
/**
 * Altura de una unidad de ritmo, en alto de pantalla (svh). En pantallas
 * verticales el recorrido es más corto: el alto de pantalla ya es grande y la
 * lectura es de un bloque de texto por vez.
 */
// 2026-11-29: más recorrido por etapa (era 68 / 50): con un giro corto de la rueda
// el hospital avanzaba demasiado.
export const UNIDAD_SVH = 92;
export const UNIDAD_SVH_RETRATO = 64;
const acumulado = RITMO.reduce<number[]>((a, w) => [...a, a[a.length - 1] + w], [0]);
const TOTAL_RITMO = acumulado[acumulado.length - 1];
/** Progreso del scroll (0 a 1) → posición en el guion (0 a 9). */
export function sDeProgreso(p: number) {
  const u = Math.min(1, Math.max(0, p)) * TOTAL_RITMO;
  let i = 0;
  while (i < RITMO.length - 1 && u > acumulado[i + 1]) i++;
  return i + (u - acumulado[i]) / RITMO[i];
}
/** Posición en el guion → progreso del scroll (inversa de sDeProgreso). */
export function progresoDeS(s: number) {
  const c = Math.min(N_ETAPAS, Math.max(0, s));
  const i = Math.min(RITMO.length - 1, Math.floor(c));
  return (acumulado[i] + (c - i) * RITMO[i]) / TOTAL_RITMO;
}
/** Alto total de la pista: el recorrido más una pantalla de escena fija. */
export const ALTO_PISTA_SVH = Math.round(TOTAL_RITMO * UNIDAD_SVH + 100);
export const ALTO_PISTA_SVH_RETRATO = Math.round(TOTAL_RITMO * UNIDAD_SVH_RETRATO + 100);

/* ---------- Zonas de la pantalla donde se ubica el hospital ---------- */
/** Fracciones del lienzo (x de izquierda a derecha, y de arriba abajo). */
export interface Zona {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export const ZONAS = {
  /** Centrado y bajo: deja arriba el título (inicio y cierre). */
  centroBajo: { x0: 0.12, x1: 0.88, y0: 0.27, y1: 0.97 },
  /** Casi toda la pantalla, algo a la derecha: deja una franja arriba a la izquierda. */
  centro: { x0: 0.38, x1: 0.99, y0: 0.04, y1: 0.97 },
  derecha: { x0: 0.36, x1: 0.99, y0: 0.04, y1: 0.97 },
  izquierda: { x0: 0.01, x1: 0.64, y0: 0.04, y1: 0.97 },
} satisfies Record<string, Zona>;
/**
 * Pantallas verticales: el hospital arriba, a todo el ancho, y el texto abajo.
 * El borde inferior de la zona se ajusta al texto de cada etapa (direccion.ts).
 */
export const ZONA_RETRATO: Zona = { x0: 0.02, x1: 0.98, y0: 0.015, y1: 0.6 };
/** Composición anterior, para comparar: el hospital centrado siempre. */
export const ZONA_NEUTRA: Zona = { x0: 0.05, x1: 0.95, y0: 0.05, y1: 0.95 };

/* ---------- Cámara: planos y tomas ---------- */
export type Caja = [[number, number, number], [number, number, number]];
export interface Plano {
  /** Caja que debe entrar en cuadro (coordenadas del modelo, en metros). */
  caja: Caja | 'modelo';
  azimut: number;
  elevacion: number;
  /** < 1 acerca más de lo necesario: el ambiente llena la zona aunque el edificio se corte. */
  margen?: number;
}
/**
 * Regla de composición: en cada acercamiento la caja llega hasta el BORDE del
 * edificio del lado del texto (x = -12, la torre, si el texto va a la izquierda;
 * x = 9.45 si va a la derecha) y hasta el frente (z = 6). Así ese lado queda en
 * azul limpio y lo que sobra del edificio sale de cuadro por el lado opuesto.
 * Por eso el lado del texto depende de dónde está el equipo: lo que está en la
 * mitad izquierda del edificio (sala técnica, montante, monitoreo) se mira con
 * el hospital a la derecha; lo de la mitad derecha, con el hospital a la izquierda.
 */
export const PLANOS: Record<string, Plano> = {
  general: { caja: 'modelo', azimut: 9, elevacion: 7, margen: 1.02 },
  final: { caja: 'modelo', azimut: 12, elevacion: 8, margen: 1.02 },
  datos: { caja: [[-12, -0.4, -6], [5.5, 3.4, 6]], azimut: 12, elevacion: 6, margen: 1.0 },
  redInicio: { caja: [[-12, 0, -6], [1.5, 6.6, 6]], azimut: 16, elevacion: 6, margen: 1.0 },
  red: { caja: 'modelo', azimut: 5, elevacion: 5, margen: 1.0 },
  monitoreo: { caja: [[-12, 3.0, -6], [-0.5, 6.8, 6]], azimut: 14, elevacion: 5, margen: 1.0 },
  accesos: { caja: [[-12, 3.0, -6], [5.5, 13, 6]], azimut: 4, elevacion: 4, margen: 1.0 },
  alarmas: { caja: [[-12, -0.4, -6], [7, 13.2, 6]], azimut: -6, elevacion: 1, margen: 1.0 },
  habitaciones: { caja: [[0.5, 6.3, -6], [9.45, 13, 6]], azimut: 12, elevacion: 4, margen: 1.0 },
  pisosAltos: { caja: [[-6, 6.3, -6], [9.45, 13, 6]], azimut: 7, elevacion: 4, margen: 1.0 },
  cilindros: { caja: [[3, -0.4, -6], [9.45, 3.6, 6]], azimut: 16, elevacion: 7, margen: 1.0 },
  // excepción: el quirófano está al centro del edificio; se lo acerca de verdad y el
  // resto del piso pasa bajo el velo del texto
  quirofano: { caja: [[-3.2, 6.3, -6], [3.4, 9.8, 6]], azimut: 9, elevacion: 4, margen: 1.0 },
  gases: { caja: [[-4, -0.4, -6], [9.45, 13, 6]], azimut: 10, elevacion: 5, margen: 1.0 },
  azotea: { caja: [[-6, 12.6, -6], [9.45, 14.4, 6]], azimut: 10, elevacion: 18, margen: 1.0 },
  bms: { caja: [[-4, -0.4, -6], [9.45, 14.4, 6]], azimut: 18, elevacion: 6, margen: 1.0 },
};
/**
 * Planos para pantallas verticales: cajas más cerradas y casi cuadradas sobre el
 * equipo que se explica (la zona disponible es casi cuadrada). El edificio
 * completo se mira algo más desde arriba para que gane alto.
 */
export const PLANOS_RETRATO: Partial<Record<keyof typeof PLANOS, Plano>> = {
  general: { caja: 'modelo', azimut: 9, elevacion: 15, margen: 1.0 },
  final: { caja: 'modelo', azimut: 13, elevacion: 15, margen: 1.0 },
  datos: { caja: [[-5.4, -0.2, -3.2], [0.2, 3.0, 0.4]], azimut: 12, elevacion: 8, margen: 1.0 },
  redInicio: { caja: [[-5.2, -0.2, -2], [0.6, 6.6, 4.2]], azimut: 16, elevacion: 6, margen: 1.0 },
  red: { caja: [[-6, -0.3, -6], [7, 13, 4.2]], azimut: 6, elevacion: 6, margen: 1.0 },
  monitoreo: { caja: [[-7.6, 3.2, -6], [-2.6, 6.6, 1]], azimut: 14, elevacion: 5, margen: 1.0 },
  accesos: { caja: [[-4.6, 3.3, -6], [4.6, 12.6, 3]], azimut: 4, elevacion: 4, margen: 1.0 },
  alarmas: { caja: [[-5.2, -0.3, -6], [6.6, 13, 1.5]], azimut: -6, elevacion: 3, margen: 1.0 },
  habitaciones: { caja: [[0.6, 6.4, -6], [7, 13, 2]], azimut: 12, elevacion: 4, margen: 1.0 },
  pisosAltos: { caja: [[-6, 6.4, -6], [7, 13, 2]], azimut: 7, elevacion: 5, margen: 1.0 },
  cilindros: { caja: [[3.4, -0.2, -6], [8.4, 3.4, 0.4]], azimut: 16, elevacion: 7, margen: 1.0 },
  quirofano: { caja: [[-2.4, 6.4, -6], [1.6, 9.6, 0.5]], azimut: 9, elevacion: 5, margen: 1.0 },
  gases: { caja: [[-3, -0.3, -6], [8.6, 13, 1]], azimut: 10, elevacion: 6, margen: 1.0 },
  azotea: { caja: [[-5.6, 12.6, -6], [5.6, 14.4, 0]], azimut: 10, elevacion: 24, margen: 1.0 },
  bms: { caja: [[-5, -0.3, -6], [8.6, 14.4, 0.5]], azimut: 16, elevacion: 7, margen: 1.0 },
};

/**
 * Tomas: [desde, hasta, plano, zona]. La cámara se sostiene en cada toma mientras
 * se lee y viaja entre tomas; la zona dice en qué parte de la pantalla queda el
 * hospital (así se libera espacio para el texto sin recortar el modelo).
 */
export const TOMAS: [number, number, keyof typeof PLANOS, keyof typeof ZONAS][] = [
  [0, 0.7, 'general', 'centroBajo'],
  [1.35, 1.95, 'datos', 'derecha'],
  [2.15, 2.35, 'redInicio', 'derecha'],
  [2.8, 3.05, 'red', 'centro'],
  [3.3, 3.55, 'monitoreo', 'derecha'],
  [3.8, 4.1, 'accesos', 'derecha'],
  [4.4, 5.0, 'alarmas', 'derecha'],
  [5.3, 5.55, 'habitaciones', 'izquierda'],
  [5.8, 6.05, 'pisosAltos', 'izquierda'],
  [6.3, 6.42, 'cilindros', 'izquierda'],
  [6.58, 6.72, 'quirofano', 'izquierda'],
  [6.85, 7.05, 'gases', 'izquierda'],
  [7.3, 7.45, 'azotea', 'izquierda'],
  [7.75, 8.05, 'bms', 'izquierda'],
  [8.5, 9, 'final', 'centroBajo'],
];

/* ---------- Etiquetas sobre los equipos (pocas a la vez) ---------- */
export interface Etiqueta {
  texto: string;
  /** Malla del GLB donde se ancla (su centro). */
  malla: string;
  /** Tramo del guion en que se muestra. */
  desde: number;
  hasta: number;
}
export const ETIQUETAS: Etiqueta[] = [
  { texto: 'Racks y servidores', malla: 'DC_Rack_02', desde: 1.5, hasta: 1.97 },
  { texto: 'UPS', malla: 'TEC_UPS_01', desde: 1.75, hasta: 1.97 },
  { texto: 'Salida desde los racks', malla: 'JY_AG_NET_P00_Rack_02', desde: 2.15, hasta: 2.42 },
  { texto: 'Montante de fibra', malla: 'JY_AG_NET_Montante_02', desde: 2.45, hasta: 2.97 },
  { texto: 'Distribución por piso', malla: 'JY_AG_NET_P03_Principal_02', desde: 2.78, hasta: 2.97 },
  { texto: 'Cámara IP', malla: 'JY_AD_CCTV_P01_02_Domo', desde: 3.22, hasta: 3.6 },
  { texto: 'Sala de monitoreo', malla: 'JY_06B_Monitor2_Marco', desde: 3.38, hasta: 3.62 },
  { texto: 'Lectora de acceso', malla: 'JY_AD_ACC_P01_01_Cuerpo', desde: 3.86, hasta: 4.1 },
  { texto: 'Detector de humo', malla: 'JY_AD_FIRE_P02_DET01_Cuerpo', desde: 4.45, hasta: 4.78 },
  { texto: 'Pulsador de alarma', malla: 'JY_AD_FIRE_P01_Pulsador_Cuerpo', desde: 4.5, hasta: 4.78 },
  { texto: 'Altavoz', malla: 'JY_AF_AUDIO_P02_01_Marco', desde: 4.8, hasta: 5.0 },
  { texto: 'Llamado de enfermeras', malla: 'JY_AE_NURSE_P2_01_Indicador_Caja', desde: 5.35, hasta: 5.58 },
  { texto: 'Reloj sincronizado', malla: 'JY_AE_CLOCK_P2_01_Esfera', desde: 5.5, hasta: 5.76 },
  { texto: 'Televisión', malla: 'JY_05A_P3_Hab02_TV_Cuerpo', desde: 5.8, hasta: 6.0 },
  { texto: 'Central de gases', malla: 'GAS_Cilindro_02', desde: 6.22, hasta: 6.45 },
  { texto: 'Quirófano', malla: 'JY_06A_Mesa_Cabeza', desde: 6.58, hasta: 6.78 },
  { texto: 'Tomas de gases', malla: 'JY_06A_Gases_Panel', desde: 6.66, hasta: 6.86 },
  { texto: 'Climatización', malla: 'BMS_HVAC_01', desde: 7.32, hasta: 7.55 },
  { texto: 'Montante BMS', malla: 'JY_AF_BMS_Montante_02', desde: 7.7, hasta: 8.0 },
  { texto: 'Controlador BMS', malla: 'JY_AF_BMS_P02_Controlador', desde: 7.8, hasta: 8.02 },
];
/** Máximo de etiquetas a la vez. */
export const MAX_ETIQUETAS = 3;

/* ---------- Textos: cuándo entra y sale el de cada etapa ---------- */
/** [entra, sale] en s. Entre ambos el texto está quieto, para leerlo. */
export function ventanaTexto(i: number): [number, number] {
  if (i === 0) return [-1, 0.78];
  if (i === N_ETAPAS - 1) return [8.42, 99];
  return [i + 0.1, i + 0.9];
}

/* ---------- Aparición de cada parte ---------- */
export type Parte = Sistema | `${Sistema}:${string}`;
export interface Tramo {
  parte: Parte;
  /** Cómo aparece: fundido de equipos o crecimiento por recorrido. */
  modo: 'fundido' | 'recorrido';
  desde: number;
  hasta: number;
  /** Encendido de pantallas e indicadores, después de aparecer. */
  enciende?: [number, number];
}
export const TRAMOS: Tramo[] = [
  { parte: 'SYS_DATACENTER', modo: 'fundido', desde: 1.15, hasta: 1.5, enciende: [1.5, 1.7] },
  { parte: 'SYS_POWER', modo: 'fundido', desde: 1.45, hasta: 1.75, enciende: [1.75, 1.9] },
  { parte: 'SYS_NETWORK', modo: 'recorrido', desde: 2.1, hasta: 2.95 },
  { parte: 'SYS_CCTV', modo: 'fundido', desde: 3.1, hasta: 3.35, enciende: [3.35, 3.5] },
  { parte: 'SYS_CCTV:pantallas', modo: 'fundido', desde: 3.3, hasta: 3.55, enciende: [3.45, 3.6] },
  { parte: 'SYS_ACCESS', modo: 'fundido', desde: 3.55, hasta: 3.85, enciende: [3.85, 3.95] },
  { parte: 'SYS_FIRE', modo: 'fundido', desde: 4.1, hasta: 4.45, enciende: [4.45, 4.6] },
  { parte: 'SYS_AUDIO', modo: 'fundido', desde: 4.5, hasta: 4.85 },
  { parte: 'SYS_NURSE_CALL', modo: 'fundido', desde: 5.1, hasta: 5.35, enciende: [5.35, 5.5] },
  { parte: 'SYS_CLOCKS', modo: 'fundido', desde: 5.35, hasta: 5.5, enciende: [5.5, 5.6] },
  { parte: 'SYS_CATV', modo: 'fundido', desde: 5.6, hasta: 5.8, enciende: [5.8, 5.95] },
  { parte: 'SYS_MEDICAL_GAS', modo: 'recorrido', desde: 6.1, hasta: 6.85, enciende: [6.85, 6.95] },
  { parte: 'SYS_HVAC', modo: 'fundido', desde: 7.1, hasta: 7.4 },
  { parte: 'SYS_BMS', modo: 'recorrido', desde: 7.45, hasta: 7.95, enciende: [7.9, 8.0] },
];
/** Las agujas giran hasta marcar todas la misma hora. */
export const SINCRONIZA_RELOJES: [number, number] = [5.5, 5.72];
