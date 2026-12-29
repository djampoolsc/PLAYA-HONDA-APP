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
  cameraOutline,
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
import { incidentsService } from '../../services/api/incidents.service';
import type { Incident, IncidentPriority, IncidentStatus } from '../../types/incident';
import { formatLongDate, formatShortDate, parseDate } from '../../utils/format';
import {
  INCIDENT_PRIORITY_META,
  INCIDENT_PRIORITY_ORDER,
  INCIDENT_STATUS_META,
  INCIDENT_STATUS_ORDER,
  INCIDENT_TYPE_META,
} from '../../utils/incidents';

type StatusFilter = 'todos' | IncidentStatus;
type PriorityFilter = 'todas' | IncidentPriority;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  ...INCIDENT_STATUS_ORDER.map((status) => ({ value: status, label: INCIDENT_STATUS_META[status].label })),
];

const PRIORITY_FILTERS: { value: PriorityFilter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  ...INCIDENT_PRIORITY_ORDER.map((priority) => ({ value: priority, label: INCIDENT_PRIORITY_META[priority].label })),
];

function getStatusCounts(incidents: Incident[]): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    todos: incidents.length,
    registrada: 0,
    pendiente: 0,
    en_atencion: 0,
    resuelta: 0,
  };
  incidents.forEach((incident) => {
    counts[incident.status] += 1;
  });
  return counts;
}

function getPriorityCounts(incidents: Incident[]): Record<PriorityFilter, number> {
  const counts: Record<PriorityFilter, number> = {
    todas: incidents.length,
    urgente: 0,
    alta: 0,
    media: 0,
    baja: 0,
  };
  incidents.forEach((incident) => {
    counts[incident.priority] += 1;
  });
  return counts;
}

