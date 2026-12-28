import type { Suggestion } from '../../types/suggestion';

/**
 * Datos de demostración de recomendaciones del condominio Playa La Honda.
 * Se reemplazarán por la respuesta del backend NestJS.
 */
export const MOCK_SUGGESTIONS: Suggestion[] = [
  {
    id: 'sug-005',
    code: 'SUG-2026-005',
    category: 'areas_comunes',
    subject: 'Instalar un bicicletero techado en la zona norte',
    description:
      'Propongo instalar un bicicletero techado junto al estacionamiento de la zona norte. Muchos propietarios guardamos las bicicletas en los pasillos y estorban el paso.',
    date: '2026-12-20',
    createdAt: '2026-12-20T09:35:00',
    status: 'enviada',
    propertyNumber: 'PH-128',
  },
  {
    id: 'sug-004',
    code: 'SUG-2026-004',
    category: 'eventos',
    subject: 'Cine al aire libre en la zona de usos múltiples',
    description:
      'Sería bueno organizar una vez al mes una noche de cine al aire libre con una pantalla portátil. Es una actividad familiar y de bajo costo para el condominio.',
    date: '2026-12-14',
    createdAt: '2026-12-14T19:10:00',
    status: 'en_evaluacion',
    propertyNumber: 'PH-128',
  },
  {
    id: 'sug-003',
    code: 'SUG-2026-003',
    category: 'servicios',
    subject: 'Puntos de recarga para bicicletas eléctricas',
    description:
      'Cada vez más vecinos usan bicicletas eléctricas. Sugiero evaluar un punto de recarga con medidor propio en el estacionamiento de la zona norte.',
    date: '2026-12-05',
    createdAt: '2026-12-05T11:20:00',
    status: 'aprobada',
    response: 'Aprobado por el comité de áreas comunes. Se incluirá en el presupuesto 2027.',
    propertyNumber: 'PH-128',
  },
  {
    id: 'sug-002',
    code: 'SUG-2026-002',
    category: 'limpieza',
    subject: 'Contenedores diferenciados para reciclaje en cada etapa',
    description:
      'Propongo colocar contenedores diferenciados para plástico, papel y vidrio en puntos visibles de cada etapa, con letreros que expliquen cómo separar los residuos.',
    date: '2026-11-18',
    createdAt: '2026-11-18T15:05:00',
    status: 'implementada',
    response: 'Se instalaron tres puntos de reciclaje en el condominio (zonas norte, central y sur).',
    propertyNumber: 'PH-128',
  },
  {
    id: 'sug-001',
    code: 'SUG-2026-001',
    category: 'seguridad',
    subject: 'Registro digital de visitas con código QR',
    description:
      'Sugiero modernizar el registro de visitas con un código QR por invitado, para agilizar el ingreso en garita y llevar un mejor control de quién entra al condominio.',
    date: '2026-10-28',
    createdAt: '2026-10-28T10:45:00',
    status: 'implementada',
    response: 'Ya está disponible en el portal de propietarios. Cada invitado recibe un QR de registro.',
    propertyNumber: 'PH-128',
  },
];
