// Catálogo derivado: servicios con su ficha, proyectos con sector y ubicación,
// partners y la secuencia del hospital. Se apoya en site.ts (fuente de verdad).
// Regla: nada de cifras, hitos ni afirmaciones sobre la empresa que no estén en
// el Brochure 2024, el CV Empresarial 2024 o el registro de proyectos. Donde se
// amplía, es descripción técnica general del sistema, no un logro de J&Y.

import {
  EMPRESA,
  DETALLES,
  LINEAS,
  REGISTRO,
  SECTORES,
  MAPA,
  CERTIFICACIONES,
  REPRESENTACIONES,
} from './site';

/* ==========================================================================
   Partners: respaldo tecnológico. El "rol" describe qué fabrica cada marca.
   ========================================================================== */

export type Marca = { nombre: string; rol: string; servicio?: string };

/**
 * Logotipos disponibles (public/img/partners). Procedencia y pendientes en
 * _fuentes-img/partners/LEEME.txt. Validar permisos de uso antes de publicar.
 * Sin logo aún: Gerión, Arquero, Microhard, AMP NetConnect, Fibrefab.
 */
/** Logos que solos no se leen bien (solo ícono o letra muy chica): van con su nombre al lado. */
export const LOGO_CON_NOMBRE = new Set(['Napco', 'Cambium Networks']);
export const LOGOS: Record<string, string> = {
  Corning: '/img/partners/corning.svg',
  Panduit: '/img/partners/panduit.svg',
  Siemon: '/img/partners/siemon.svg',
  Avaya: '/img/partners/avaya.svg',
  Mircom: '/img/partners/mircom.webp',
  'Tripp Lite': '/img/partners/tripplite.svg',
  'Cambium Networks': '/img/partners/cambium.svg',
  Televés: '/img/partners/televes.svg',
  Sapling: '/img/partners/sapling.webp',
  Napco: '/img/partners/napco.webp',
};

export const PARTNERS: Record<'representaciones' | 'certificaciones' | 'tecnologias' | 'aliados', Marca[]> = {
  representaciones: [
    { nombre: 'Gerión', rol: 'Llamado de enfermeras IP', servicio: 'llamado-de-enfermeras' },
    { nombre: 'Sapling', rol: 'Relojes sincronizados', servicio: 'relojes-sincronizados' },
    { nombre: 'Napco', rol: 'Alarmas, intrusión y control de accesos', servicio: 'control-de-accesos' },
    { nombre: 'Televés', rol: 'Distribución de señal de TV', servicio: 'catv' },
    { nombre: 'Cambium Networks', rol: 'Radioenlaces y redes inalámbricas', servicio: 'networking' },
    { nombre: 'Microhard', rol: 'Radiomódems industriales', servicio: 'networking' },
    { nombre: 'Arquero', rol: 'Representación oficial' },
  ],
  certificaciones: [
    { nombre: 'Corning', rol: 'Fibra óptica', servicio: 'cableado-estructurado-y-fibra-optica' },
    { nombre: 'Panduit', rol: 'Infraestructura de cableado', servicio: 'cableado-estructurado-y-fibra-optica' },
    { nombre: 'Siemon', rol: 'Cableado estructurado', servicio: 'cableado-estructurado-y-fibra-optica' },
    { nombre: 'AMP NetConnect', rol: 'Cableado estructurado', servicio: 'cableado-estructurado-y-fibra-optica' },
    { nombre: 'Fibrefab', rol: 'Fibra óptica', servicio: 'cableado-estructurado-y-fibra-optica' },
    { nombre: 'Avaya', rol: 'Comunicaciones y telefonía IP', servicio: 'centrales-telefonicas' },
    { nombre: 'Mircom', rol: 'Detección de incendios', servicio: 'deteccion-y-extincion-de-incendios' },
    { nombre: 'Tripp Lite', rol: 'Energía, UPS y racks', servicio: 'centro-de-datos' },
  ],
  /** Personal certificado en estas plataformas (Brochure 2024, servidores). */
  tecnologias: [
    { nombre: 'HPE', rol: 'Servidores Blade', servicio: 'servidores-y-almacenamiento' },
    { nombre: 'VMware', rol: 'Virtualización', servicio: 'servidores-y-almacenamiento' },
    { nombre: 'Microsoft Hyper-V', rol: 'Virtualización', servicio: 'servidores-y-almacenamiento' },
    { nombre: 'Veeam', rol: 'Respaldo y recuperación', servicio: 'servidores-y-almacenamiento' },
  ],
  /** Empresas junto a las que se ejecutaron proyectos del registro. */
  aliados: [
    { nombre: 'Honeywell Perú', rol: 'Ampliación de planta YURA: CCTV, incendios y BMS' },
    { nombre: 'ABB', rol: 'Salas de media tensión en Cerro Verde' },
    { nombre: 'Draeger', rol: 'Cableado para UCI en el Hospital Honorio Delgado' },
    { nombre: 'GyM', rol: 'Hidroeléctrica Machupicchu' },
    { nombre: 'Sedemi Internacional', rol: 'Hospital Modular Chao, EsSalud' },
  ],
};

export const marca = (nombre: string) =>
  Object.values(PARTNERS)
    .flat()
    .find((m) => m.nombre === nombre);

