// Fuente única de verdad del contenido. Todo lo de aquí sale del Brochure 2024,
// el CV Empresarial 2024 y la lista de proyectos de la web anterior (project.html).
// Si un dato cambia, se cambia aquí y se actualiza en todo el sitio.

export const EMPRESA = {
  nombre: 'J&Y Ingenieros Consultores S.A.C.',
  corto: 'J&Y Ingenieros',
  lema: 'Tecnología y Consultoría a su servicio',
  ruc: '20454692714',
  fundacion: 2007,
  direccion: 'Urb. La Castellana D-11, Cerro Colorado, Arequipa, Perú',
  telefono: '(+51) 054-718200',
  telefonoHref: 'tel:+5154718200',
  // PENDIENTE DE CONFIRMAR: la web anterior usa el número fijo para WhatsApp.
  // Si la empresa tiene un celular de WhatsApp Business, cambiarlo solo aquí.
  whatsapp: '5154718200',
  correos: ['gerencia@jy-ingenieros.com', 'ventasjyicsac@jy-ingenieros.com'],
  horario: 'Lun–Vie 8:00–18:00 · Sáb 9:00–12:00',
  helpdesk: 'https://www.jy-ingenieros.com/erp-jy/ticket/',
  facebook: 'https://www.facebook.com/jyIngenierosConsultores/',
  linkedin: 'https://www.linkedin.com/company/jy-ingenieros-consultores-sac/',
};

/** Años completos desde la fundación (6 de diciembre de 2007), calculados al compilar. */
export const aniosCompletos = (hoy = new Date()) => {
  const f = new Date(2007, 11, 6);
  let a = hoy.getFullYear() - f.getFullYear();
  if (hoy.getMonth() < f.getMonth() || (hoy.getMonth() === f.getMonth() && hoy.getDate() < f.getDate())) a--;
  return a;
};

export const waLink =(texto = 'Hola, quisiera conversar sobre un proyecto con J&Y Ingenieros.') =>
  `https://wa.me/${EMPRESA.whatsapp}?text=${encodeURIComponent(texto)}`;

export const NAV = [
  { href: '/', label: 'Inicio' },
  { href: '/nosotros/', label: 'Nosotros' },
  { href: '/servicios/', label: 'Servicios' },
  { href: '/proyectos/', label: 'Proyectos' },
  { href: '/partners/', label: 'Partners' },
  { href: '/contacto/', label: 'Contacto' },
];

/** Espacios del recorrido de inspección (fotos ilustrativas de banco de imágenes). */



/** Etiquetas para la foto de sala técnica (guardadas; ya no están en la portada). */
export const PORTADA_TAGS = [
  { codigo: 'FO-12', nombre: 'Fibra óptica', x: 19.8, y: 14, tx: 2, ty: 3 },
  { codigo: 'BPC-03', nombre: 'Bandeja portacables', x: 39.6, y: 9, tx: 46, ty: 17 },
  { codigo: 'CAB-48', nombre: 'Cableado estructurado', x: 23, y: 45, tx: 29, ty: 30 },
  { codigo: 'UPS-02', nombre: 'UPS y energía', x: 66, y: 44, tx: 56, ty: 58 },
  { codigo: 'RK-07', nombre: 'Servidores', x: 12, y: 75, tx: 18, ty: 84 },
] as const;

