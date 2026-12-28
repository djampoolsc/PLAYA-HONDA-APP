export type IncidentPriority = 'baja' | 'media' | 'alta' | 'urgente';

export type IncidentStatus = 'registrada' | 'pendiente' | 'en_atencion' | 'resuelta';

export type IncidentType = 'agua' | 'alumbrado' | 'accesos' | 'limpieza' | 'areas_comunes' | 'seguridad' | 'otros';

export interface Incident {
  id: string;
  /** Código visible de seguimiento, por ejemplo INC-2026-042. */
  code: string;
  /** Tipo de incidencia. */
  type: IncidentType;
  title: string;
  description: string;
  location: string;
  priority: IncidentPriority;
  /** Evidencias fotográficas en data URL (se guardan en este dispositivo). */
  photos: string[];
  /** Fecha de registro en formato AAAA-MM-DD. */
  date: string;
  status: IncidentStatus;
  /** Nota o respuesta de administración. */
  response?: string;
  propertyNumber: string;
  /** Fecha y hora de creación del registro (ISO). */
  createdAt: string;
}

/** Datos que envía el formulario para registrar una incidencia. */
export type IncidentInput = Omit<Incident, 'id' | 'code' | 'createdAt' | 'status' | 'response'>;