/* ==========================================================================
   Servicios
   ========================================================================== */

export type LineaId = 'seguridad' | 'infraestructura' | 'electricidad' | 'construccion' | 'adicional';

export type Ficha = {
  intro: string;
  problema: string;
  soluciones: { t: string; d: string }[];
  aplicaciones: string[];
  componentes?: { t: string; d: string }[];
  /** Cadena de la señal para el diagrama, de origen a destino. */
  cadena?: string[];
  marcas?: string[];
};

export type Servicio = {
  slug: string;
  nombre: string;
  /** Nombre en el Brochure (clave de DETALLES). */
  brochure?: string;
  linea: LineaId;
  codigo: string;
  foto: string;
  fotoAlt: string;
  /** Palabras que lo identifican en el registro de proyectos. */
  patron?: RegExp;
  integra: string[];
  ficha?: Ficha;
};

const FOTO = {
  sala: { foto: '/img/espacios/sala-tecnica.webp', fotoAlt: 'Sala técnica con racks y cableado (foto ilustrativa de banco de imágenes)' },
  pasillo: { foto: '/img/espacios/pasillo.webp', fotoAlt: 'Pasillo de hospital (foto ilustrativa de banco de imágenes)' },
  habitacion: { foto: '/img/espacios/habitacion.webp', fotoAlt: 'Habitación de hospital (foto ilustrativa de banco de imágenes)' },
  fibra: { foto: '/img/sectores/industria.webp', fotoAlt: 'Técnico empalmando fibra óptica en un gabinete (foto ilustrativa de banco de imágenes)' },
  planta: { foto: '/img/sectores/mineria.webp', fotoAlt: 'Planta industrial (foto ilustrativa de banco de imágenes)' },
  energia: { foto: '/img/sectores/energia.webp', fotoAlt: 'Subestación eléctrica (foto ilustrativa de banco de imágenes)' },
  edificio: { foto: '/img/sectores/gobierno.webp', fotoAlt: 'Edificio institucional (foto ilustrativa de banco de imágenes)' },
  campus: { foto: '/img/sectores/educacion.webp', fotoAlt: 'Campus universitario (foto ilustrativa de banco de imágenes)' },
  salud: { foto: '/img/sectores/salud.webp', fotoAlt: 'Habitación hospitalaria (foto ilustrativa de banco de imágenes)' },
  cctv: { foto: '/img/servicios/cctv.webp', fotoAlt: 'Cámaras de videovigilancia sobre un muro (foto ilustrativa de banco de imágenes)' },
  monitoreo: { foto: '/img/servicios/monitoreo.webp', fotoAlt: 'Central de monitoreo con muro de pantallas (foto ilustrativa de banco de imágenes)' },
  tablero: { foto: '/img/servicios/tablero.webp', fotoAlt: 'Tablero eléctrico con medidores y pulsadores (foto ilustrativa de banco de imágenes)' },
};

/** Proceso de trabajo común (Brochure 2024). */
export const PROCESO = [
  { t: 'Estudio del sitio', d: 'Visita técnica, levantamiento y requerimientos.' },
  { t: 'Diseño', d: 'Ingeniería, planos y especificación según norma.' },
  { t: 'Suministro', d: 'Equipos de fabricantes con respaldo oficial.' },
  { t: 'Instalación', d: 'Canalización, tendido, montaje y conexionado.' },
  { t: 'Puesta en marcha', d: 'Configuración, pruebas y entrega documentada.' },
  { t: 'Capacitación', d: 'Formación del personal que operará el sistema.' },
  { t: 'Mantenimiento', d: 'Preventivo y correctivo, con soporte por HelpDesk.' },
];

