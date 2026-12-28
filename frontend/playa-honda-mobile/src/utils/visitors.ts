import type { Visitor, VisitorStatus } from '../types/visitor';

export type VisitorStatusTone = 'success' | 'warning' | 'danger' | 'info';

export const VISITOR_STATUS_META: Record<VisitorStatus, { label: string; tone: VisitorStatusTone }> = {
  autorizado: { label: 'Autorizado', tone: 'success' },
  pendiente: { label: 'Pendiente', tone: 'warning' },
  finalizado: { label: 'Finalizado', tone: 'info' },
  rechazado: { label: 'Rechazado', tone: 'danger' },
};

/** Orden de los estados en los filtros. */
export const VISITOR_STATUS_ORDER: VisitorStatus[] = ['autorizado', 'pendiente', 'finalizado', 'rechazado'];

/**
 * Visita vigente: la fecha es hoy o futura y la autorización sigue activa
 * (autorizada o pendiente). El resto va al historial.
 */
export function isUpcomingVisitor(visitor: Visitor, todayKey: string): boolean {
  return (visitor.status === 'autorizado' || visitor.status === 'pendiente') && visitor.visitDate >= todayKey;
}