/** Líneas de servicio del Brochure 2024. */
export const LINEAS = [
  {
    id: 'seguridad',
    nombre: 'Seguridad electrónica',
    resumen: 'Ver, controlar y avisar: los sistemas que protegen a las personas y al patrimonio.',
    servicios: [
      'Circuito cerrado de televisión (CCTV)',
      'Control de accesos',
      'Detección y extinción de incendios',
      'Sonorización y perifoneo',
      'Relojes sincronizados',
      'Sistemas CATV',
      'Llamado de enfermeras',
      'Domótica',
      'Aire acondicionado',
    ],
  },
  {
    id: 'infraestructura',
    nombre: 'Infraestructura y equipamiento TIC',
    resumen: 'La red física y los equipos sobre los que corre toda la comunicación de la organización.',
    servicios: [
      'Cableado estructurado y fibra óptica',
      'Centrales telefónicas analógicas e IP',
      'Centro de datos',
      'Networking',
      'Servidores y almacenamiento',
    ],
  },
  {
    id: 'electricidad',
    nombre: 'Electricidad e instrumentación',
    resumen: 'Energía, control y automatización para plantas, edificios y zonas aisladas.',
    servicios: [
      'Automatización y cableado eléctrico en BT y MT',
      'Tableros eléctricos y de control',
      'BMS (sistema de gestión de edificios)',
      'Paneles solares, alumbrado y bombeo solar',
    ],
  },
  {
    id: 'construccion',
    nombre: 'Construcción y obras civiles',
    resumen: 'Ejecución de obras para el sector público y privado, desde la ingeniería de detalle hasta la entrega.',
    servicios: [
      'Construcciones en general',
      'Cercos perimétricos de concreto y malla',
      'Estructuras metálicas',
      'Movimiento de tierras y excavaciones',
      'Mantenimiento de vías',
      'Gestión de proyectos',
    ],
  },
] as const;

/** Descripción de cada servicio (redactada a partir del Brochure 2024). */
export const DETALLES: Record<string, string> = {
  'Circuito cerrado de televisión (CCTV)':
    'Sistemas analógicos e IP con modelo NVR: unidades de control, software de monitoreo y discos de grabación. Monitoreo en tiempo real desde la central, una computadora o un celular.',
  'Control de accesos':
    'Estudio de zonas críticas y segmentación por grupos, horarios y niveles de acceso. Adecuamos las puertas, instalamos lectoras y cerraduras, configuramos el software y capacitamos al personal.',
  'Detección y extinción de incendios':
    'Detectores de humo y calor, alarmas y extinción por agente limpio. Instalamos también las tuberías del sistema contra incendios.',
  'Sonorización y perifoneo':
    'Evacuación por voz, avisos generales, refuerzo de audio para conferencias y música ambiental, con control digital de niveles por zona.',
  'Relojes sincronizados':
    'Un reloj maestro da la misma hora exacta a todos los relojes secundarios del edificio. Incluye canalización, instalación y configuración del horario de la zona.',
  'Sistemas CATV':
    'Distribución de señal de televisión por fibra óptica o cable coaxial, en alta definición. También sirve para avisos y vigilancia.',
  'Llamado de enfermeras':
    'Comunicación paciente–enfermera para hospitales y clínicas. Somos representantes oficiales de Gerión.',
  Domótica:
    'Automatización de iluminación, climatización y otras instalaciones de una planta, oficinas o un edificio completo, para usar mejor la energía y los recursos.',
  'Aire acondicionado':
    'Control de temperatura, salida de aire y humedad, y circulación y limpieza del aire en ambientes de trabajo.',
  'Cableado estructurado y fibra óptica':
    'Diseño e instalación de redes de cobre y fibra para voz, datos, video, seguridad y control, según las normas de la industria. Fusión y certificación con OTDR.',
  'Centrales telefónicas analógicas e IP':
    'Instalación, programación y mantenimiento de centrales analógicas, para operaciones pequeñas, e IP, para organizaciones que necesitan más funciones.',
  'Centro de datos':
    'Infraestructura y equipamiento: control de ambiente, videovigilancia, detección y extinción, control de acceso, sistemas redundantes, UPS y monitoreo.',
  Networking:
    'Diseño e implementación de la red de datos: switches, routers y software, con asesoría desde el diseño técnico.',
  'Servidores y almacenamiento':
    'Consultoría, despliegue y migración a servidores y máquinas virtuales. Personal certificado en servidores HPE Blades, VMware, Hyper-V y Veeam.',
  'Automatización y cableado eléctrico en BT y MT':
    'Diseño, instalación, mantenimiento, auditoría y consultoría de sistemas automáticos, cumpliendo estándares internacionales y locales.',
  'Tableros eléctricos y de control':
    'Instalaciones eléctricas, instrumentación y adecuación de tableros de fuerza y control para plantas industriales.',
  'BMS (sistema de gestión de edificios)':
    'Una plataforma que integra y supervisa iluminación, climatización, alarmas, ascensores y seguridad, con acceso desde dispositivos móviles.',
  'Paneles solares, alumbrado y bombeo solar':
    'Alumbrado público autónomo y bombeo de agua con energía solar para zonas sin red eléctrica.',
  'Construcciones en general':
    'Ejecución de contratos de obras civiles para el sector público y privado, desde la ingeniería de detalle hasta la supervisión.',
  'Cercos perimétricos de concreto y malla': 'Cercos de concreto y de malla para plantas, terrenos e instalaciones.',
  'Estructuras metálicas': 'Fabricación y montaje de estructuras metálicas.',
  'Movimiento de tierras y excavaciones':
    'Excavación manual o con maquinaria y transporte de material excedente a rellenos autorizados.',
  'Mantenimiento de vías': 'Pavimentaciones, aceras, bermas y accesos.',
  'Gestión de proyectos': 'Gestión integral, logística, ejecución y supervisión, cumpliendo los plazos requeridos.',
};

