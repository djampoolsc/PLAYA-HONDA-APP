import {
  alertCircleOutline,
  bulbOutline,
  businessOutline,
  chatboxEllipsesOutline,
  eyeOutline,
  newspaperOutline,
  peopleOutline,
  calendarOutline,
  checkboxOutline,
  cardOutline,
  receiptOutline,
  waterOutline,
} from 'ionicons/icons';

export type AccentTone = 'teal' | 'ocean' | 'gold' | 'navy';

export interface QuickAccessItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  path: string;
  tone: AccentTone;
}

/**
 * Accesos rápidos del dashboard.
 * Cada tarjeta abre el módulo correspondiente.
 */
export const QUICK_ACCESS: QuickAccessItem[] = [
  {
    id: 'payments',
    title: 'Pagos',
    description: 'Registra comprobantes de pago',
    icon: cardOutline,
    path: '/payments',
    tone: 'teal',
  },
  {
    id: 'surveys',
    title: 'Encuestas',
    description: 'Participa en decisiones del condominio',
    icon: checkboxOutline,
    path: '/surveys',
    tone: 'ocean',
  },
  {
    id: 'reservations',
    title: 'Reservas',
    description: 'Reserva piscina, parrillas y áreas comunes',
    icon: calendarOutline,
    path: '/reservations',
    tone: 'gold',
  },
  {
    id: 'receipts',
    title: 'Recibos',
    description: 'Consulta y descarga tus recibos',
    icon: receiptOutline,
    path: '/receipts',
    tone: 'gold',
  },
  {
    id: 'property',
    title: 'Información de propiedad',
    description: 'Datos de tu lote y contacto',
    icon: businessOutline,
    path: '/property',
    tone: 'ocean',
  },
  {
    id: 'services',
    title: 'Servicios de luz y agua',
    description: 'Lecturas y consumo mensual',
    icon: waterOutline,
    path: '/services',
    tone: 'teal',
  },
  {
    id: 'visitors',
    title: 'Registro de invitados',
    description: 'Registra y autoriza visitas',
    icon: peopleOutline,
    path: '/visitors',
    tone: 'navy',
  },
  {
    id: 'news',
    title: 'Noticias',
    description: 'Comunicados del condominio',
    icon: newspaperOutline,
    path: '/news',
    tone: 'ocean',
  },
  {
    id: 'complaints',
    title: 'Reclamos',
    description: 'Registra y sigue tus casos',
    icon: chatboxEllipsesOutline,
    path: '/complaints',
    tone: 'teal',
  },
  {
    id: 'observations',
    title: 'Observaciones',
    description: 'Informa lo que veas en el condominio',
    icon: eyeOutline,
    path: '/observations',
    tone: 'gold',
  },
  {
    id: 'suggestions',
    title: 'Recomendaciones',
    description: 'Ideas para mejorar el condominio',
    icon: bulbOutline,
    path: '/suggestions',
    tone: 'navy',
  },
  {
    id: 'incidents',
    title: 'Incidencias',
    description: 'Reporta y da seguimiento a incidencias',
    icon: alertCircleOutline,
    path: '/incidents',
    tone: 'gold',
  },
];
