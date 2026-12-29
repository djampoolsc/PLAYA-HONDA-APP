export interface RecordedReadingUserDto {
  id: number;
  firstName: string;
  lastName: string;
}

export type ServiceReadingSource = 'app' | 'original';

export interface ServiceReadingDto {
  id: number;
  propertyCode: string;
  readingDate: string;
  electricityReading: number | null;
  waterReading: number | null;
  electricityConsumption: number | null;
  waterConsumption: number | null;
  notes: string | null;
  recordedByUserId: number;
  recordedBy: RecordedReadingUserDto | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Fila del listado administrativo: lecturas de la app e historial original unidos. */
export interface ServiceReadingListItemDto {
  id: string;
  source: ServiceReadingSource;
  readingId: number | null;
  propertyCode: string;
  readingDate: string;
  electricityReading: number | null;
  waterReading: number | null;
  electricityConsumption: number | null;
  waterConsumption: number | null;
  notes: string | null;
  recordedByUserId: number | null;
  recordedBy: RecordedReadingUserDto | null;
  createdAt: Date | string | null;
  updatedAt: Date | string | null;
}

export interface PropertyReadingContextDto {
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
  todayReading: ServiceReadingDto | null;
}

export interface RecordReadingResultDto {
  reading: ServiceReadingDto;
  message: string;
}