export const SERVICIOS: Servicio[] = [
  /* ---------- Seguridad electrónica ---------- */
  {
    slug: 'cctv',
    nombre: 'Videovigilancia CCTV',
    brochure: 'Circuito cerrado de televisión (CCTV)',
    linea: 'seguridad',
    codigo: 'CCTV',
    ...FOTO.cctv,
    patron: /CCTV|videovigilancia|cámaras/i,
    integra: ['control-de-accesos', 'cableado-estructurado-y-fibra-optica', 'bms', 'centro-de-datos', 'networking'],
    ficha: {
      intro:
        'Un sistema de videovigilancia permite ver, grabar y revisar lo que ocurre en un edificio o una planta, desde una central de monitoreo, una computadora o un celular. Diseñamos e instalamos sistemas analógicos e IP con grabación en NVR, desde unas pocas cámaras hasta plantas completas.',
      problema:
        'Perímetros extensos, accesos sin registro, áreas críticas sin supervisión y grabaciones que no aparecen cuando hacen falta. Un CCTV bien diseñado cubre los puntos que importan, conserva la evidencia el tiempo necesario y se integra con el resto de la seguridad del edificio.',
      soluciones: [
        { t: 'CCTV IP con grabación NVR', d: 'Cámaras IP alimentadas por PoE, grabadores de red y almacenamiento dimensionado para el tiempo de retención requerido.' },
        { t: 'Sistemas analógicos y migración a IP', d: 'Instalación y mantenimiento de sistemas analógicos, y migración gradual a IP aprovechando la infraestructura existente.' },
        { t: 'Videovigilancia perimetral y de planta', d: 'Cobertura de cercos, accesos vehiculares, patios y zonas de proceso, con fibra óptica o radioenlace para los puntos remotos.' },
        { t: 'Central de monitoreo', d: 'Software de gestión de video, estaciones de visualización y acceso remoto desde una computadora o un celular.' },
      ],
      aplicaciones: ['Hospitales y clínicas', 'Plantas industriales y cementeras', 'Centrales eléctricas', 'Universidades y colegios', 'Instituciones públicas y penales', 'Transporte y agencias'],
      componentes: [
        { t: 'Cámaras', d: 'Domo, bala o PTZ según el área: interiores, exteriores, perímetro o baja iluminación.' },
        { t: 'Red y transmisión', d: 'Cableado estructurado, switches PoE, fibra óptica y radioenlaces para distancias largas.' },
        { t: 'Grabación', d: 'NVR o servidores de video con discos dimensionados para la retención requerida.' },
        { t: 'Gestión y monitoreo', d: 'Software de video, estaciones de monitoreo y acceso remoto seguro.' },
        { t: 'Energía', d: 'UPS para que el sistema siga grabando durante un corte de energía.' },
      ],
      cadena: ['Cámaras', 'Red PoE y fibra', 'Grabación NVR', 'Software de gestión', 'Central y celular'],
      marcas: ['Cambium Networks', 'Microhard', 'Corning', 'Panduit', 'Tripp Lite'],
    },
  },
  {
    slug: 'control-de-accesos',
    nombre: 'Control de accesos',
    brochure: 'Control de accesos',
    linea: 'seguridad',
    codigo: 'ACC',
    ...FOTO.pasillo,
    patron: /control de acceso/i,
    integra: ['cctv', 'bms', 'cableado-estructurado-y-fibra-optica'],
    ficha: {
      intro: 'Define quién entra, a dónde y en qué horario. Estudiamos las zonas críticas, adecuamos las puertas, instalamos lectoras y cerraduras, configuramos el software y capacitamos al personal.',
      problema: 'Llaves que se copian, zonas restringidas sin registro y ningún dato de quién estuvo dónde. El control de accesos ordena la circulación y deja trazabilidad.',
      soluciones: [
        { t: 'Segmentación por zonas y horarios', d: 'Grupos de usuarios, niveles de acceso y calendarios por área.' },
        { t: 'Lectoras y cerraduras', d: 'Tarjeta, teclado o biometría, con cerraduras electromagnéticas o eléctricas.' },
        { t: 'Software centralizado', d: 'Altas y bajas de usuarios, reportes y eventos en una sola plataforma.' },
      ],
      aplicaciones: ['Hospitales y áreas restringidas', 'Salas de servidores', 'Oficinas e instituciones públicas', 'Plantas industriales'],
      marcas: ['Napco'],
    },
  },
  {
    slug: 'deteccion-y-extincion-de-incendios',
    nombre: 'Detección y extinción de incendios',
    brochure: 'Detección y extinción de incendios',
    linea: 'seguridad',
    codigo: 'INC',
    ...FOTO.sala,
    patron: /incendi|agente limpio|Fire & Gas/i,
    integra: ['bms', 'sonorizacion-y-perifoneo', 'centro-de-datos'],
    ficha: {
      intro: 'Detectores de humo y calor, paneles de alarma y extinción por agente limpio para salas de servidores y de control, además de las tuberías del sistema contra incendios.',
      problema: 'En una sala de servidores o de control, un incendio detectado tarde significa perder equipos e información. La detección temprana y el agente limpio protegen sin dañar los equipos.',
      soluciones: [
        { t: 'Detección y alarma', d: 'Detectores, pulsadores, sirenas y paneles de control.' },
        { t: 'Extinción por agente limpio', d: 'Para salas de servidores y de control, sin residuos sobre los equipos.' },
        { t: 'Tuberías contra incendio', d: 'Instalación de redes de tuberías del sistema contra incendios.' },
      ],
      aplicaciones: ['Salas de servidores y data centers', 'Salas de control industrial', 'Edificios administrativos', 'Hospitales'],
      marcas: ['Mircom'],
    },
  },
  { slug: 'sonorizacion-y-perifoneo', nombre: 'Sonorización y perifoneo', brochure: 'Sonorización y perifoneo', linea: 'seguridad', codigo: 'SON', ...FOTO.pasillo, patron: /sonido|perifoneo|audio/i, integra: ['deteccion-y-extincion-de-incendios', 'bms'] },
  {
    slug: 'relojes-sincronizados',
    nombre: 'Relojes sincronizados',
    brochure: 'Relojes sincronizados',
    linea: 'seguridad',
    codigo: 'REL',
    ...FOTO.habitacion,
    patron: /reloj/i,
    integra: ['llamado-de-enfermeras', 'cableado-estructurado-y-fibra-optica'],
    ficha: {
      intro: 'Un reloj maestro da la misma hora exacta a todos los relojes secundarios del edificio. Incluye canalización, instalación y configuración del horario de la zona.',
      problema: 'En un hospital, la hora de una dosis, un procedimiento o un parto queda registrada. Relojes que difieren por minutos generan registros inconsistentes.',
      soluciones: [
        { t: 'Reloj maestro', d: 'Una sola fuente de hora para todo el edificio.' },
        { t: 'Relojes secundarios', d: 'Analógicos o digitales en pasillos, quirófanos y habitaciones.' },
      ],
      aplicaciones: ['Hospitales y clínicas', 'Universidades y colegios', 'Edificios corporativos'],
      marcas: ['Sapling'],
    },
  },
  {
    slug: 'catv',
    nombre: 'Sistemas CATV',
    brochure: 'Sistemas CATV',
    linea: 'seguridad',
    codigo: 'TV',
    ...FOTO.habitacion,
    patron: /CATV/i,
    integra: ['cableado-estructurado-y-fibra-optica'],
    ficha: {
      intro: 'Distribución de señal de televisión por fibra óptica o cable coaxial, en alta definición. También sirve para avisos y vigilancia.',
      problema: 'Habitaciones, salas de espera y aulas que necesitan señal estable y en alta definición, distribuida desde un solo punto.',
      soluciones: [
        { t: 'Cabecera y distribución', d: 'Recepción y distribución de canales por coaxial o fibra.' },
        { t: 'Canales de avisos', d: 'Uso de la red de TV para mensajes institucionales.' },
      ],
      aplicaciones: ['Hospitales y clínicas', 'Hoteles', 'Universidades'],
      marcas: ['Televés'],
    },
  },
  {
    slug: 'llamado-de-enfermeras',
    nombre: 'Llamado de enfermeras',
    brochure: 'Llamado de enfermeras',
    linea: 'seguridad',
    codigo: 'LLE',
    ...FOTO.habitacion,
    patron: /enfermeras/i,
    integra: ['relojes-sincronizados', 'cableado-estructurado-y-fibra-optica', 'gases-medicinales'],
    ficha: {
      intro: 'Comunicación paciente–enfermera para hospitales y clínicas: del pulsador de cama al puesto de enfermería. Somos representantes oficiales de Gerión.',
      problema: 'Un paciente que necesita ayuda tiene que ser atendido rápido, y el personal tiene que saber dónde y qué tipo de llamada es. El sistema lo indica en el pasillo y en el puesto de enfermería.',
      soluciones: [
        { t: 'Llamado desde cama y baño', d: 'Pulsador y conector de cama con mando de paciente, tirador de baño y pulsador de emergencia.' },
        { t: 'Código azul', d: 'Llamada de emergencia y cancelación desde la habitación.' },
        { t: 'Puesto de enfermería', d: 'Pantalla táctil y comunicación por voz con la habitación.' },
        { t: 'Sobre la red IP del hospital', d: 'Funciona con VoIP y PoE sobre la red existente.' },
      ],
      aplicaciones: ['Hospitales de categoría I, II y III', 'Clínicas', 'Hospitales modulares y de contingencia'],
      componentes: [
        { t: 'Habitación', d: 'Pulsadores, conector de cama, tirador de baño y cancelación.' },
        { t: 'Pasillo', d: 'Lámpara que indica dónde y qué tipo de llamada.' },
        { t: 'Puesto de enfermería', d: 'Pantalla táctil con comunicación por voz.' },
        { t: 'Gestión', d: 'Registro de personal con tarjeta y control de puertas.' },
      ],
      cadena: ['Pulsador de cama', 'Lámpara de pasillo', 'Red IP y PoE', 'Puesto de enfermería'],
      marcas: ['Gerión'],
    },
  },
  { slug: 'domotica', nombre: 'Domótica', brochure: 'Domótica', linea: 'seguridad', codigo: 'DOM', ...FOTO.edificio, integra: ['bms'] },
  { slug: 'aire-acondicionado', nombre: 'Aire acondicionado', brochure: 'Aire acondicionado', linea: 'seguridad', codigo: 'HVAC', ...FOTO.sala, integra: ['centro-de-datos', 'bms'] },

  /* ---------- Infraestructura TIC ---------- */
  {
    slug: 'cableado-estructurado-y-fibra-optica',
    nombre: 'Cableado estructurado y fibra óptica',
    brochure: 'Cableado estructurado y fibra óptica',
    linea: 'infraestructura',
    codigo: 'CAB',
    ...FOTO.fibra,
    patron: /cableado|fibra|UTP/i,
    integra: ['networking', 'centro-de-datos', 'cctv', 'centrales-telefonicas'],
    ficha: {
      intro: 'La red física sobre la que corren voz, datos, video, seguridad y control. Diseñamos e instalamos redes de cobre y fibra según las normas de la industria, con fusión y certificación con OTDR.',
      problema: 'Una red mal instalada falla de forma intermitente y es difícil de diagnosticar. Una red estructurada, rotulada y certificada se puede ampliar y mantener.',
      soluciones: [
        { t: 'Cableado horizontal y vertical', d: 'Cobre, montantes y bandejas portacables, con cada punto rotulado.' },
        { t: 'Fibra óptica', d: 'Tendido, fusión y certificación con pruebas reflectométricas OTDR.' },
        { t: 'Gabinetes y salas de telecomunicaciones', d: 'Racks, patch panels y ordenadores de cable.' },
        { t: 'Redes industriales', d: 'Migración de redes de planta a Ethernet, como Control Net en molienda.' },
      ],
      aplicaciones: ['Hospitales', 'Plantas industriales', 'Instituciones públicas', 'Universidades', 'Agencias financieras'],
      cadena: ['Puesto de trabajo', 'Cableado horizontal', 'Gabinete de piso', 'Montante de fibra', 'Sala de equipos'],
      marcas: ['Corning', 'Panduit', 'Siemon', 'AMP NetConnect', 'Fibrefab'],
    },
  },
  {
    slug: 'centrales-telefonicas',
    nombre: 'Centrales telefónicas analógicas e IP',
    brochure: 'Centrales telefónicas analógicas e IP',
    linea: 'infraestructura',
    codigo: 'TEL',
    ...FOTO.sala,
    patron: /telefon/i,
    integra: ['cableado-estructurado-y-fibra-optica', 'networking'],
    ficha: {
      intro: 'Instalación, programación y mantenimiento de centrales analógicas, para operaciones pequeñas, e IP, para organizaciones que necesitan más funciones.',
      problema: 'Anexos que no se transfieren, líneas saturadas y equipos sin soporte. Una central bien programada ordena la comunicación interna y externa.',
      soluciones: [
        { t: 'Centrales IP', d: 'Telefonía sobre la red de datos, con anexos IP y funciones avanzadas.' },
        { t: 'Centrales analógicas', d: 'Para operaciones pequeñas, con programación y mantenimiento.' },
      ],
      aplicaciones: ['Oficinas e instituciones', 'Universidades', 'Hospitales'],
      marcas: ['Avaya'],
    },
  },
  {
    slug: 'centro-de-datos',
    nombre: 'Centro de datos',
    brochure: 'Centro de datos',
    linea: 'infraestructura',
    codigo: 'DC',
    ...FOTO.sala,
    patron: /centro de datos|data center|sala de servidores/i,
    integra: ['deteccion-y-extincion-de-incendios', 'control-de-accesos', 'cctv', 'servidores-y-almacenamiento', 'aire-acondicionado'],
    ficha: {
      intro: 'Infraestructura y equipamiento para el cuarto donde vive la información de la organización: control de ambiente, videovigilancia, detección y extinción, control de acceso, sistemas redundantes, UPS y monitoreo.',
      problema: 'Un corte de energía, un sobrecalentamiento o un acceso no autorizado en la sala de servidores detiene a toda la organización.',
      soluciones: [
        { t: 'Racks y cableado', d: 'Distribución ordenada de racks, energía y cableado de datos.' },
        { t: 'Energía y respaldo', d: 'UPS y sistemas redundantes.' },
        { t: 'Ambiente y seguridad', d: 'Climatización, detección y extinción, CCTV y control de acceso.' },
      ],
      aplicaciones: ['Empresas y financieras', 'Instituciones públicas', 'Colegios y universidades', 'Plantas industriales'],
      marcas: ['Tripp Lite', 'Panduit'],
    },
  },
  {
    slug: 'networking',
    nombre: 'Networking',
    brochure: 'Networking',
    linea: 'infraestructura',
    codigo: 'NET',
    ...FOTO.sala,
    patron: /red de datos|networking|access point|inalámbrica|radioenlace|conectividad|red LAN|Ethernet/i,
    integra: ['cableado-estructurado-y-fibra-optica', 'servidores-y-almacenamiento', 'cctv'],
    ficha: {
      intro: 'Diseño e implementación de la red de datos: switches, routers, cobertura inalámbrica y radioenlaces, con asesoría desde el diseño técnico.',
      problema: 'Redes lentas, zonas sin cobertura y sedes que no se comunican entre sí.',
      soluciones: [
        { t: 'Red LAN', d: 'Switches y routers configurados según el diseño de la red.' },
        { t: 'Cobertura inalámbrica', d: 'Access points para oficinas, campus y plantas.' },
        { t: 'Radioenlaces', d: 'Conectividad entre sedes o puntos remotos sin cableado.' },
      ],
      aplicaciones: ['Plantas y minas', 'Universidades', 'Empresas de transporte', 'Oficinas'],
      marcas: ['Cambium Networks', 'Microhard'],
    },
  },
  {
    slug: 'servidores-y-almacenamiento',
    nombre: 'Servidores y almacenamiento',
    brochure: 'Servidores y almacenamiento',
    linea: 'infraestructura',
    codigo: 'SRV',
    ...FOTO.sala,
    patron: /equip\w* informátic/i,
    integra: ['centro-de-datos', 'networking'],
    ficha: {
      intro: 'Consultoría, despliegue y migración a servidores y máquinas virtuales. Personal certificado en servidores HPE Blade, VMware, Hyper-V y Veeam.',
      problema: 'Servidores antiguos, sin respaldo o sin capacidad de crecer.',
      soluciones: [
        { t: 'Virtualización', d: 'Despliegue y migración a máquinas virtuales.' },
        { t: 'Respaldo', d: 'Copias de seguridad y recuperación.' },
      ],
      aplicaciones: ['Empresas', 'Instituciones públicas', 'Colegios'],
      marcas: ['HPE', 'VMware', 'Microsoft Hyper-V', 'Veeam'],
    },
  },

  /* ---------- Electricidad y automatización ---------- */
  { slug: 'automatizacion-y-cableado-electrico', nombre: 'Automatización y cableado eléctrico en BT y MT', brochure: 'Automatización y cableado eléctrico en BT y MT', linea: 'electricidad', codigo: 'AUT', ...FOTO.planta, patron: /instrumentación|automatiz|aire comprimido/i, integra: ['tableros-electricos', 'bms', 'cableado-estructurado-y-fibra-optica'] },
  { slug: 'tableros-electricos', nombre: 'Tableros eléctricos y de control', brochure: 'Tableros eléctricos y de control', linea: 'electricidad', codigo: 'TAB', ...FOTO.tablero, patron: /tablero|media tensión|instalaciones eléctricas|cableado .*eléctrico|equipos eléctricos|grupo electrógeno/i, integra: ['automatizacion-y-cableado-electrico', 'bms'] },
  {
    slug: 'bms',
    nombre: 'BMS · gestión de edificios',
    brochure: 'BMS (sistema de gestión de edificios)',
    linea: 'electricidad',
    codigo: 'BMS',
    ...FOTO.monitoreo,
    patron: /BMS/,
    integra: ['cctv', 'control-de-accesos', 'deteccion-y-extincion-de-incendios', 'sonorizacion-y-perifoneo', 'tableros-electricos'],
    ficha: {
      intro: 'Una plataforma que integra y supervisa iluminación, climatización, alarmas, ascensores y seguridad, con acceso desde dispositivos móviles.',
      problema: 'Cada sistema con su propio software y su propio operador. El BMS reúne los eventos en una sola pantalla.',
      soluciones: [
        { t: 'Integración de seguridad', d: 'CCTV, control de acceso, perifoneo, incendios, intrusión y UPS en una sola plataforma.' },
        { t: 'Supervisión de instalaciones', d: 'Energía, climatización, iluminación y alarmas técnicas.' },
      ],
      aplicaciones: ['Penales e instituciones públicas', 'Plantas industriales', 'Hospitales', 'Edificios corporativos'],
      cadena: ['Sensores y sistemas', 'Controladores', 'Red de datos', 'Plataforma BMS', 'Operador'],
    },
  },
  { slug: 'energia-solar', nombre: 'Paneles solares, alumbrado y bombeo solar', brochure: 'Paneles solares, alumbrado y bombeo solar', linea: 'electricidad', codigo: 'SOL', ...FOTO.energia, integra: ['tableros-electricos'] },

  /* ---------- Construcción y obras civiles ---------- */
  { slug: 'construcciones', nombre: 'Construcciones en general', brochure: 'Construcciones en general', linea: 'construccion', codigo: 'OBR', ...FOTO.edificio, patron: /obra civil|módulos|mantenimiento de inmueble/i, integra: ['gestion-de-proyectos', 'estructuras-metalicas'] },
  { slug: 'cercos-perimetricos', nombre: 'Cercos perimétricos de concreto y malla', brochure: 'Cercos perimétricos de concreto y malla', linea: 'construccion', codigo: 'CER', ...FOTO.planta, patron: /cerco/i, integra: ['cctv', 'construcciones'] },
  { slug: 'estructuras-metalicas', nombre: 'Estructuras metálicas', brochure: 'Estructuras metálicas', linea: 'construccion', codigo: 'EST', ...FOTO.planta, integra: ['construcciones'] },
  { slug: 'movimiento-de-tierras', nombre: 'Movimiento de tierras y excavaciones', brochure: 'Movimiento de tierras y excavaciones', linea: 'construccion', codigo: 'MOV', ...FOTO.planta, integra: ['construcciones'] },
  { slug: 'mantenimiento-de-vias', nombre: 'Mantenimiento de vías', brochure: 'Mantenimiento de vías', linea: 'construccion', codigo: 'VIA', ...FOTO.campus, integra: ['construcciones'] },
  { slug: 'gestion-de-proyectos', nombre: 'Gestión de proyectos', brochure: 'Gestión de proyectos', linea: 'construccion', codigo: 'GES', ...FOTO.edificio, integra: ['construcciones'] },

  /* ---------- Adicionales (carta de presentación 2024) ---------- */
  {
    slug: 'gases-medicinales',
    nombre: 'Redes de gases medicinales',
    linea: 'adicional',
    codigo: 'GAS',
    ...FOTO.salud,
    patron: /gases/i,
    integra: ['llamado-de-enfermeras'],
    ficha: {
      intro: 'Redes de oxígeno, aire y vacío medicinal hasta la cabecera de cada cama.',
      problema: 'El oxígeno y el vacío tienen que llegar a cada cama con la presión correcta y sin interrupciones.',
      soluciones: [
        { t: 'Redes de distribución', d: 'Tuberías desde la central de gases hasta cada punto de consumo.' },
        { t: 'Tomas en cabecera', d: 'Salidas de oxígeno, aire y vacío en habitaciones y áreas críticas.' },
      ],
      aplicaciones: ['Hospitales', 'Clínicas'],
    },
  },
];

