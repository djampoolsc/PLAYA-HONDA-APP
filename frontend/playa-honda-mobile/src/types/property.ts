export interface PropertyInfo {
  /** Código de la propiedad en la tabla Propiedades. */
  codigo: string;
  manzana: string;
  lote: string;
  departamento: number;
  /** Partida electrónica del predio. */
  partida: string;
  address: string;
  /** Cuota ordinaria mensual en soles. */
  cuotaSoles: number;
  /** Cuota de internet en soles. */
  cuotaInternet: number;
  status: string;
  statusDetail: string;
}
