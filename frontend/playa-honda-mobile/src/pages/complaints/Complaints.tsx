import {
  IonButton,
  IonContent,
  IonIcon,
  IonModal,
  IonPage,
  IonSearchbar,
  IonSpinner,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  addOutline,
  alertCircleOutline,
  calendarClearOutline,
  chatbubbleEllipsesOutline,
  checkmarkCircleOutline,
  chevronForwardOutline,
  closeOutline,
  hourglassOutline,
  locationOutline,
  refreshOutline,
  searchOutline,
} from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';

import EmptyState from '../../components/common/EmptyState';
import StatusStepper from '../../components/common/StatusStepper';
import PageHeader from '../../components/layout/PageHeader';
import { complaintsService } from '../../services/api/complaints.service';
import type { Complaint, ComplaintStatus } from '../../types/complaint';
import { COMPLAINT_CATEGORY_META, COMPLAINT_STATUS_META, COMPLAINT_STATUS_ORDER } from '../../utils/complaints';
import { formatLongDate, formatShortDate, parseDate } from '../../utils/format';

type StatusFilter = 'todos' | ComplaintStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  ...COMPLAINT_STATUS_ORDER.map((status) => ({ value: status, label: COMPLAINT_STATUS_META[status].label })),
];

function getStatusCounts(complaints: Complaint[]): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    todos: complaints.length,
    registrado: 0,
    en_revision: 0,
    en_proceso: 0,
    atendido: 0,
    cerrado: 0,
  };
  complaints.forEach((complaint) => {
    counts[complaint.status] += 1;
  });
  return counts;
}

