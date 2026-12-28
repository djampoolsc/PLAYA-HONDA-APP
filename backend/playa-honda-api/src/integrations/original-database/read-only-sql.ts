const ALLOWED_START = /^(select|with|show|explain|describe|desc)\b/i;

const FORBIDDEN_KEYWORDS =
  /\b(insert|update|delete|replace|drop|alter|create|truncate|rename|grant|revoke|call|do|handler|load|lock|unlock|set|prepare|execute|deallocate)\b/i;

const FORBIDDEN_PATTERNS: RegExp[] = [
  /\binto\s+(outfile|dumpfile)\b/i,
  /\bfor\s+update\b/i,
  /\block\s+in\s+share\s+mode\b/i,
];

/** Quita literales de texto y comentarios para analizar solo la estructura SQL. */
function stripStringsAndComments(sql: string): string {
  return sql
    .replace(/'(?:''|\\.|[^'\\])*'/g, "''")
    .replace(/"(?:""|\\.|[^"\\])*"/g, '""')
    .replace(/--[^\n]*/g, ' ')
    .replace(/#[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ');
}

/**
 * Comprueba que una consulta a la base original sea de solo lectura y de una sola sentencia.
 * Lanza un error si la consulta puede modificar datos o estructura.
 */
export function assertReadOnlySql(sql: string): void {
  const normalized = sql.trim();
  if (normalized.length === 0) {
    throw new Error('La consulta SQL está vacía.');
  }

  if (/\/\*!/.test(normalized)) {
    throw new Error('No se permiten comentarios ejecutables de MySQL en la base original.');
  }

  const cleaned = stripStringsAndComments(normalized);

  if (cleaned.includes(';')) {
    throw new Error('Solo se permite una sentencia SQL por consulta.');
  }

  if (!ALLOWED_START.test(cleaned.trim())) {
    throw new Error('La base original solo admite consultas de lectura.');
  }

  if (FORBIDDEN_KEYWORDS.test(cleaned)) {
    throw new Error('La consulta contiene una palabra clave no permitida para la base original.');
  }

  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(cleaned)) {
      throw new Error('La consulta contiene una operación no permitida para la base original.');
    }
  }
}
