/** Tipos de la capa de integración con la base original (solo lectura). */

// ---------------------------------------------------------------------------
// Filas crudas de MySQL (dateStrings activado: fechas como texto).
// ---------------------------------------------------------------------------

export interface RawOwnerRow {
  id_propietario: number;
  documento: string | null;
  nombre_completo: string | null;
  email: string | null;
  telefono: string | null;
  estado: string | null;
  fe_creacion: string | null;
  fe_ultimo_acceso: string | null;
  fe_actualizado: string | null;
}

export interface RawPropertyRow {
  codigo: string | null;
  id_propietario: number;
  manzana: string | null;
  lote: number | null;
  departamento: number | null;
  partida: string | null;
  cuota_soles: number | string | null;
  cuota_internet: number | string | null;
  documento: string | null;
  nombre_completo: string | null;
  email: string | null;
  telefono: string | null;
  estado: string | null;
}

export interface RawReceiptRow {
  id_cuota: number;
  codigo: string | null;
  fecha: string | null;
  moneda: string | null;
  cuota: number | string | null;
  monto_pagado: number | string | null;
  estado: string | null;
  observacion: string | null;
  fecha_cancelado: string | null;
  tipo: string | null;
  fe_creacion: string | null;
  fe_actualizacion: string | null;
}

export interface RawServiceRow {
  id_servicio: number;
  codigo: string | null;
  fecha: string | null;
  luz: number | string | null;
  agua: number | string | null;
  internet: number | string | null;
  monto_pagado: number | string | null;
  fecha_pago: string | null;
  observaciones: string | null;
  fe_creacion: string | null;
  fe_actualizacion: string | null;
  luz_lectura_inicial: number | string | null;
  luz_lectura_final: number | string | null;
  luz_consumo: number | string | null;
  luz_costo_x_kw: number | string | null;
  agua_lectura_inicial: number | string | null;
  agua_lectura_final: number | string | null;
  agua_consumo: number | string | null;
  agua_costo_x_m3: number | string | null;
}

export interface RawBulletinRow {
  id_boletin: number;
  nombre: string | null;
  fe_creacion: string | null;
}

export interface RawAnnouncementRow {
  id_comunicado: number;
  nombre: string | null;
  fe_creacion: string | null;
}

// ---------------------------------------------------------------------------
// Registros normalizados que consume el resto de la aplicación.
// ---------------------------------------------------------------------------

export interface OriginalOwnerRecord {
  ownerId: number;
  document: string | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  status: string | null;
  createdAt: string | null;
  lastAccessAt: string | null;
  updatedAt: string | null;
}

export interface OriginalPropertyOwnerSummary {
  document: string | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  status: string | null;
}

export interface OriginalPropertyRecord {
  propertyCode: string;
  ownerId: number;
  block: string | null;
  lot: number | null;
  unit: number | null;
  registryNumber: string | null;
  maintenanceFeeSoles: number;
  internetFee: number;
  owner: OriginalPropertyOwnerSummary;
}

export interface OriginalReceiptRecord {
  id: number;
  propertyCode: string;
  issueDate: string | null;
  currency: string | null;
  amount: number;
  paidAmount: number;
  status: string | null;
  type: string | null;
  observation: string | null;
  paidAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OriginalServiceUtilityRecord {
  amount: number | null;
  readingStart: number | null;
  readingEnd: number | null;
  consumption: number | null;
  costPerUnit: number | null;
}

export interface OriginalServiceReadingRecord {
  id: number;
  propertyCode: string;
  readingDate: string | null;
  electricity: OriginalServiceUtilityRecord;
  water: OriginalServiceUtilityRecord;
  internetAmount: number | null;
  paidAmount: number | null;
  paidAt: string | null;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OriginalAnnouncementRecord {
  id: number;
  title: string;
  publishedAt: string | null;
}

// ---------------------------------------------------------------------------
// Opciones y resultados de consulta.
// ---------------------------------------------------------------------------

export interface OriginalListOptions {
  limit?: number;
  offset?: number;
}

export interface OriginalListResult<T> {
  items: T[];
  total: number;
}

export type QuerySortOrder = 'asc' | 'desc';

export interface PropertyListOptions extends OriginalListOptions {
  search?: string;
  ownerId?: number;
  ownerDocument?: string;
  block?: string;
  propertyCodes?: readonly string[];
  sortBy?: 'code' | 'block' | 'ownerName' | 'ownerDocument';
  order?: QuerySortOrder;
}

export interface ReceiptListOptions extends OriginalListOptions {
  fromDate?: string;
  toDate?: string;
  status?: string;
  currency?: string;
  sortBy?: 'issuedAt' | 'amount' | 'propertyCode';
  order?: QuerySortOrder;
}

export interface ReceiptQueryOptions extends ReceiptListOptions {
  propertyCodes?: readonly string[];
}

export interface ServiceReadingListOptions extends OriginalListOptions {
  fromDate?: string;
  toDate?: string;
  onlyWithReadings?: boolean;
  utility?: 'water' | 'electricity';
  sortBy?: 'readingDate' | 'propertyCode';
  order?: QuerySortOrder;
}

export interface ServiceReadingQueryOptions extends ServiceReadingListOptions {
  propertyCodes?: readonly string[];
}
