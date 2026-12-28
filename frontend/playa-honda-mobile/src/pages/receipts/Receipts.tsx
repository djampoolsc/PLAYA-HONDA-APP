import {
  IonContent,
  IonIcon,
  IonPage,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  useIonRouter,
} from '@ionic/react';
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  chevronForwardOutline,
  receiptOutline,
  refreshOutline,
  searchOutline,
} from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';

import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/layout/PageHeader';
import { receiptsService } from '../../services/api/receipts.service';
import type { Receipt, ReceiptStatus } from '../../types/receipt';
import { formatCurrency, formatShortDate } from '../../utils/format';
import { RECEIPT_STATUS_META } from '../../utils/receipts';
import { summarizeReceipts } from '../../utils/summaries';
import './Receipts.css';

type StatusFilter = ReceiptStatus | 'todos';

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'pagado', label: 'Pagados' },
  { value: 'vencido', label: 'Vencidos' },
];

const Receipts: React.FC = () => {
  const router = useIonRouter();

  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [periodFilter, setPeriodFilter] = useState('todos');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    receiptsService
      .getReceipts()
      .then((data) => {
        if (active) {
          setReceipts(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar los recibos.');
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  };

  const summary = useMemo(() => summarizeReceipts(receipts), [receipts]);

  const periods = useMemo(() => Array.from(new Set(receipts.map((receipt) => receipt.period))), [receipts]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = { todos: receipts.length, pendiente: 0, pagado: 0, vencido: 0 };
    receipts.forEach((receipt) => {
      counts[receipt.status] += 1;
    });
    return counts;
  }, [receipts]);

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'todos' || periodFilter !== 'todos';

  const filteredReceipts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return receipts.filter((receipt) => {
      if (statusFilter !== 'todos' && receipt.status !== statusFilter) {
        return false;
      }
      if (periodFilter !== 'todos' && receipt.period !== periodFilter) {
        return false;
      }
      if (term && !`${receipt.number} ${receipt.concept} ${receipt.period}`.toLowerCase().includes(term)) {
        return false;
      }
      return true;
    });
  }, [receipts, search, statusFilter, periodFilter]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('todos');
    setPeriodFilter('todos');
  };

  const openReceipt = (receipt: Receipt) => {
    router.push(`/receipts/${receipt.id}`, 'forward', 'push');
  };

  return (
    <IonPage>
      <PageHeader title="Recibos" defaultHref="/home" />

      <IonContent>
        <div className="ph-container">
          {isLoading ? (
            <div className="ph-card ph-loading-card" role="status" aria-live="polite">
              <IonSpinner name="crescent" className="ph-loading-spinner" />
              <span>Cargando recibos…</span>
            </div>
          ) : error ? (
            <div className="ph-status-stack">
              <div className="ph-alert ph-alert--error" role="alert">
                <IonIcon icon={alertCircleOutline} aria-hidden="true" />
                <span>{error}</span>
              </div>
              <button type="button" className="ph-card ph-card--interactive ph-retry-button" onClick={retryLoad}>
                <IonIcon icon={refreshOutline} aria-hidden="true" />
                Reintentar
              </button>
            </div>
          ) : (
            <>
              {/* Resumen */}
              <section className="ph-receipt-stats" aria-label="Resumen de recibos">
                <div className="ph-card ph-stat-card">
                  <span className="ph-icon-tile ph-stat-icon ph-stat-icon--gold">
                    <IonIcon icon={receiptOutline} aria-hidden="true" />
                  </span>
                  <span className="ph-stat-label">Total pendiente</span>
                  <span className="ph-stat-value">{formatCurrency(summary.totalPending)}</span>
                  <span className="ph-stat-sub">
                    {summary.pendingCount} {summary.pendingCount === 1 ? 'recibo' : 'recibos'}
                  </span>
                </div>
                <div className="ph-card ph-stat-card">
                  <span className="ph-icon-tile ph-stat-icon ph-stat-icon--success">
                    <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
                  </span>
                  <span className="ph-stat-label">Total pagado</span>
                  <span className="ph-stat-value">{formatCurrency(summary.totalPaid)}</span>
                  <span className="ph-stat-sub">
                    {summary.paidCount} {summary.paidCount === 1 ? 'recibo' : 'recibos'}
                  </span>
                </div>
                <div className="ph-card ph-stat-card">
                  <span className="ph-icon-tile ph-stat-icon ph-stat-icon--danger">
                    <IonIcon icon={alertCircleOutline} aria-hidden="true" />
                  </span>
                  <span className="ph-stat-label">Recibos vencidos</span>
                  <span className="ph-stat-value">{formatCurrency(summary.totalOverdue)}</span>
                  <span className="ph-stat-sub">
                    {summary.overdueCount} {summary.overdueCount === 1 ? 'vencido' : 'vencidos'}
                  </span>
                </div>
              </section>

              {/* Buscador y filtros */}
              <section className="ph-section" aria-label="Buscar y filtrar recibos">
                <IonSearchbar
                  className="ph-searchbar"
                  value={search}
                  placeholder="Buscar por número o concepto"
                  debounce={150}
                  aria-label="Buscar recibos"
                  onIonInput={(event) => setSearch(String(event.detail.value ?? ''))}
                />

                <div className="ph-filter-chips" role="group" aria-label="Filtrar por estado">
                  {STATUS_FILTERS.map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      className={`ph-filter-chip${statusFilter === filter.value ? ' ph-filter-chip--active' : ''}`}
                      aria-pressed={statusFilter === filter.value}
                      onClick={() => setStatusFilter(filter.value)}
                    >
                      {filter.label}
                      <span className="ph-filter-chip-count">{statusCounts[filter.value]}</span>
                    </button>
                  ))}
                </div>

                <div className="ph-filter-select">
                  <IonSelect
                    value={periodFilter}
                    interface="popover"
                    aria-label="Filtrar por periodo"
                    onIonChange={(event) => setPeriodFilter(String(event.detail.value ?? 'todos'))}
                  >
                    <IonSelectOption value="todos">Todos los periodos</IonSelectOption>
                    {periods.map((period) => (
                      <IonSelectOption key={period} value={period}>
                        {period}
                      </IonSelectOption>
                    ))}
                  </IonSelect>
                </div>
              </section>

              {/* Listado */}
              <section className="ph-section" aria-label="Listado de recibos">
                <div className="ph-section-header">
                  <h2 className="ph-section-title">Historial</h2>
                  <span className="ph-result-count">
                    {filteredReceipts.length} {filteredReceipts.length === 1 ? 'recibo' : 'recibos'}
                  </span>
                </div>

                {filteredReceipts.length === 0 ? (
                  <EmptyState
                    icon={searchOutline}
                    title="Sin recibos"
                    message={
                      hasActiveFilters
                        ? 'No se encontraron recibos con los filtros seleccionados.'
                        : 'Todavía no tienes recibos registrados.'
                    }
                    action={
                      hasActiveFilters ? (
                        <button type="button" className="ph-filter-clear" onClick={clearFilters}>
                          Limpiar filtros
                        </button>
                      ) : undefined
                    }
                  />
                ) : (
                  <div className="ph-receipt-list">
                    {filteredReceipts.map((receipt) => {
                      const meta = RECEIPT_STATUS_META[receipt.status];
                      return (
                        <button
                          key={receipt.id}
                          type="button"
                          className="ph-card ph-card--interactive ph-receipt-card"
                          onClick={() => openReceipt(receipt)}
                        >
                          <span className="ph-icon-tile ph-receipt-icon">
                            <IonIcon icon={receiptOutline} aria-hidden="true" />
                          </span>
                          <span className="ph-receipt-main">
                            <span className="ph-receipt-top">
                              <span className="ph-receipt-number">{receipt.number}</span>
                              <span className={`ph-badge ph-badge--${meta.tone}`}>{meta.label}</span>
                            </span>
                            <span className="ph-receipt-concept">{receipt.concept}</span>
                            <span className="ph-receipt-meta">
                              {receipt.period} · Vence {formatShortDate(receipt.dueAt)}
                            </span>
                          </span>
                          <span className="ph-receipt-side">
                            <span className="ph-receipt-amount">
                              {formatCurrency(receipt.amount, undefined, receipt.currency)}
                            </span>
                            <IonIcon className="ph-receipt-chevron" icon={chevronForwardOutline} aria-hidden="true" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Receipts;
