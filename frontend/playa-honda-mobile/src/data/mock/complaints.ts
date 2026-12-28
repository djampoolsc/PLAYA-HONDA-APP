import type { Complaint } from '../../types/complaint';

/**
 * Datos de demostración de reclamos del condominio Playa La Honda.
 * Se reemplazarán por la respuesta del backend NestJS.
 */
export const MOCK_COMPLAINTS: Complaint[] = [
  {
    id: 'rec-006',
    code: 'REC-2026-006',
    category: 'mantenimiento',
    subject: 'Bomba de agua con ruido constante',
    description:
      'La bomba de agua del cuarto de bombas de la zona norte hace un ruido constante desde el fin de semana. Se escucha desde las propiedades cercanas, sobre todo por la noche.',
    location: 'Cuarto de bombas · Zona norte',
    photos: [],
    date: '2026-12-21',
    createdAt: '2026-12-21T08:40:00',
    status: 'en_revision',
    propertyNumber: 'PH-128',
  },
  {
    id: 'rec-005',
    code: 'REC-2026-005',
    category: 'seguridad',
    subject: 'Portón peatonal de la playa sin cerradura',
    description:
      'El portón peatonal que da acceso a la playa no tiene cerradura desde el jueves. Cualquier persona puede empujarlo y entrar al condominio sin pasar por garita.',
    location: 'Acceso a la playa · Zona sur',
    photos: [],
    date: '2026-12-19',
    createdAt: '2026-12-19T18:05:00',
    status: 'registrado',
    propertyNumber: 'PH-128',
  },
  {
    id: 'rec-004',
    code: 'REC-2026-004',
    category: 'areas_comunes',
    subject: 'Luces de la zona de parrillas no encienden',
    description:
      'Las tres luminarias de la zona de parrillas de la Etapa 1 no encienden desde el viernes. La zona queda a oscuras después de las 19:00 horas.',
    location: 'Zona de parrillas · Etapa 1',
    photos: [],
    date: '2026-12-12',
    createdAt: '2026-12-12T21:15:00',
    status: 'en_proceso',
    response: 'Mantenimiento revisará el tablero eléctrico y las luminarias durante esta semana.',
    propertyNumber: 'PH-128',
  },
  {
    id: 'rec-003',
    code: 'REC-2026-003',
    category: 'limpieza',
    subject: 'Acumulación de arena en el pasaje 4',
    description:
      'Se acumula arena en el pasaje 4 después de cada día de viento. Dificulta el paso de coches de bebé y sillas de ruedas.',
    location: 'Pasaje 4 · Etapa 1',
    photos: [],
    date: '2026-12-03',
    createdAt: '2026-12-03T10:20:00',
    status: 'atendido',
    response: 'Se realizó la limpieza del pasaje y se reforzó el barrido diario en la zona.',
    propertyNumber: 'PH-128',
  },
  {
    id: 'rec-002',
    code: 'REC-2026-002',
    category: 'electricidad',
    subject: 'Interrupción de luz en el estacionamiento de visitas',
    description:
      'El estacionamiento de visitas se quedó sin alumbrado dos noches seguidas. Los postes de la entrada no encendían.',
    location: 'Estacionamiento de visitas',
    photos: [],
    date: '2026-11-24',
    createdAt: '2026-11-24T07:30:00',
    status: 'cerrado',
    response: 'Se reemplazó el breaker del tablero y se verificó la línea. El alumbrado funciona con normalidad.',
    propertyNumber: 'PH-128',
  },
  {
    id: 'rec-001',
    code: 'REC-2026-001',
    category: 'administracion',
    subject: 'Cobro duplicado en el recibo de octubre',
    description:
      'El recibo de octubre aparece con dos cargos por el mismo concepto de mantenimiento. Solicito la revisión y el ajuste correspondiente.',
    location: 'Propiedad PH-128',
    photos: [],
    date: '2026-11-10',
    createdAt: '2026-11-10T16:45:00',
    status: 'cerrado',
    response: 'Se verificó el cobro y se ajustó el recibo de noviembre con el saldo a favor.',
    propertyNumber: 'PH-128',
  },
];
