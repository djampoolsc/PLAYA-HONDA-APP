export type VisitorStatus = 'autorizado' | 'pendiente' | 'rechazado' | 'finalizado';

export interface Visitor {
  id: string;
  fullName: string;
  document: string;
  /** Fecha de la visita en formato AAAA-MM-DD. */
  visitDate: string;
  /** Hora de ingreso estimada en formato HH:mm (24 h). */
  entryTime: string;
  /** Hora de salida estimada en formato HH:mm (24 h). */
  exitTime: string;
  guests: number;
  notes?: string;
  status: VisitorStatus;
  /** Código que representa el QR de demostración del registro. */
  qrCode: string;
  propertyNumber: string;
  /** Fecha y hora de creación del registro (ISO). */
  createdAt: string;
}

/** Tipo de documento que se envía al registrar un invitado. */
export type VisitorDocumentType = 'DNI' | 'PASAPORTE' | 'CE';

/** Datos que envía el formulario para registrar un invitado. */
export type VisitorInput = Omit<Visitor, 'id' | 'status' | 'qrCode' | 'createdAt'> & {
  documentType?: VisitorDocumentType;
};
