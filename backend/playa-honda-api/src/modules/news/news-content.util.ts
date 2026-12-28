/**
 * Comprobaciones básicas para contenido enriquecido. No sustituyen la
 * sanitización final en el cliente, pero rechazan etiquetas y atributos peligrosos.
 */
const UNSAFE_HTML_PATTERNS: readonly RegExp[] = [
  /<\s*(script|style|iframe|object|embed|form|meta|link|base)\b/i,
  /\son[a-z]+\s*=/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
];

export function hasUnsafeHtml(content: string): boolean {
  return UNSAFE_HTML_PATTERNS.some((pattern) => pattern.test(content));
}