/** Pasa a minúsculas sin tocar siglas (CCTV, BMS, TIC, IP...). */
export const minus = (s: string) =>
  s
    .split(' ')
    .map((w) => (/[A-ZÁÉÍÓÚ].*[A-ZÁÉÍÓÚ]/.test(w) ? w : w.toLowerCase()))
    .join(' ');

/** Descripción base de un servicio (Brochure 2024). */
export const resumenDe = (s: Servicio) => (s.brochure && DETALLES[s.brochure]) || s.ficha?.intro || '';

export const servicio = (slug: string) => SERVICIOS.find((s) => s.slug === slug);

export const AREAS: { id: LineaId; nombre: string; resumen: string; codigo: string }[] = [
  { id: 'seguridad', nombre: 'Seguridad electrónica', codigo: 'SEG', resumen: LINEAS[0].resumen },
  { id: 'infraestructura', nombre: 'Infraestructura y equipamiento TIC', codigo: 'TIC', resumen: LINEAS[1].resumen },
  { id: 'electricidad', nombre: 'Electricidad y automatización', codigo: 'ELE', resumen: LINEAS[2].resumen },
  { id: 'construccion', nombre: 'Construcción y obras civiles', codigo: 'OBR', resumen: LINEAS[3].resumen },
];

export const serviciosDe = (linea: LineaId) => SERVICIOS.filter((s) => s.linea === linea);