const IncidentsContent: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('todas');

  const [detailIncident, setDetailIncident] = useState<Incident | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    let active = true;
    incidentsService
      .getIncidents()
      .then((data) => {
        if (active) {
          setIncidents(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar las incidencias.');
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

  // Al entrar o volver a esta pantalla (por ejemplo, después de reportar una incidencia), se recarga el historial.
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
    () =>
      [...incidents].sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt) || b.code.localeCompare(a.code),
      ),
    [incidents],
  );

  const statusCounts = useMemo(() => getStatusCounts(sorted), [sorted]);
  const priorityCounts = useMemo(() => getPriorityCounts(sorted), [sorted]);

  const activeCount = statusCounts.registrada + statusCounts.pendiente + statusCounts.en_atencion;
  const resolvedCount = statusCounts.resuelta;

  const visibleStatusFilters = useMemo(
    () =>
      STATUS_FILTERS.filter(
        (filter) => filter.value === 'todos' || statusCounts[filter.value] > 0 || statusFilter === filter.value,
      ),
    [statusCounts, statusFilter],
  );

  const visiblePriorityFilters = useMemo(
    () =>
      PRIORITY_FILTERS.filter(
        (filter) => filter.value === 'todas' || priorityCounts[filter.value] > 0 || priorityFilter === filter.value,
      ),
    [priorityCounts, priorityFilter],
  );

  const filteredIncidents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sorted.filter((incident) => {
      if (statusFilter !== 'todos' && incident.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== 'todas' && incident.priority !== priorityFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      const typeLabel = INCIDENT_TYPE_META[incident.type].label;
      const priorityLabel = INCIDENT_PRIORITY_META[incident.priority].label;
      const haystack = `${incident.code} ${incident.title} ${incident.description} ${incident.location} ${typeLabel} ${priorityLabel}`;
      return haystack.toLowerCase().includes(term);
    });
  }, [sorted, statusFilter, priorityFilter, search]);

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'todos' || priorityFilter !== 'todas';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('todos');
    setPriorityFilter('todas');
  };

  const openDetail = (incident: Incident) => {
    setDetailIncident(incident);
    setDetailOpen(true);
  };

  const detailStatus = detailIncident ? INCIDENT_STATUS_META[detailIncident.status] : null;
  const detailType = detailIncident ? INCIDENT_TYPE_META[detailIncident.type] : null;
  const detailPriority = detailIncident ? INCIDENT_PRIORITY_META[detailIncident.priority] : null;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando incidencias…</span>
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
        <section className="ph-cases-stats" aria-label="Resumen de incidencias">
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--gold">
              <IonIcon icon={hourglassOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">Activas</span>
            <span className="ph-stat-value">{activeCount}</span>
            <span className="ph-stat-sub">pendientes o en atención</span>
          </div>
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">Resueltas</span>
            <span className="ph-stat-value">{resolvedCount}</span>
            <span className="ph-stat-sub">solucionadas por administración</span>
          </div>
        </section>

        <IonButton type="button" expand="block" routerLink="/incidents/new" className="ph-cases-add">
          <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
          Nueva incidencia
        </IonButton>

        {/* Buscador y filtros */}
        <section className="ph-cases-filters" aria-label="Buscar y filtrar incidencias">
          <IonSearchbar
            className="ph-searchbar"
            value={search}
            placeholder="Buscar por código, título o ubicación"
            debounce={150}
            aria-label="Buscar incidencias"
            onIonInput={(event) => setSearch(String(event.detail.value ?? ''))}
          />

          <span className="ph-filter-caption">Estado</span>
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

          <span className="ph-filter-caption">Prioridad</span>
          <div className="ph-filter-chips ph-filter-chips--scroll" role="group" aria-label="Filtrar por prioridad">
            {visiblePriorityFilters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={`ph-filter-chip${priorityFilter === filter.value ? ' ph-filter-chip--active' : ''}`}
                aria-pressed={priorityFilter === filter.value}
                onClick={() => setPriorityFilter(filter.value)}
              >
                {filter.value === 'todas' ? 'Todas las prioridades' : filter.label}
                <span className="ph-filter-chip-count">{priorityCounts[filter.value]}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Historial */}
        <section className="ph-section" aria-labelledby="incidents-list-title">
          <div className="ph-section-header">
            <h2 className="ph-section-title" id="incidents-list-title">
              Historial de incidencias
            </h2>
            <span className="ph-result-count">
              {filteredIncidents.length} {filteredIncidents.length === 1 ? 'incidencia' : 'incidencias'}
            </span>
          </div>

          {filteredIncidents.length === 0 ? (
            <EmptyState
              icon={searchOutline}
              title="Sin incidencias"
              message={
                hasActiveFilters
                  ? 'No se encontraron incidencias con los filtros seleccionados.'
                  : 'Todavía no has reportado incidencias.'
              }
              action={
                hasActiveFilters ? (
                  <button type="button" className="ph-filter-clear" onClick={clearFilters}>
                    Limpiar filtros
                  </button>
                ) : (
                  <IonButton type="button" routerLink="/incidents/new" size="small">
                    <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
                    Nueva incidencia
                  </IonButton>
                )
              }
            />
          ) : (
            <div className="ph-card ph-case-list">
              {filteredIncidents.map((incident) => {
                const typeMeta = INCIDENT_TYPE_META[incident.type];
                const statusMeta = INCIDENT_STATUS_META[incident.status];
                const priorityMeta = INCIDENT_PRIORITY_META[incident.priority];
                return (
                  <button key={incident.id} type="button" className="ph-case-row" onClick={() => openDetail(incident)}>
                    <span className="ph-icon-tile ph-case-icon">
                      <IonIcon icon={typeMeta.icon} aria-hidden="true" />
                    </span>
                    <span className="ph-case-main">
                      <span className="ph-case-meta">
                        <span className={`ph-badge ph-badge--${priorityMeta.tone} ph-badge--icon`}>
                          <IonIcon icon={priorityMeta.icon} aria-hidden="true" />
                          {priorityMeta.label}
                        </span>
                        <span className={`ph-badge ph-badge--${statusMeta.tone}`}>{statusMeta.label}</span>
                        <span className="ph-badge">{typeMeta.label}</span>
                      </span>
                      <span className="ph-case-title">{incident.title}</span>
                      <span className="ph-case-text">{incident.description}</span>
                      <span className="ph-case-info">
                        <IonIcon icon={locationOutline} aria-hidden="true" />
                        {incident.location}
                      </span>
                      <span className="ph-case-info">
                        <IonIcon icon={calendarClearOutline} aria-hidden="true" />
                        {incident.code} · {formatShortDate(incident.date)}
                        {incident.photos.length > 0 && (
                          <span className="ph-case-info-extra">
                            <IonIcon icon={cameraOutline} aria-hidden="true" />
                            {incident.photos.length} {incident.photos.length === 1 ? 'evidencia' : 'evidencias'}
                          </span>
                        )}
                      </span>
                    </span>
                    <IonIcon className="ph-case-chevron" icon={chevronForwardOutline} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Detalle de la incidencia */}
        <IonModal isOpen={detailOpen} onDidDismiss={() => setDetailOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-case-modal">
            <div className="ph-case-modal-head">
              <h2 className="ph-modal-title">Detalle de la incidencia</h2>
              <button
                type="button"
                className="ph-modal-close"
                aria-label="Cerrar detalle de la incidencia"
                onClick={() => setDetailOpen(false)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </div>

            {detailIncident && detailStatus && detailType && detailPriority && (
              <>
                <div className="ph-case-hero">
                  <span className="ph-icon-tile ph-case-hero-icon">
                    <IonIcon icon={detailType.icon} aria-hidden="true" />
                  </span>
                  <div className="ph-case-hero-main">
                    <span className="ph-case-hero-code">{detailIncident.code}</span>
                    <span className="ph-case-hero-sub">{detailType.label}</span>
                  </div>

                  <StatusStepper
                    steps={INCIDENT_STATUS_ORDER}
                    labels={Object.fromEntries(
                      INCIDENT_STATUS_ORDER.map((status) => [
                        status,
                        INCIDENT_STATUS_META[status].label,
                      ]),
                    ) as Record<IncidentStatus, string>}
                    current={detailIncident.status}
                  />
                  <span className={`ph-badge ph-badge--${detailStatus.tone}`}>{detailStatus.label}</span>
                </div>

                <h3 className="ph-case-subject">{detailIncident.title}</h3>

                <div className="ph-kv-list">
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Tipo</span>
                    <span className="ph-kv-value">{detailType.label}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Prioridad</span>
                    <span className={`ph-badge ph-badge--${detailPriority.tone} ph-badge--icon`}>
                      <IonIcon icon={detailPriority.icon} aria-hidden="true" />
                      {detailPriority.label}
                    </span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Ubicación</span>
                    <span className="ph-kv-value">{detailIncident.location}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Fecha de registro</span>
                    <span className="ph-kv-value">{formatLongDate(parseDate(detailIncident.date))}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Propiedad</span>
                    <span className="ph-kv-value">{detailIncident.propertyNumber}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Evidencias</span>
                    <span className="ph-kv-value">
                      {detailIncident.photos.length === 0
                        ? 'Sin evidencias'
                        : `${detailIncident.photos.length} ${
                            detailIncident.photos.length === 1 ? 'evidencia' : 'evidencias'
                          }`}
                    </span>
                  </div>
                </div>

                <div className="ph-case-section">
                  <h3 className="ph-case-section-title">Descripción</h3>
                  <p className="ph-case-description">{detailIncident.description}</p>
                </div>

                {detailIncident.photos.length > 0 && (
                  <div className="ph-case-section">
                    <h3 className="ph-case-section-title">Evidencias fotográficas</h3>
                    <div className="ph-case-photos">
                      {detailIncident.photos.map((photo, index) => (
                        <img key={index} className="ph-case-photo" src={photo} alt={`Evidencia ${index + 1}`} />
                      ))}
                    </div>
                  </div>
                )}

                {detailIncident.response && (
                  <div className="ph-case-section">
                    <h3 className="ph-case-section-title">Respuesta de administración</h3>
                    <div className="ph-alert ph-alert--info">
                      <IonIcon icon={chatbubbleEllipsesOutline} aria-hidden="true" />
                      <span>{detailIncident.response}</span>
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
const Incidents: React.FC = () => {
  return (
    <IonPage>
      <PageHeader title="Incidencias" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">
          <IncidentsContent />
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Incidents;
