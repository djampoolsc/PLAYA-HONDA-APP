import type { Observation } from '../../types/observation';

/**
 * Datos de demostración de observaciones del condominio Playa La Honda.
 * Se reemplazarán por la respuesta del backend NestJS.
 */
export const MOCK_OBSERVATIONS: Observation[] = [
  {
    id: 'obs-005',
    code: 'OBS-2026-005',
    category: 'limpieza',
    description:
      'Hay bolsas de basura acumuladas junto al contenedor de la zona norte desde el domingo. El contenedor está lleno y los residuos quedan a la vista.',
    location: 'Zona norte · Junto al estacionamiento',
    photos: [],
    date: '2026-12-22',
    createdAt: '2026-12-22T08:10:00',
    status: 'registrada',
    propertyNumber: 'PH-128',
  },
  {
    id: 'obs-004',
    code: 'OBS-2026-004',
    category: 'areas_comunes',
    description:
      'El columpio de la zona infantil tiene un tornillo flojo en la base. El asiento se mueve más de lo normal cuando los niños lo usan.',
    location: 'Zona infantil · Etapa 1',
    photos: [],
    date: '2026-12-18',
    createdAt: '2026-12-18T17:25:00',
    status: 'en_revision',
    response: 'Mantenimiento programó la revisión y el ajuste de los juegos infantiles.',
    propertyNumber: 'PH-128',
  },
  {
    id: 'obs-003',
    code: 'OBS-2026-003',
    category: 'mantenimiento',
    description:
      'El grifo de la zona de parrillas gotea de forma constante, incluso cuando está cerrado. Se forma un charco pequeño en el piso.',
    location: 'Zona de parrillas',
    photos: [],
    date: '2026-12-11',
    createdAt: '2026-12-11T13:50:00',
    status: 'en_atencion',
    response: 'Se cerró el paso de agua y se programó el cambio del grifo.',
    propertyNumber: 'PH-128',
  },
  {
    id: 'obs-002',
    code: 'OBS-2026-002',
    category: 'convivencia',
    description:
      'Se escuchan ruidos molestos después de la medianoche en el pasaje 2. Se repiten varios días de la semana.',
    location: 'Pasaje 2 · Lote 14',
    photos: [],
    date: '2026-12-02',
    createdAt: '2026-12-02T23:55:00',
    status: 'atendida',
    response: 'Seguridad conversó con los residentes y reforzó la ronda nocturna.',
    propertyNumber: 'PH-128',
  },
  {
    id: 'obs-001',
    code: 'OBS-2026-001',
    category: 'seguridad',
    description: 'La luminaria del camino a la playa está apagada desde hace una semana. El tramo queda muy oscuro.',
    location: 'Camino a la playa · Zona central',
    photos: [],
    date: '2026-11-21',
    createdAt: '2026-11-21T20:15:00',
    status: 'atendida',
    response: 'Se reemplazó la luminaria y se verificó el resto del tramo.',
    propertyNumber: 'PH-128',
  },
];
