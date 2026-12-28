import type { AppNotification } from '../../types/notification';

/** Datos de demostración. Se reemplazarán por el backend NestJS. */
export const MOCK_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'not-001',
    title: 'Nuevo recibo disponible',
    message: 'Tu cuota de mantenimiento de diciembre ya está disponible para consulta.',
    date: '2026-12-24T08:15:00',
    type: 'recibo',
    read: false,
    link: '/receipts',
  },
  {
    id: 'not-002',
    title: 'Incidencia en atención',
    message: 'La fuga de agua del pasaje central está siendo atendida por mantenimiento.',
    date: '2026-12-23T16:40:00',
    type: 'incidencia',
    read: false,
    link: '/incidents',
  },
  {
    id: 'not-003',
    title: 'Comunicado de mantenimiento',
    message: 'La piscina principal estará cerrada el sábado 26 de diciembre por mantenimiento.',
    date: '2026-12-22T11:00:00',
    type: 'noticia',
    read: false,
    link: '/news',
  },
  {
    id: 'not-004',
    title: 'Invitado autorizado',
    message: 'Se autorizó el ingreso de Rosa Díaz para el sábado 20 de diciembre.',
    date: '2026-12-19T18:05:00',
    type: 'invitados',
    read: true,
    link: '/visitors',
  },
  {
    id: 'not-005',
    title: 'Asamblea general de propietarios',
    message: 'Convocatoria a la asamblea general ordinaria del 10 de enero de 2027.',
    date: '2026-12-15T09:00:00',
    type: 'general',
    read: true,
    link: '/news',
  },
];