/* ==========================================================================
   Proyectos: el registro completo con sector, ubicación y sistemas
   ========================================================================== */

const SECTOR_DE: Record<string, string> = {
  'Hospitales y clínicas': 'salud',
  Cementeras: 'mineria',
  Minería: 'mineria',
  Energía: 'energia',
  'Siderurgia e industria': 'industria',
  Constructoras: 'industria',
  'Gobierno y justicia': 'gobierno',
  Transporte: 'industria',
  Educación: 'educacion',
  'Financieras y centros de datos': 'industria',
  'Obras civiles': 'industria',
};

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, 'y')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export type ProyectoFicha = {
  slug: string;
  cliente: string;
  categoria: string;
  sector: string;
  lugar?: string;
  region?: string;
  trabajos: string[];
  sistemas: string[];
  destacado?: { titulo: string; contexto: string };
};

/** Casos destacados: contexto redactado solo con lo que consta en el registro. */
const DESTACADOS: Record<string, { titulo: string; contexto: string }> = {
  'yura-s-a': {
    titulo: 'Sala de control, red industrial y seguridad para una planta cementera',
    contexto:
      'YURA S.A. opera una planta de cemento en Yura, Arequipa, y es uno de los clientes con más trabajos en nuestro registro: fibra óptica y cableado para la sala de control, la migración de la red industrial del Molino 3 de Control Net a Ethernet, la extinción por agente limpio en la sala de servidores de la Línea 3 y las instalaciones eléctricas para la modernización de la Molienda de Cemento 2.',
  },
  'hospitales-de-majes-ocona-pisco-ate-atalaya-challhuahuacho-picota-saposoa-y-jerillo-centro-medico-san-francisco': {
    titulo: 'Llamado de enfermeras en hospitales de seis regiones',
    contexto:
      'Sistemas de comunicación paciente–enfermera instalados en hospitales de la costa, la sierra y la selva: de Majes y Ocoña en Arequipa a Picota, Saposoa y Jerillo en San Martín, y Atalaya en Ucayali. Somos representantes oficiales de Gerión, el fabricante del sistema.',
  },
  'penal-de-moquegua': {
    titulo: 'Una sola plataforma para toda la seguridad de un penal',
    contexto:
      'Para el Penal de Moquegua implementamos un BMS que integra en una sola plataforma el CCTV, el control de acceso, el sonido y perifoneo, el control de incendios, la detección de intrusión y la supervisión de UPS.',
  },
  'universidad-nacional-de-san-agustin': {
    titulo: 'Red, cobertura inalámbrica y videovigilancia para una universidad',
    contexto:
      'En la Universidad Nacional de San Agustín de Arequipa ejecutamos cableado estructurado, red de datos, cobertura inalámbrica, videovigilancia, telefonía IP y sistemas de audio y video.',
  },
  'hidroelectrica-machupicchu-gym': {
    titulo: 'CCTV y fibra óptica en una central hidroeléctrica',
    contexto:
      'Junto a GyM suministramos e instalamos el sistema de CCTV, la fibra óptica y el cableado estructurado de la Hidroeléctrica Machupicchu, en Cusco.',
  },
  'ministerio-de-defensa': {
    titulo: 'BMS y fibra óptica para el Ministerio de Defensa',
    contexto:
      'Para el Ministerio de Defensa diseñamos e implementamos un sistema de gestión de edificios (BMS) y suministramos y conexionamos la fibra óptica del sistema de CCTV.',
  },
};