/** Funciones del sistema de llamado de enfermeras Gerión IP (catálogo del fabricante). */
export const GERION = [
  'Pulsador y conector de cama con mando de paciente',
  'Tirador de baño y pulsador de emergencia',
  'Código azul y cancelación de llamada en la habitación',
  'Lámpara de pasillo que indica dónde y qué tipo de llamada',
  'Puesto de enfermería con pantalla táctil y comunicación por voz',
  'Registro de personal con tarjeta y control de puertas',
  'Funciona sobre la red IP del hospital (VoIP y PoE)',
];

export const ADICIONALES = [
  'Redes de gases medicinales',
  'Equipamiento médico',
  'Consultoría y elaboración de expedientes técnicos',
  'Mantenimiento preventivo y correctivo',
];

export type Proyecto = { cliente: string; trabajos: string[]; lugar?: string; lugarTexto?: string; sector?: string };
export type Sector = {
  id: string;
  nombre: string;
  corto: string;
  foto: string;
  fotoAlt: string;
  proyectos: Proyecto[];
};

export const SECTORES: Sector[] = [
  {
    id: 'salud',
    nombre: 'Salud',
    corto: 'Hospitales y clínicas',
    foto: '/img/sectores/salud.webp',
    fotoAlt: 'Pasillo de un hospital (foto ilustrativa de banco de imágenes)',
    proyectos: [
      { cliente: 'Hospitales de Majes, Ocoña, Pisco, Ate, Atalaya, Challhuahuacho, Picota, Saposoa y Jerillo', trabajos: ['Sistemas de llamado de enfermeras (paciente–enfermera)'], lugar: 'majes' },
      { cliente: 'Hospital de Contingencia Modular Chao – EsSalud (con Sedemi Internacional)', trabajos: ['Adquisición, transporte e instalación de módulos hospitalarios', 'Llamado de enfermeras'], lugar: 'chao' },
      { cliente: 'Clínica del Sur – SANNA', trabajos: ['Gases medicinales', 'Llamado de enfermeras'], lugar: 'arequipa' },
      { cliente: 'Hospital de Ilo y Hospital San Juan de Dios de Pisco', trabajos: ['Redes de gases medicinales'], lugar: 'ilo' },
      { cliente: 'Hospital Regional Honorio Delgado (con Draeger)', trabajos: ['Pre-instalación de cableado para UCI'], lugar: 'arequipa' },
    ],
  },
  {
    id: 'mineria',
    nombre: 'Minería y cemento',
    corto: 'Minas y cementeras',
    foto: '/img/sectores/mineria.webp',
    fotoAlt: 'Planta de cemento (foto ilustrativa de banco de imágenes)',
    proyectos: [
      { cliente: 'YURA S.A.', trabajos: ['Extinción por agente limpio en sala de servidores, Línea 3', 'Migración de red industrial Control Net a Ethernet, Molino 3', 'Fibra óptica con pruebas OTDR', 'Instalaciones eléctricas e instrumentación, Molienda de Cemento 2'], lugar: 'yura' },
      { cliente: 'YURA S.A. – Honeywell Perú', trabajos: ['CCTV, fibra y radioenlace en la ampliación de planta', 'Detección de incendios, cableado y BMS (EBI)'], lugar: 'yura' },
      { cliente: 'ABB – Sociedad Minera Cerro Verde', trabajos: ['Mantenimiento de salas de media tensión, Concentradora I'], lugar: 'cerroverde' },
      { cliente: 'Compañía Minera Antapaccay', trabajos: ['Tendido de fibra óptica, access points y antenas'], lugar: 'antapaccay' },
      { cliente: 'Cal & Cemento Sur · Supermix', trabajos: ['Cableado estructurado y reparación de fibra', 'Gabinetes y estaciones de trabajo'], lugar: 'arequipa' },
    ],
  },
  {
    id: 'energia',
    nombre: 'Energía',
    corto: 'Eléctricas e hidroeléctricas',
    foto: '/img/sectores/energia.webp',
    fotoAlt: 'Subestación eléctrica de Casapalca, en los Andes de Lima (foto ilustrativa de banco de imágenes)',
    proyectos: [
      { cliente: 'Hidroeléctrica Machupicchu – GyM', trabajos: ['CCTV, fibra óptica y cableado estructurado'], lugar: 'machupicchu' },
      { cliente: 'Electrosur S.A. – Subestación Tacna', trabajos: ['Cableado estructurado y fibra óptica'], lugar: 'tacna' },
      { cliente: 'Sociedad Eléctrica del Sur Oeste – SEAL', trabajos: ['Mantenimiento de equipos de comunicaciones y fibra', 'Fibra óptica en las zonales Mollendo y Camaná'], lugar: 'mollendo' },
      { cliente: 'Petroperú', trabajos: ['Mantenimiento de detección y alarma contra incendios'], lugar: 'lima' },
    ],
  },
  {
    id: 'gobierno',
    nombre: 'Gobierno y justicia',
    corto: 'Instituciones públicas',
    foto: '/img/sectores/gobierno.webp',
    fotoAlt: 'Edificio de la Contraloría General de la República en Lima (foto ilustrativa de banco de imágenes)',
    proyectos: [
      { cliente: 'Ministerio de Defensa', trabajos: ['Diseño e implementación de BMS', 'Fibra óptica para CCTV'], lugar: 'lima' },
      { cliente: 'Penal de Moquegua', trabajos: ['BMS que integra CCTV, accesos, perifoneo, incendios, intrusión y UPS'], lugar: 'moquegua' },
      { cliente: 'Contraloría General de la República', trabajos: ['Cableado de la Gerencia Regional de Control de Arequipa'], lugar: 'arequipa' },
      { cliente: 'Ministerio Público · Corte Superior de Justicia de Arequipa', trabajos: ['Redes de voz y datos para fiscalías y nuevas sedes'], lugar: 'arequipa' },
      { cliente: 'OEFA · Ositran · Provías Nacional · Ministerio de Cultura', trabajos: ['Cableado estructurado y mantenimiento eléctrico'], lugar: 'lima' },
    ],
  },
  {
    id: 'educacion',
    nombre: 'Educación',
    corto: 'Universidades y colegios',
    foto: '/img/sectores/educacion.webp',
    fotoAlt: 'Vista aérea de un campus universitario en Lima (foto ilustrativa de banco de imágenes)',
    proyectos: [
      { cliente: 'Universidad Nacional de San Agustín', trabajos: ['Cableado, red de datos, cobertura inalámbrica, videovigilancia, telefonía IP y audio y video'], lugar: 'arequipa' },
      { cliente: 'Universidad Nacional San Antonio Abad del Cusco', trabajos: ['Cableado, sonido ambiental, detección de incendios y CCTV'], lugar: 'cusco' },
      { cliente: 'Universidad Nacional de Moquegua · GRE Moquegua', trabajos: ['Cableado estructurado de datos'], lugar: 'moquegua' },
      { cliente: 'UNAAT Tarma · UNE Enrique Guzmán y Valle', trabajos: ['Acondicionamiento y mantenimiento de cableado'], lugar: 'tarma' },
      { cliente: 'C.E.P. Sagrado Corazón', trabajos: ['Cableado, data center e instalaciones eléctricas'], lugar: 'arequipa' },
    ],
  },
  {
    id: 'industria',
    nombre: 'Industria, finanzas y transporte',
    corto: 'Empresas privadas',
    foto: '/img/sectores/industria.webp',
    fotoAlt: 'Técnico empalmando fibra óptica en un gabinete (foto ilustrativa de banco de imágenes)',
    proyectos: [
      { cliente: 'Moly-Cop Adesur · Aceros Arequipa', trabajos: ['CCTV de toda la planta', 'Proyectos de sistema contra incendio'], lugar: 'arequipa' },
      { cliente: 'Graña y Montero', trabajos: ['Instalación y certificación de UTP y fibra óptica'], lugar: 'lima' },
      { cliente: 'Financiera Crear · Coopac Kori', trabajos: ['Cableado estructurado y eléctrico en agencias de Arequipa, Ica, Chincha y Trujillo'], lugar: 'ica' },
      { cliente: 'Extel CRM', trabajos: ['Soporte de centro de datos, networking, Fire & Gas y grupo electrógeno'], lugar: 'lima' },
      { cliente: 'Raciemsa · Flores Hermanos · La Ibérica', trabajos: ['Radioenlaces, conectividad y CCTV'], lugar: 'arequipa' },
    ],
  },
];

