import { query } from '../database.js';

export interface OwnerRow {
  id_propietario: number;
  usuario: string | null;
  documento: string | null;
  nombre_completo: string | null;
  email: string | null;
  telefono: string | null;
  estado: string | null;
  codigo: string | null;
  manzana: string | null;
  lote: number | null;
  departamento: number | null;
  partida: string | null;
  cuota_soles: number | null;
  cuota_internet: number | null;
}

export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dni: string;
  propertyNumber: string;
}

/** "APELLIDOS, NOMBRES" -> firstName: NOMBRES, lastName: APELLIDOS. */
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const value = fullName.trim();
  const comma = value.indexOf(',');
  if (comma === -1) {
    return { firstName: value, lastName: '' };
  }
  return {
    firstName: value.slice(comma + 1).trim(),
    lastName: value.slice(0, comma).trim(),
  };
}

export function toSessionUser(row: OwnerRow): SessionUser {
  const { firstName, lastName } = splitFullName(row.nombre_completo ?? '');
  return {
    id: String(row.id_propietario),
    firstName,
    lastName,
    email: row.email ?? '',
    phone: row.telefono ?? '',
    dni: (row.documento ?? '').trim(),
    propertyNumber: row.codigo ?? '',
  };
}

const OWNER_SELECT = `
  SELECT p.id_propietario, p.usuario, p.documento, p.nombre_completo, p.email, p.telefono, p.estado,
         pr.codigo, pr.manzana, pr.lote, pr.departamento, pr.partida, pr.cuota_soles, pr.cuota_internet
    FROM Propietarios p
    LEFT JOIN Propiedades pr ON pr.id_propietario = p.id_propietario
`;

export async function findOwnerById(id: number): Promise<OwnerRow | null> {
  const rows = await query<OwnerRow[]>(`${OWNER_SELECT} WHERE p.id_propietario = ? ORDER BY pr.codigo LIMIT 1`, [id]);
  return rows[0] ?? null;
}

/** Códigos de todas las propiedades hijas del propietario. */
export async function getPropertyCodes(ownerId: number): Promise<string[]> {
  const rows = await query<{ codigo: string }[]>(
    'SELECT codigo FROM Propiedades WHERE id_propietario = ? ORDER BY codigo',
    [ownerId],
  );
  return rows.map((row) => row.codigo).filter(Boolean);
}
