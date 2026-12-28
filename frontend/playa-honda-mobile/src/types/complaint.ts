export type ComplaintStatus = 'registrado' | 'en_revision' | 'en_proceso' | 'atendido' | 'cerrado';

export type ComplaintCategory =
  'agua' | 'electricidad' | 'mantenimiento' | 'seguridad' | 'limpieza' | 'areas_comunes' | 'administracion' | 'otros';

export interface Complaint {
  id: string;
  /** Código visible de seguimiento, por ejemplo REC-2026-007. */
  code: string;
  category: ComplaintCategory;
  subject: string;
  description: string;
  /** Ubicación o propiedad relacionada con el reclamo. */
  location: string;
  /** Fotografías adjuntas en data URL (se guardan en este dispositivo). */
  photos: string[];
  /** Fecha de registro en formato AAAA-MM-DD. */
  date: string;
  /** Fecha y hora de creación del registro (ISO). */
  createdAt: string;
  status: ComplaintStatus;
  /** Respuesta o nota de la administración. */
  response?: string;
  propertyNumber: string;
}

/** Datos que envía el formulario para registrar un reclamo. */
export type ComplaintInput = Omit<Complaint, 'id' | 'code' | 'createdAt' | 'status' | 'response'>;