const ComplaintsContent: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  const [detailComplaint, setDetailComplaint] = useState<Complaint | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    let active = true;
    complaintsService
      .getComplaints()
      .then((data) => {
        if (active) {
          setComplaints(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar los reclamos.');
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

  // Al entrar o volver a esta pantalla (por ejemplo, después de registrar un reclamo), se recarga el historial.
  useIonViewWillEnter(() => {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  });

  const retryLoad = () => {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  };

  // Más recientes primero.
  const sorted = useMemo(
    () => [...complaints].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [complaints],
  );

  const statusCounts = useMemo(() => getStatusCounts(sorted), [sorted]);

  const activeCount = statusCounts.registrado + statusCounts.en_revision + statusCounts.en_proceso;
  const resolvedCount = statusCounts.atendido + statusCounts.cerrado;

  const visibleStatusFilters = useMemo(
    () =>
      STATUS_FILTERS.filter(
        (filter) => filter.value === 'todos' || statusCounts[filter.value] > 0 || statusFilter === filter.value,
      ),
    [statusCounts, statusFilter],
  );

  const filteredComplaints = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sorted.filter((complaint) => {
      if (statusFilter !== 'todos' && complaint.status !== statusFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      const categoryLabel = COMPLAINT_CATEGORY_META[complaint.category].label;
      const haystack = `${complaint.code} ${complaint.subject} ${complaint.description} ${complaint.location} ${categoryLabel}`;
      return haystack.toLowerCase().includes(term);
    });
  }, [sorted, statusFilter, search]);

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'todos';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('todos');
  };

  const openDetail = (complaint: Complaint) => {
    setDetailComplaint(complaint);
    setDetailOpen(true);
  };

  const detailMeta = detailComplaint ? COMPLAINT_STATUS_META[detailComplaint.status] : null;
  const detailCategory = detailComplaint ? COMPLAINT_CATEGORY_META[detailComplaint.category] : null;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando reclamos…</span>
        </div>
      );
    }

    if (error) {
      return (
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
      );
    }

    return (
      <>
        {/* Resumen */}
        <section className="ph-cases-stats" aria-label="Resumen de reclamos">
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--gold">
              <IonIcon icon={hourglassOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">Casos activos</span>
            <span className="ph-stat-value">{activeCount}</span>
            <span className="ph-stat-sub">en seguimiento</span>
          </div>
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">Atendidos</span>
            <span className="ph-stat-value">{resolvedCount}</span>
            <span className="ph-stat-sub">atendidos o cerrados</span>
          </div>
        </section>

        <IonButton type="button" expand="block" routerLink="/complaints/new" className="ph-cases-add">
          <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
          Nuevo reclamo
        </IonButton>

        {/* Buscador y filtros */}
        <section className="ph-cases-filters" aria-label="Buscar y filtrar reclamos">
          <IonSearchbar
            className="ph-searchbar"
            value={search}
            placeholder="Buscar por código, asunto o ubicación"
            debounce={150}
            aria-label="Buscar reclamos"
            onIonInput={(event) => setSearch(String(event.detail.value ?? ''))}
          />

          <div className="ph-filter-chips ph-filter-chips--scroll" role="group" aria-label="Filtrar por estado">
            {visibleStatusFilters.map((filter) => (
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
        </section>

        {/* Historial */}
        <section className="ph-section" aria-labelledby="complaints-list-title">
          <div className="ph-section-header">
            <h2 className="ph-section-title" id="complaints-list-title">
              Historial de reclamos
            </h2>
            <span className="ph-result-count">
              {filteredComplaints.length} {filteredComplaints.length === 1 ? 'reclamo' : 'reclamos'}
            </span>
          </div>

          {filteredComplaints.length === 0 ? (
            <EmptyState
              icon={searchOutline}
              title="Sin reclamos"
              message={
                hasActiveFilters
                  ? 'No se encontraron reclamos con los filtros seleccionados.'
                  : 'Todavía no has registrado reclamos.'
              }
              action={
                hasActiveFilters ? (
                  <button type="button" className="ph-filter-clear" onClick={clearFilters}>
                    Limpiar filtros
                  </button>
                ) : (
                  <IonButton type="button" routerLink="/complaints/new" size="small">
                    <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
                    Nuevo reclamo
                  </IonButton>
                )
              }
            />
          ) : (
            <div className="ph-card ph-case-list">
              {filteredComplaints.map((complaint) => {
                const category = COMPLAINT_CATEGORY_META[complaint.category];
                const status = COMPLAINT_STATUS_META[complaint.status];
                return (
                  <button
                    key={complaint.id}
                    type="button"
                    className="ph-case-row"
                    onClick={() => openDetail(complaint)}
                  >
                    <span className="ph-icon-tile ph-case-icon">
                      <IonIcon icon={category.icon} aria-hidden="true" />
                    </span>
                    <span className="ph-case-main">
                      <span className="ph-case-meta">
                        <span className="ph-badge">{category.label}</span>
                        <span className={`ph-badge ph-badge--${status.tone}`}>{status.label}</span>
                      </span>
                      <span className="ph-case-title">{complaint.subject}</span>
                      <span className="ph-case-info">
                        <IonIcon icon={locationOutline} aria-hidden="true" />
                        {complaint.location}
                      </span>
                      <span className="ph-case-info">
                        <IonIcon icon={calendarClearOutline} aria-hidden="true" />
                        {complaint.code} · {formatShortDate(complaint.date)}
                      </span>
                    </span>
                    <IonIcon className="ph-case-chevron" icon={chevronForwardOutline} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Detalle del reclamo */}
        <IonModal isOpen={detailOpen} onDidDismiss={() => setDetailOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-case-modal">
            <div className="ph-case-modal-head">
              <h2 className="ph-modal-title">Detalle del reclamo</h2>
              <button
                type="button"
                className="ph-modal-close"
                aria-label="Cerrar detalle del reclamo"
                onClick={() => setDetailOpen(false)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </div>

            {detailComplaint && detailMeta && detailCategory && (
              <>
                <div className="ph-case-hero">
                  <span className="ph-icon-tile ph-case-hero-icon">
                    <IonIcon icon={detailCategory.icon} aria-hidden="true" />
                  </span>
                  <div className="ph-case-hero-main">
                    <span className="ph-case-hero-code">{detailComplaint.code}</span>
                    <span className="ph-case-hero-sub">{detailCategory.label}</span>
                  </div>

                  <StatusStepper
                    steps={COMPLAINT_STATUS_ORDER}
                    labels={Object.fromEntries(
                      COMPLAINT_STATUS_ORDER.map((status) => [
                        status,
                        COMPLAINT_STATUS_META[status].label,
                      ]),
                    ) as Record<ComplaintStatus, string>}
                    current={detailComplaint.status}
                  />
                  <span className={`ph-badge ph-badge--${detailMeta.tone}`}>{detailMeta.label}</span>
                </div>

                <h3 className="ph-case-subject">{detailComplaint.subject}</h3>

                <div className="ph-kv-list">
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Categoría</span>
                    <span className="ph-kv-value">{detailCategory.label}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Ubicación o propiedad</span>
                    <span className="ph-kv-value">{detailComplaint.location}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Fecha de registro</span>
                    <span className="ph-kv-value">{formatLongDate(parseDate(detailComplaint.date))}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Propiedad</span>
                    <span className="ph-kv-value">{detailComplaint.propertyNumber}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Fotografías</span>
                    <span className="ph-kv-value">
                      {detailComplaint.photos.length === 0
                        ? 'Sin fotografías'
                        : `${detailComplaint.photos.length} ${
                            detailComplaint.photos.length === 1 ? 'fotografía' : 'fotografías'
                          }`}
                    </span>
                  </div>
                </div>

                <div className="ph-case-section">
                  <h3 className="ph-case-section-title">Descripción</h3>
                  <p className="ph-case-description">{detailComplaint.description}</p>
                </div>

                {detailComplaint.photos.length > 0 && (
                  <div className="ph-case-section">
                    <h3 className="ph-case-section-title">Fotografías adjuntas</h3>
                    <div className="ph-case-photos">
                      {detailComplaint.photos.map((photo, index) => (
                        <img
                          key={index}
                          className="ph-case-photo"
                          src={photo}
                          alt={`Fotografía adjunta ${index + 1}`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {detailComplaint.response && (
                  <div className="ph-case-section">
                    <h3 className="ph-case-section-title">Respuesta de administración</h3>
                    <div className="ph-alert ph-alert--info">
                      <IonIcon icon={chatbubbleEllipsesOutline} aria-hidden="true" />
                      <span>{detailComplaint.response}</span>
                    </div>
                  </div>
                )}

                <div className="ph-modal-actions">
                  <IonButton type="button" expand="block" fill="outline" onClick={() => setDetailOpen(false)}>
                    Cerrar
                  </IonButton>
                </div>
              </>
            )}
          </div>
        </IonModal>
      </>
    );
  };

  return <>{renderContent()}</>;
};

/** Contenido dentro de IonPage para que useIonViewWillEnter reciba los eventos de la página. */
const Complaints: React.FC = () => {
  return (
    <IonPage>
      <PageHeader title="Reclamos" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">
          <ComplaintsContent />
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Complaints;
