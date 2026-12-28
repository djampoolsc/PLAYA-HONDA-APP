export type ObservationStatus = 'registrada' | 'en_revision' | 'en_atencion' | 'atendida';

export type ObservationCategory =
  'areas_comunes' | 'limpieza' | 'mantenimiento' | 'seguridad' | 'convivencia' | 'otros';

export interface Observation {
  id: string;
  /** Código visible de seguimiento, por ejemplo OBS-2026-006. */
  code: string;
  category: ObservationCategory;
  description: string;
  location: string;
  /** Fotografías opcionales en data URL (se guardan en este dispositivo). */
  photos: string[];
  /** Fecha de la observación en formato AAAA-MM-DD. */
  date: string;
  /** Fecha y hora de creación del registro (ISO). */
  createdAt: string;
  status: ObservationStatus;
  /** Respuesta o nota de la administración. */
  response?: string;
  propertyNumber: string;
}

/** Datos que envía el formulario para registrar una observación. */
export type ObservationInput = Omit<Observation, 'id' | 'code' | 'createdAt' | 'status' | 'response'>;
