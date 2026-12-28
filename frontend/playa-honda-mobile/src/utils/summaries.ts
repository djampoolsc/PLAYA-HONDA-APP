import type { Incident, IncidentStatus } from '../types/incident';
import type { Receipt } from '../types/receipt';

export interface ReceiptSummary {
  totalPending: number;
  totalOverdue: number;
  totalPaid: number;
  pendingCount: number;
  overdueCount: number;
  paidCount: number;
}

/** Resume el estado de los recibos del propietario. */
export function summarizeReceipts(receipts: Receipt[]): ReceiptSummary {
  return receipts.reduce<ReceiptSummary>(
    (summary, receipt) => {
      // Los importes se totalizan solo en soles; en dólares solo se cuentan los recibos.
      const amountInSoles = receipt.currency === 'USD' ? 0 : receipt.amount;
      if (receipt.status === 'pendiente') {
        summary.totalPending += amountInSoles;
        summary.pendingCount += 1;
      } else if (receipt.status === 'vencido') {
        summary.totalOverdue += amountInSoles;
        summary.overdueCount += 1;
      } else {
        summary.totalPaid += amountInSoles;
        summary.paidCount += 1;
      }
      return summary;
    },
    {
      totalPending: 0,
      totalOverdue: 0,
      totalPaid: 0,
      pendingCount: 0,
      overdueCount: 0,
      paidCount: 0,
    },
  );
}

export interface IncidentSummary {
  total: number;
  open: number;
  registered: number;
  pending: number;
  inProgress: number;
  resolved: number;
}

function countByStatus(incidents: Incident[], status: IncidentStatus): number {
  return incidents.filter((incident) => incident.status === status).length;
}

/** Resume el estado de las incidencias registradas. */
export function summarizeIncidents(incidents: Incident[]): IncidentSummary {
  const registered = countByStatus(incidents, 'registrada');
  const pending = countByStatus(incidents, 'pendiente');
  const inProgress = countByStatus(incidents, 'en_atencion');
  const resolved = countByStatus(incidents, 'resuelta');

  return {
    total: incidents.length,
    open: registered + pending + inProgress,
    registered,
    pending,
    inProgress,
    resolved,
  };
}
