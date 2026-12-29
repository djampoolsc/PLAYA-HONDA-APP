export type VisitorDocumentType = 'DNI' | 'PASAPORTE' | 'CE';

export interface ParsedGuest {
  fullName: string;
  document: string;
  documentType: VisitorDocumentType;
}

export interface ParsedVisitorMessage {
  guests: ParsedGuest[];
  /** Fecha de ingreso en formato AAAA-MM-DD, si el mensaje la incluye. */
  visitDate: string | null;
  /** Fecha de salida en formato AAAA-MM-DD, si el mensaje la incluye. */
  exitDate: string | null;
  vehicles: string | null;
  responsible: ParsedGuest | null;
}

/** Encabezados o notas de un mensaje de invitados que no son personas. */
const HEADER_PATTERN =
  /^(?:c[oó]digo\s+(?:de\s+)?propiedad|propietario|propiedad|partida|estado|garita|invitados?|inquilinos?|coordinaciones?|ingreso|salida|responsable(?:\s+del\s+grupo)?|veh[ií]culos?|prohibido|no\s+se\s+permite|observaciones?|notas?)\b/i;

const DOCUMENT_TYPE = 'd\\.?n\\.?i\\.?|pasaporte|pasap\\.?|c\\.?e\\.?|carn[eé](?:\\s+de\\s+extranjer[ií]a)?';

/** "Nombre Apellido, DNI 41219648" o "Nombre Apellido, Pasaporte PAT 550397". */
const TYPE_FIRST_RE = new RegExp(
  `^(?<name>.+?)[\\s,;:\\-–—]+(?<type>${DOCUMENT_TYPE})\\s*[:#.\\-]?\\s*(?<num>\\d{5,12}|[a-z0-9]{1,4}[\\s-]?\\d{5,9})\\s*$`,
  'iu',
);

/** "Nombre Apellido, 41219648" o "Nombre Apellido 41219648". */
const DOC_ONLY_RE = /^(?<name>.+?)[\s,;:\-–—]+(?<num>\d{6,12}|[a-z]{2,4}[\s-]?\d{5,9})\s*$/iu;

const NUMBERED_LINE_RE = /^\d{1,3}\s*[.)\-:]\s*(.+)$/u;

export function guestKey(guest: Pick<ParsedGuest, 'fullName' | 'document'>): string {
  const document = guest.document.replace(/[\s-]/g, '').toUpperCase();
  return document ? `doc:${document}` : `name:${guest.fullName.toLowerCase()}`;
}

function cleanName(value: string): string {
  return value
    .replace(/^\s*\d{1,3}\s*[.)\-:]\s*/u, '')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[^\p{L}\p{N}]+$/u, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDocument(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toUpperCase();
}

function isValidName(value: string): boolean {
  return value.length >= 3 && /\p{L}.*\p{L}/u.test(value) && !/\d/.test(value);
}

function isValidDocument(value: string): boolean {
  return /^[A-Z0-9][A-Z0-9 -]{4,29}$/.test(value);
}

function normalizeType(token: string | undefined, document: string): VisitorDocumentType {
  const value = (token ?? '').toLowerCase();
  if (value.startsWith('p') || value.startsWith('pasap')) {
    return 'PASAPORTE';
  }
  if (value.startsWith('d')) {
    return 'DNI';
  }
  if (value) {
    return 'CE';
  }
  if (/^\d{8}$/.test(document)) {
    return 'DNI';
  }
  return /[A-Z]/.test(document) ? 'PASAPORTE' : 'CE';
}

function parsePerson(raw: string): ParsedGuest | null {
  const text = cleanName(raw);
  if (!text) {
    return null;
  }

  const typeFirst = text.match(TYPE_FIRST_RE);
  if (typeFirst?.groups) {
    const fullName = cleanName(typeFirst.groups.name);
    const document = normalizeDocument(typeFirst.groups.num);
    if (!isValidName(fullName) || !isValidDocument(document)) {
      return null;
    }
    return { fullName, document, documentType: normalizeType(typeFirst.groups.type, document) };
  }

  const docOnly = text.match(DOC_ONLY_RE);
  if (docOnly?.groups) {
    const fullName = cleanName(docOnly.groups.name);
    const document = normalizeDocument(docOnly.groups.num);
    if (!isValidName(fullName) || !isValidDocument(document)) {
      return null;
    }
    return { fullName, document, documentType: normalizeType(undefined, document) };
  }

  return null;
}

