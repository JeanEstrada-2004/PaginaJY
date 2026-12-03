// Hospital 3D · nombres de los grupos del modelo (sin depender de Three.js).
export const SISTEMAS = [
  ['SYS_DATACENTER', 'Centro de datos'],
  ['SYS_POWER', 'Energía y UPS'],
  ['SYS_NETWORK', 'Fibra y cableado'],
  ['SYS_CCTV', 'CCTV'],
  ['SYS_ACCESS', 'Control de accesos'],
  ['SYS_FIRE', 'Detección de incendios'],
  ['SYS_NURSE_CALL', 'Llamado de enfermeras'],
  ['SYS_CLOCKS', 'Relojes sincronizados'],
  ['SYS_MEDICAL_GAS', 'Gases medicinales'],
  ['SYS_HVAC', 'Climatización'],
  ['SYS_BMS', 'BMS'],
  ['SYS_AUDIO', 'Sonorización y perifoneo'],
  ['SYS_CATV', 'Televisión CATV'],
] as const;
export type Sistema = (typeof SISTEMAS)[number][0];
export const AMBIENTES = ['ROOM_P02_OR', 'ROOM_P01_MONITORING'] as const;

