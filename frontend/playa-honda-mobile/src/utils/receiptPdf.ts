import type { Receipt } from '../types/receipt';

import { buildTextPdf } from './pdf';
import type { PdfLine } from './pdf';

/** Genera el PDF simulado de un recibo. */
export function buildReceiptPdf(
  receipt: Receipt,
  ownerName: string,
  propertyNumber: string,
  isDemo = false,
): Blob {
  const symbol = receipt.currency === 'USD' ? 'US$' : 'S/';
  const lines: PdfLine[] = [
    { text: 'CONDOMINIO PLAYA LA HONDA', size: 18, bold: true, gapBefore: 8 },
    { text: 'Cerro Azul, Km 124.6', size: 10, gapBefore: 4 },
    { text: 'RECIBO DE MANTENIMIENTO', size: 14, bold: true, gapBefore: 28 },
    { text: `Nro. ${receipt.number}`, bold: true, gapBefore: 18 },
    { text: `Periodo: ${receipt.period}`, gapBefore: 10 },
    { text: `Fecha de emision: ${receipt.issuedAt}`, gapBefore: 4 },
    { text: `Fecha de vencimiento: ${receipt.dueAt}`, gapBefore: 4 },
  ];

  if (receipt.paidAt) {
    lines.push({ text: `Fecha de pago: ${receipt.paidAt}`, gapBefore: 4 });
  }

  lines.push(
    { text: `Propietario: ${ownerName}`, gapBefore: 20 },
    { text: `Propiedad: ${propertyNumber}`, gapBefore: 4 },
    { text: '------------------------------------------------------------', gapBefore: 22 },
    { text: 'Concepto', bold: true, gapBefore: 10 },
    { text: receipt.concept, gapBefore: 4 },
    { text: `Importe: ${symbol} ${receipt.amount.toFixed(2)}`, bold: true, size: 13, gapBefore: 14 },
    { text: `Estado: ${receipt.status.toUpperCase()}`, bold: true, gapBefore: 10 },
  );
  if (isDemo) {
    lines.push({
      text: 'Documento de demostracion. No tiene validez de pago.',
      size: 9,
      gapBefore: 36,
    });
  }

  return buildTextPdf(lines);
}