function toDateKey(day: string, month: string, year: string): string | null {
  const dayNumber = Number(day);
  const monthNumber = Number(month);
  let yearNumber = Number(year);
  if (year.length === 2) {
    yearNumber += 2000;
  }
  const date = new Date(yearNumber, monthNumber - 1, dayNumber);
  if (
    date.getFullYear() !== yearNumber ||
    date.getMonth() !== monthNumber - 1 ||
    date.getDate() !== dayNumber
  ) {
    return null;
  }
  return `${yearNumber}-${String(monthNumber).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
}

function extractDate(value: string): string | null {
  const match = value.match(/(\d{1,2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{2,4})/);
  if (!match) {
    return null;
  }
  return toDateKey(match[1], match[2], match[3]);
}

function extractValue(line: string): string {
  const index = line.indexOf(':');
  return index >= 0 ? line.slice(index + 1).trim() : '';
}

/**
 * Separa un mensaje escrito como en WhatsApp en datos de invitados.
 * Acepta el formato completo (fechas, responsable, vehículos y lista numerada)
 * y también una lista simple con una persona por línea.
 */
export function parseVisitorMessage(text: string): ParsedVisitorMessage {
  const result: ParsedVisitorMessage = {
    guests: [],
    visitDate: null,
    exitDate: null,
    vehicles: null,
    responsible: null,
  };
  if (!text || !text.trim()) {
    return result;
  }

  const seen = new Set<string>();
  let expectResponsible = false;

  const addGuest = (guest: ParsedGuest) => {
    const key = guestKey(guest);
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    result.guests.push(guest);
  };

  const lines = text.replace(/\r/g, '').split('\n');
  for (const rawLine of lines) {
    const cleaned = rawLine.replace(/\*/g, '').replace(/\u00a0/g, ' ').trim();
    if (!cleaned) {
      continue;
    }

    const withoutEmoji = cleaned.replace(/^[^\p{L}\p{N}]+/u, '').trim();
    if (!withoutEmoji) {
      continue;
    }

    const numbered = withoutEmoji.match(NUMBERED_LINE_RE);
    const body = numbered ? numbered[1].trim() : withoutEmoji;

    // Encabezados y notas: se leen los datos que interesan y no son personas.
    if (HEADER_PATTERN.test(body)) {
      const keyword = body.toLowerCase();
      const value = extractValue(body);
      if (keyword.startsWith('ingreso')) {
        result.visitDate = extractDate(value) ?? result.visitDate;
      } else if (keyword.startsWith('salida')) {
        result.exitDate = extractDate(value) ?? result.exitDate;
      } else if (keyword.startsWith('veh')) {
        result.vehicles = value || result.vehicles;
      } else if (keyword.startsWith('responsable')) {
        const person = value ? parsePerson(value) : null;
        if (person) {
          result.responsible = person;
          addGuest(person);
          expectResponsible = false;
        } else {
          expectResponsible = true;
        }
      }
      continue;
    }

    const person = parsePerson(body);
    if (person) {
      if (expectResponsible) {
        result.responsible = person;
        expectResponsible = false;
      }
      addGuest(person);
      continue;
    }

    if (numbered) {
      // Línea numerada sin documento: se acepta igual como invitado.
      const name = cleanName(body);
      if (isValidName(name)) {
        const guest: ParsedGuest = { fullName: name, document: '', documentType: 'DNI' };
        if (expectResponsible) {
          result.responsible = guest;
          expectResponsible = false;
        }
        addGuest(guest);
      }
    }

    expectResponsible = false;
  }

  return result;
}