/** Lugares con proyectos, por región, para el mapa. Claves de PLACES en peru-map.ts. */
export const MAPA: { region: string; nombre: string; lugares: string[]; resumen: string }[] = [
  { region: 'AREQUIPA', nombre: 'Arequipa', lugares: ['arequipa', 'yura', 'cerroverde', 'majes', 'ocona', 'mollendo', 'camana'], resumen: 'YURA, Cerro Verde, UNSA, SEAL, Contraloría, Corte Superior, Clínica del Sur, hospitales de Majes y Ocoña' },
  { region: 'MOQUEGUA', nombre: 'Moquegua', lugares: ['moquegua', 'ilo'], resumen: 'Penal de Moquegua, UNAM, GRE Moquegua, Hospital de Ilo' },
  { region: 'TACNA', nombre: 'Tacna', lugares: ['tacna'], resumen: 'Subestación de Electrosur' },
  { region: 'CUSCO', nombre: 'Cusco', lugares: ['machupicchu', 'cusco', 'antapaccay'], resumen: 'Hidroeléctrica Machupicchu, UNSAAC, Antapaccay' },
  { region: 'APURIMAC', nombre: 'Apurímac', lugares: ['challhuahuacho'], resumen: 'Hospital de Challhuahuacho' },
  { region: 'ICA', nombre: 'Ica', lugares: ['pisco', 'ica'], resumen: 'Hospital San Juan de Dios de Pisco, agencias de Financiera Crear' },
  { region: 'LIMA', nombre: 'Lima', lugares: ['lima', 'ate', 'chosica'], resumen: 'Ministerio de Defensa, OEFA, Ositran, Provías, Petroperú, Extel, hospital de Ate' },
  { region: 'JUNIN', nombre: 'Junín', lugares: ['tarma'], resumen: 'Universidad Nacional Autónoma Altoandina de Tarma' },
  { region: 'LA LIBERTAD', nombre: 'La Libertad', lugares: ['chao', 'trujillo'], resumen: 'Hospital Modular Chao – EsSalud, agencia de Financiera Crear' },
  { region: 'SAN MARTIN', nombre: 'San Martín', lugares: ['picota', 'saposoa', 'jerillo'], resumen: 'Hospitales de Picota, Saposoa y Jerillo' },
  { region: 'UCAYALI', nombre: 'Ucayali', lugares: ['atalaya'], resumen: 'Hospital de Atalaya' },
];

