/** Lee una lista guardada en localStorage. Devuelve null si no existe o está dañada. */
export function readStoredList<T>(key: string): T[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

/** Guarda una lista en localStorage. Devuelve false si el almacenamiento no está disponible o está lleno. */
export function writeStoredList<T>(key: string, items: T[]): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}
