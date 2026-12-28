/* Etiquetas en español y formatos de fecha, hora y moneda. */

const STATUS_LABELS: Record<string, string> = {
  // Casos
  REGISTERED: 'Registrado',
  UNDER_REVIEW: 'En revisión',
  IN_PROGRESS: 'En proceso',
  PENDING: 'Pendiente',
  RESPONDED: 'Respondida',
  RESOLVED: 'Resuelto',
  CLOSED: 'Cerrado',
  // Invitados
  AUTHORIZED: 'Autorizado',
  REJECTED: 'Rechazado',
  CHECKED_IN: 'Dentro',
  CHECKED_OUT: 'Salió',
  CANCELLED: 'Cancelado',
  // Usuarios
  ACTIVE: 'Activo',
  SUSPENDED: 'Suspendido',
  // Vínculos
  VERIFIED: 'Verificado',
  REVOKED: 'Revocado',
  // Noticias
  DRAFT: 'Borrador',
  PUBLISHED: 'Publicado',
  INACTIVE: 'Inactivo',
  // Recibos
  pagado: 'Pagado',
  pendiente: 'Pendiente',
  vencido: 'Vencido',
};

export function labelStatus(value: string | null | undefined): string {
  if (!value) return '—';
  return STATUS_LABELS[value] ?? value;
}

const TONES: Record<string, string> = {
  // éxito
  ACTIVE: 'success',
  PUBLISHED: 'success',
  VERIFIED: 'success',
  AUTHORIZED: 'success',
  CHECKED_IN: 'success',
  RESOLVED: 'success',
  pagado: 'success',
  RESPONDED: 'success',
  // información
  UNDER_REVIEW: 'info',
  IN_PROGRESS: 'info',
  CHECKED_OUT: 'info',
  // atención
  PENDING: 'warning',
  REGISTERED: 'warning',
  pendiente: 'warning',
  DRAFT: 'warning',
  // peligro
  SUSPENDED: 'danger',
  REJECTED: 'danger',
  CANCELLED: 'danger',
  vencido: 'danger',
  // neutro
  CLOSED: 'neutral',
  INACTIVE: 'neutral',
  REVOKED: 'neutral',
};

export function toneStatus(value: string | null | undefined): string {
  if (!value) return 'neutral';
  return TONES[value] ?? 'neutral';
}

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  URGENT: 'Urgente',
};

export function labelPriority(value: string | null | undefined): string {
  if (!value) return '—';
  return PRIORITY_LABELS[value] ?? value;
}

export function tonePriority(value: string | null | undefined): string {
  switch (value) {
    case 'URGENT':
      return 'danger';
    case 'HIGH':
      return 'warning';
    case 'MEDIUM':
      return 'info';
    default:
      return 'neutral';
  }
}

export const NEWS_CATEGORIES: Record<string, string> = {
  COMUNICADOS: 'Comunicados',
  SEGURIDAD: 'Seguridad',
  MANTENIMIENTO: 'Mantenimiento',
  EVENTOS: 'Eventos',
  ADMINISTRACION: 'Administración',
  INFORMACION_GENERAL: 'Información general',
};

export function labelNewsCategory(value: string | null | undefined): string {
  if (!value) return '—';
  return NEWS_CATEGORIES[value] ?? value;
}

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'Superadministrador',
  ADMIN: 'Administrador',
  RESIDENT: 'Residente',
  SECURITY: 'Seguridad',
  STAFF: 'Personal',
};

export function labelRole(code: string | null | undefined, fallback?: string | null): string {
  if (!code) return fallback ?? '—';
  return ROLE_LABELS[code] ?? fallback ?? code;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

export function formatMoney(amount: number | string | null | undefined, currency = 'PEN'): string {
  if (amount === null || amount === undefined || amount === '') return '—';
  const value = typeof amount === 'string' ? Number(amount) : amount;
  if (Number.isNaN(value)) return String(amount);
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency }).format(value);
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function fullName(person: { firstName?: string | null; lastName?: string | null } | null | undefined): string {
  if (!person) return '—';
  return [person.firstName, person.lastName].filter(Boolean).join(' ').trim() || '—';
}

export function truncate(text: string | null | undefined, max = 80): string {
  if (!text) return '—';
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Quita etiquetas HTML para vistas previas de noticias. */
export function stripHtml(html: string | null | undefined): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