/** Registro completo de proyectos por categoría (project.html + CV 2024). */
export const REGISTRO: { categoria: string; proyectos: Proyecto[] }[] = [
  {
    categoria: 'Hospitales y clínicas',
    proyectos: [
      { cliente: 'Hospitales de Majes, Ocoña, Pisco, Ate, Atalaya, Challhuahuacho, Picota, Saposoa y Jerillo; Centro Médico San Francisco', lugarTexto: 'Arequipa, Ica, Lima, Ucayali, Apurímac y San Martín', trabajos: ['Sistemas de llamado de enfermeras (paciente–enfermera)'] },
      { cliente: 'Sedemi Internacional – Hospital de Contingencia Modular Fijo Chao, EsSalud', lugar: 'chao', trabajos: ['Adquisición, transporte e instalación de módulos'] },
      { cliente: 'Clínica del Sur – SANNA', lugar: 'arequipa', trabajos: ['Gases medicinales', 'Llamado de enfermeras'] },
      { cliente: 'Hospital de Ilo · Hospital San Juan de Dios de Pisco', lugarTexto: 'Ilo (Moquegua) y Pisco (Ica)', trabajos: ['Redes de gases medicinales'] },
      { cliente: 'Draeger – Hospital Regional Honorio Delgado', lugar: 'arequipa', trabajos: ['Pre-instalación de cableado para UCI'] },
    ],
  },
  {
    categoria: 'Cementeras',
    proyectos: [
      { cliente: 'YURA S.A.', lugar: 'yura', trabajos: ['Suministro e instalación de extinción de incendios por agente limpio para la sala de servidores de la sala de control, Línea 3', 'Fibra óptica y cableado estructurado, estabilización Línea 2', 'Cambio de red industrial en Molino 3: migración de Control Net a Ethernet, fusión y pruebas reflectométricas con OTDR', 'Fibra óptica y cableado estructurado para la sala de control y sus periféricos', 'Instalaciones eléctricas, instrumentación, comunicaciones y adecuación de tableros para la modernización de la Molienda de Cemento 2', 'Integración de equipos de aire comprimido de planta'] },
      { cliente: 'YURA S.A. – Honeywell Perú', lugar: 'yura', trabajos: ['CCTV en la ampliación de la nueva planta, con fibra óptica y radioenlace', 'Detección de incendios, cableado estructurado y BMS (EBI)'] },
      { cliente: 'Cal & Cemento Sur', trabajos: ['Cableado estructurado', 'Reparación de fibra óptica'] },
      { cliente: 'Supermix', trabajos: ['Cableado estructurado', 'Montaje de gabinetes y estaciones de trabajo'] },
    ],
  },
  {
    categoria: 'Minería',
    proyectos: [
      { cliente: 'ABB – Sociedad Minera Cerro Verde', lugar: 'cerroverde', trabajos: ['Mantenimiento en salas de media tensión, Planta Concentradora I'] },
      { cliente: 'Compañía Minera Antapaccay', lugar: 'antapaccay', trabajos: ['Tendido de fibra óptica e instalación de access points y antena'] },
    ],
  },
  {
    categoria: 'Energía',
    proyectos: [
      { cliente: 'Hidroeléctrica Machupicchu – GyM', lugar: 'machupicchu', trabajos: ['Suministro e instalación de CCTV, fibra óptica y cableado estructurado'] },
      { cliente: 'Electrosur S.A. – Subestación Tacna', lugar: 'tacna', trabajos: ['Cableado estructurado e instalación de fibra óptica'] },
      { cliente: 'Sociedad Eléctrica del Sur Oeste – SEAL', lugarTexto: 'Mollendo y Camaná (Arequipa)', trabajos: ['Mantenimiento de equipos de comunicaciones, reposición de fibra óptica y fusionado', 'Adquisición e instalación de fibra óptica en las zonales Mollendo y Camaná'] },
      { cliente: 'Petroperú', lugar: 'lima', trabajos: ['Mantenimiento correctivo de detección y alarma contra incendios del edificio administrativo de la Gerencia Corporativa Gas'] },
    ],
  },
  {
    categoria: 'Siderurgia e industria',
    proyectos: [
      { cliente: 'Moly-Cop Adesur', lugar: 'arequipa', trabajos: ['Equipamiento e implementación de CCTV de toda la planta'] },
      { cliente: 'Aceros Arequipa', trabajos: ['Diseño y elaboración de proyectos de sistema contra incendio'] },
      { cliente: 'La Ibérica', trabajos: ['Instalación y configuración de cámaras de seguridad con montaje de tubería'] },
    ],
  },
  {
    categoria: 'Constructoras',
    proyectos: [
      { cliente: 'Graña y Montero', trabajos: ['Instalación, conectorización y certificación de cable UTP y fibra óptica'] },
    ],
  },
  {
    categoria: 'Gobierno y justicia',
    proyectos: [
      { cliente: 'Ministerio de Defensa', lugar: 'lima', trabajos: ['Suministro y conexionado de fibra óptica para CCTV', 'Diseño e implementación de BMS'] },
      { cliente: 'Penal de Moquegua', lugar: 'moquegua', trabajos: ['BMS para CCTV, control de acceso, sonido y perifoneo, control de incendios, intrusión y UPS'] },
      { cliente: 'Contraloría General de la República', lugar: 'arequipa', trabajos: ['Cableado estructurado para el nuevo local de la Gerencia Regional de Control de Arequipa'] },
      { cliente: 'Ministerio Público – Gerencia Administrativa de Arequipa', lugar: 'arequipa', trabajos: ['Cableado estructurado de datos', 'Redes de voz y datos para la Fiscalía Provincial Especializada en Violencia contra la Mujer'] },
      { cliente: 'Corte Superior de Justicia de Arequipa', lugar: 'arequipa', trabajos: ['Cableado estructurado de la red LAN en nuevas sedes'] },
      { cliente: 'OEFA', trabajos: ['Cableado estructurado para las oficinas descentralizadas'] },
      { cliente: 'Ministerio de Cultura', trabajos: ['Mantenimiento preventivo de equipos eléctricos'] },
      { cliente: 'Gerencia Regional de Educación Moquegua', lugar: 'moquegua', trabajos: ['Implementación integral de cableado estructurado de datos'] },
    ],
  },
  {
    categoria: 'Transporte',
    proyectos: [
      { cliente: 'Ositran', lugar: 'lima', trabajos: ['Cableado estructurado y adecuación de la red de la sede Surquillo'] },
      { cliente: 'Provías Nacional', trabajos: ['Cableado estructurado'] },
      { cliente: 'Raciemsa', trabajos: ['Conectividad, cableado estructurado y radioenlaces'] },
      { cliente: 'Empresa de Transportes Flores Hermanos', trabajos: ['Suministro e instalación de CCTV'] },
    ],
  },
  {
    categoria: 'Educación',
    proyectos: [
      { cliente: 'Universidad Nacional de San Agustín', lugar: 'arequipa', trabajos: ['Cableado estructurado, red de datos, cobertura inalámbrica, videovigilancia, telefonía IP y sistemas de audio y video'] },
      { cliente: 'Universidad Nacional San Antonio Abad del Cusco', lugar: 'cusco', trabajos: ['Canalización de cableado estructurado, sonido ambiental, detección y alarma de incendios, CCTV y equipamiento informático'] },
      { cliente: 'Universidad Nacional de Moquegua', lugar: 'moquegua', trabajos: ['Cableado estructurado para la Escuela Profesional de Gestión Pública y Desarrollo Social'] },
      { cliente: 'Universidad Nacional Autónoma Altoandina de Tarma', lugar: 'tarma', trabajos: ['Acondicionamiento de cableado estructurado'] },
      { cliente: 'Universidad Nacional de Educación Enrique Guzmán y Valle', lugar: 'chosica', trabajos: ['Mantenimiento de cableado estructurado'] },
      { cliente: 'C.E.P. Sagrado Corazón', trabajos: ['Cableado estructurado, acondicionamiento de data center, instalaciones eléctricas y mantenimiento de equipos informáticos'] },
    ],
  },
  {
    categoria: 'Financieras y centros de datos',
    proyectos: [
      { cliente: 'Financiera Crear', lugarTexto: 'Arequipa, Chincha, Ica y Trujillo', trabajos: ['Cableado estructurado y eléctrico para las agencias de El Pedregal, Chincha, Ica y Trujillo'] },
      { cliente: 'Cooperativa Coopac Kori', trabajos: ['Sistema de cableado estructurado'] },
      { cliente: 'Extel CRM – Contact Center Managers', lugar: 'lima', trabajos: ['Soporte y mantenimiento de centro de datos, networking, equipos informáticos y sistema Fire & Gas', 'Soporte y mantenimiento de grupo electrógeno'] },
    ],
  },
  {
    categoria: 'Obras civiles',
    proyectos: [
      { cliente: 'SEAL – Sucre (en consorcio)', sector: 'energia', trabajos: ['Obra civil por S/ 495,947.16, ejecutada en 90 días'] },
      { cliente: 'Rillo S.A.', trabajos: ['Mantenimiento de inmueble y cerco perimétrico de 1,200 m'] },
    ],
  },
];