const LUGAR: Record<string, string> = {
  arequipa: 'Arequipa',
  yura: 'Yura, Arequipa',
  cerroverde: 'Cerro Verde, Arequipa',
  chao: 'Chao, La Libertad',
  antapaccay: 'Espinar, Cusco',
  machupicchu: 'Machupicchu, Cusco',
  tacna: 'Tacna',
  lima: 'Lima',
  moquegua: 'Moquegua',
  cusco: 'Cusco',
  tarma: 'Tarma, Junín',
  chosica: 'Chosica, Lima',
};

const regionDe = (lugar: string) => MAPA.find((m) => m.lugares.includes(lugar))?.nombre;

export const PROYECTOS: ProyectoFicha[] = REGISTRO.flatMap((c) =>
  c.proyectos.map((p) => {
    const slug = slugify(p.cliente);
    const texto = p.trabajos.join(' ');
    return {
      slug,
      cliente: p.cliente,
      categoria: c.categoria,
      sector: p.sector ?? SECTOR_DE[c.categoria] ?? 'industria',
      lugar: p.lugarTexto ?? (p.lugar ? LUGAR[p.lugar] ?? regionDe(p.lugar) : undefined),
      region: p.lugar ? regionDe(p.lugar) : undefined,
      trabajos: p.trabajos,
      sistemas: SERVICIOS.filter((s) => s.patron?.test(texto)).map((s) => s.slug),
      destacado: DESTACADOS[slug],
    };
  }),
);

