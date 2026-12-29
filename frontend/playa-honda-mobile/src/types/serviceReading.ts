export interface RecordedReadingUser {
  id: number;
  firstName: string;
  lastName: string;
}

export interface ServiceReadingRecord {
  id: number;
  propertyCode: string;
  readingDate: string;
  electricityReading: number | null;
  waterReading: number | null;
  electricityConsumption: number | null;
  waterConsumption: number | null;
  notes: string | null;
  recordedByUserId: number;
  recordedBy: RecordedReadingUser | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyReadingContext {
  property: {
    codigo: string;
    manzana: string;
    lote: string;
    departamento: number;
    propietarioNombre: string;
  };
  previous: {
    electricityReading: number | null;
    waterReading: number | null;
  };
  todayReading: ServiceReadingRecord | null;
}

export interface RecordServiceReadingPayload {
  propertyCode: string;
  readingDate?: string;
  electricityReading?: number;
  waterReading?: number;
  notes?: string;
}
