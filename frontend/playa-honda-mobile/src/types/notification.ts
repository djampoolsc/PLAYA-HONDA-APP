export type NotificationType = 'recibo' | 'incidencia' | 'noticia' | 'invitados' | 'general';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  type: NotificationType;
  read: boolean;
  /** Ruta que se abre al tocar la notificación. */
  link?: string;
}