export const DESTACADOS_ORDEN = Object.keys(DESTACADOS);
export const proyectosDestacados = () =>
  DESTACADOS_ORDEN.map((s) => PROYECTOS.find((p) => p.slug === s)!).filter(Boolean);

export const proyectosDe = (servicioSlug: string) => PROYECTOS.filter((p) => p.sistemas.includes(servicioSlug));
export const sectorDe = (id: string) => SECTORES.find((s) => s.id === id)!;

/** Foto de una tarjeta de proyecto: la del sistema principal si tiene foto propia; si no, la del sector. */
export const fotoProyecto = (p: ProyectoFicha) => {
  // la más específica primero (BMS o tableros antes que CCTV), para no repetir foto
  const s = p.sistemas.map((x) => servicio(x)).reverse().find((x) => x && x.foto.includes('/servicios/'));
  if (s) return { src: s.foto, alt: s.fotoAlt };
  const sec = sectorDe(p.sector);
  return { src: sec.foto, alt: sec.fotoAlt };
};


/** Lo que se puede afirmar con documentos (Brochure, CV, registro). */
export const FORTALEZAS = [
  { t: `Desde ${EMPRESA.fundacion}`, d: 'Fundada en Arequipa el 6 de diciembre de 2007.' },
  { t: 'Integradora TIC homologada', d: 'Homologada y aprobada como integradora de soluciones y servicios TIC.' },
  { t: 'Especialistas en hospitales', d: 'Hospitales de categoría I, II y III: llamado de enfermeras, gases medicinales y redes.' },
  { t: 'Respaldo de fábrica', d: `Representantes oficiales de ${REPRESENTACIONES.length} marcas y personal certificado por ${CERTIFICACIONES.length} fabricantes.` },
];

