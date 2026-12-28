export type UtilityType = 'water' | 'electricity';

export type ReadingStatus = 'validada' | 'observada' | 'pendiente';

export interface UtilityReading {
  id: string;
  utility: UtilityType;
  period: string;
  /** Clave del mes en formato AAAA-MM, para ordenar y filtrar. */
  monthKey: string;
  readingDate: string;
  previousReading: number;
  currentReading: number;
  status: ReadingStatus;
  note?: string;
}