export const CERTIFICACIONES = ['Corning', 'Avaya', 'Panduit', 'Siemon', 'Mircom', 'AMP NetConnect', 'Tripp Lite', 'Fibrefab'];
export const REPRESENTACIONES = ['Gerión', 'Sapling', 'Napco', 'Televés', 'Cambium Networks', 'Microhard', 'Arquero'];

export const OBRAS = [
  { cliente: 'SEAL – Sucre (en consorcio)', trabajo: 'Obra civil', detalle: 'S/ 495,947.16 · 90 días' },
  { cliente: 'Rillo S.A.', trabajo: 'Mantenimiento de inmueble y cerco perimétrico', detalle: '1,200 m de cerco' },
];

export const NOSOTROS = {
  quienes:
    'J&Y Ingenieros Consultores S.A.C. es una empresa peruana, fundada en Arequipa el 6 de diciembre de 2007, que brinda soluciones tecnológicas, de infraestructura, construcción, servicio y mantenimiento. Está homologada y aprobada como integradora de soluciones y servicios TIC, especialista en hospitales de categoría I, II y III.',
  mision:
    'Satisfacer las necesidades de los clientes brindando soluciones de infraestructura, construcción y mantenimiento, apoyados en tecnologías de punta; entregando un servicio de alta calidad en el área de desarrollo tecnológico de las organizaciones y respetando las condiciones contractuales de nuestros clientes, proveedores, contratistas y personal, con una gestión adecuada y responsable.',
  vision:
    'Consolidarnos y mejorar como empresa, de tal manera que J&Y Ingenieros Consultores siga siendo identificada a nivel nacional e internacional por su nivel de calidad y servicio, y ser reconocidos como su mejor opción en el campo de la consultoría e ingeniería.',
  valores: ['Honestidad', 'Responsabilidad', 'Trabajo en equipo', 'Calidad profesional'],
};