export const CREDITOS = [
  { archivo: 'Sala técnica (portada y recorrido)', autor: 'Derrick Coetzee', licencia: 'CC0', fuente: 'https://commons.wikimedia.org/wiki/File:UPS_Power_Management_Module,_racks_with_network_cabling_in_NERSC_data_center.jpg' },
  { archivo: 'Pasillo de hospital', autor: 'ACBahn', licencia: 'CC BY 3.0', fuente: 'https://commons.wikimedia.org/wiki/File:Uniklinik_Aachen_-_Flur.jpg' },
  { archivo: 'Habitación de hospital', autor: 'Kgbo', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Single_patient_room_at_Ipswich_Hospital,_Queensland,_2022,_01.jpg' },
  { archivo: 'Salud (habitación hospitalaria)', autor: 'Kgbo', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Single_patient_room_at_Ipswich_Hospital,_Queensland,_2022,_04.jpg' },
  { archivo: 'Minería y cemento (planta de cemento)', autor: 'D. Konwar', licencia: 'CC BY 3.0', fuente: 'https://commons.wikimedia.org/wiki/File:Cement_Plant_MCL.jpg' },
  { archivo: 'Energía (subestación Casapalca, Lima)', autor: 'HighVoltage 5576', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Subestacion_Casapalca.jpg' },
  { archivo: 'Gobierno (edificio de la Contraloría General de la República)', autor: 'DIAN66', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Contralor%C3%ADa_General_de_la_Rep%C3%BAblica.JPG' },
  { archivo: 'Educación (campus universitario, Lima)', autor: 'Ministerio de Defensa del Perú', licencia: 'CC BY 2.0', fuente: 'https://commons.wikimedia.org/wiki/File:Campus_UNI_foto_a%C3%A9rea.jpg' },
  { archivo: 'Industria (empalme de fibra óptica)', autor: 'MTA Capital Construction', licencia: 'CC BY 2.0', fuente: 'https://commons.wikimedia.org/wiki/File:Splicing_fiber_optic_cables_in_a_communications_cabinet_in_a_power_facility_in_Queens._10-02-2019_(48844065016).jpg' },
  { archivo: 'Videovigilancia CCTV (cámaras)', autor: 'Fourhazzy', licencia: 'CC0', fuente: 'https://commons.wikimedia.org/wiki/File:Closed-circuit_television_(CCTV)_cameras.jpg' },
  { archivo: 'BMS (central de monitoreo)', autor: 'Mark Yeomans', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:CCTV_control_room_monitor_wall.jpg' },
  { archivo: 'Tableros eléctricos (tablero de control)', autor: 'CambridgeBayWeather', licencia: 'CC BY-SA 4.0', fuente: 'https://commons.wikimedia.org/wiki/File:Electrical_panel.jpg' },
  { archivo: 'Mapa del Perú', autor: 'juaneladio/peru-geojson', licencia: 'MPL-2.0', fuente: 'https://github.com/juaneladio/peru-geojson' },
];
