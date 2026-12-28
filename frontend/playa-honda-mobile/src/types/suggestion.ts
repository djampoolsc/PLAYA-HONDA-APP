export type SuggestionStatus = 'enviada' | 'en_evaluacion' | 'aprobada' | 'implementada';

export type SuggestionCategory =
  'areas_comunes' | 'seguridad' | 'limpieza' | 'mantenimiento' | 'eventos' | 'servicios' | 'otros';

export interface Suggestion {
  id: string;
  /** Código visible de seguimiento, por ejemplo SUG-2026-006. */
  code: string;
  category: SuggestionCategory;
  subject: string;
  description: string;
  /** Imagen adjunta opcional en data URL (se guarda en este dispositivo). */
  image?: string;
  /** Fecha de envío en formato AAAA-MM-DD. */
  date: string;
  /** Fecha y hora de creación del registro (ISO). */
  createdAt: string;
  status: SuggestionStatus;
  /** Respuesta o nota de la administración. */
  response?: string;
  propertyNumber: string;
}

/** Datos que envía el formulario para enviar una recomendación. */
export type SuggestionInput = Omit<Suggestion, 'id' | 'code' | 'createdAt' | 'status' | 'response'>;
