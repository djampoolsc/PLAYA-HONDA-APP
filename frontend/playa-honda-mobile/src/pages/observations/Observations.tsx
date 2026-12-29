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
import { observationsService } from '../../services/api/observations.service';
import type { Observation, ObservationStatus } from '../../types/observation';
import { formatLongDate, formatShortDate, parseDate } from '../../utils/format';
import { OBSERVATION_CATEGORY_META, OBSERVATION_STATUS_META, OBSERVATION_STATUS_ORDER } from '../../utils/observations';

type StatusFilter = 'todos' | ObservationStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  ...OBSERVATION_STATUS_ORDER.map((status) => ({ value: status, label: OBSERVATION_STATUS_META[status].label })),
];

function getStatusCounts(observations: Observation[]): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    todos: observations.length,
    registrada: 0,
    en_revision: 0,
    en_atencion: 0,
    atendida: 0,
  };
  observations.forEach((observation) => {
    counts[observation.status] += 1;
  });
  return counts;
}

const ObservationsContent: React.FC = () => {
  const [observations, setObservations] = useState<Observation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  const [detailObservation, setDetailObservation] = useState<Observation | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    let active = true;
    observationsService
      .getObservations()
      .then((data) => {
        if (active) {
          setObservations(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar las observaciones.');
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

  // Al entrar o volver a esta pantalla (por ejemplo, después de registrar una observación), se recarga el historial.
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
    () => [...observations].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [observations],
  );

  const statusCounts = useMemo(() => getStatusCounts(sorted), [sorted]);

  const inAttentionCount = statusCounts.registrada + statusCounts.en_revision + statusCounts.en_atencion;
  const attendedCount = statusCounts.atendida;

  const visibleStatusFilters = useMemo(
    () =>
      STATUS_FILTERS.filter(
        (filter) => filter.value === 'todos' || statusCounts[filter.value] > 0 || statusFilter === filter.value,
      ),
    [statusCounts, statusFilter],
  );

  const filteredObservations = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sorted.filter((observation) => {
      if (statusFilter !== 'todos' && observation.status !== statusFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      const categoryLabel = OBSERVATION_CATEGORY_META[observation.category].label;
      const haystack = `${observation.code} ${observation.description} ${observation.location} ${categoryLabel}`;
      return haystack.toLowerCase().includes(term);
    });
  }, [sorted, statusFilter, search]);

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'todos';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('todos');
  };

  const openDetail = (observation: Observation) => {
    setDetailObservation(observation);
    setDetailOpen(true);
  };

  const detailMeta = detailObservation ? OBSERVATION_STATUS_META[detailObservation.status] : null;
  const detailCategory = detailObservation ? OBSERVATION_CATEGORY_META[detailObservation.category] : null;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando observaciones…</span>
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
        <section className="ph-cases-stats" aria-label="Resumen de observaciones">
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--gold">
              <IonIcon icon={hourglassOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">En atención</span>
            <span className="ph-stat-value">{inAttentionCount}</span>
            <span className="ph-stat-sub">pendientes o en proceso</span>
          </div>
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">Atendidas</span>
            <span className="ph-stat-value">{attendedCount}</span>
            <span className="ph-stat-sub">con respuesta de administración</span>
          </div>
        </section>

        <IonButton type="button" expand="block" routerLink="/observations/new" className="ph-cases-add">
          <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
          Nueva observación
        </IonButton>

        {/* Buscador y filtros */}
        <section className="ph-cases-filters" aria-label="Buscar y filtrar observaciones">
          <IonSearchbar
            className="ph-searchbar"
            value={search}
            placeholder="Buscar por código, descripción o ubicación"
            debounce={150}
            aria-label="Buscar observaciones"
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
        <section className="ph-section" aria-labelledby="observations-list-title">
          <div className="ph-section-header">
            <h2 className="ph-section-title" id="observations-list-title">
              Historial de observaciones
            </h2>
            <span className="ph-result-count">
              {filteredObservations.length} {filteredObservations.length === 1 ? 'observación' : 'observaciones'}
            </span>
          </div>

          {filteredObservations.length === 0 ? (
            <EmptyState
              icon={searchOutline}
              title="Sin observaciones"
              message={
                hasActiveFilters
                  ? 'No se encontraron observaciones con los filtros seleccionados.'
                  : 'Todavía no has registrado observaciones.'
              }
              action={
                hasActiveFilters ? (
                  <button type="button" className="ph-filter-clear" onClick={clearFilters}>
                    Limpiar filtros
                  </button>
                ) : (
                  <IonButton type="button" routerLink="/observations/new" size="small">
                    <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
                    Nueva observación
                  </IonButton>
                )
              }
            />
          ) : (
            <div className="ph-card ph-case-list">
              {filteredObservations.map((observation) => {
                const category = OBSERVATION_CATEGORY_META[observation.category];
                const status = OBSERVATION_STATUS_META[observation.status];
                return (
                  <button
                    key={observation.id}
                    type="button"
                    className="ph-case-row"
                    onClick={() => openDetail(observation)}
                  >
                    <span className="ph-icon-tile ph-case-icon">
                      <IonIcon icon={category.icon} aria-hidden="true" />
                    </span>
                    <span className="ph-case-main">
                      <span className="ph-case-meta">
                        <span className="ph-badge">{category.label}</span>
                        <span className={`ph-badge ph-badge--${status.tone}`}>{status.label}</span>
                      </span>
                      <span className="ph-case-title">{observation.description}</span>
                      <span className="ph-case-info">
                        <IonIcon icon={locationOutline} aria-hidden="true" />
                        {observation.location}
                      </span>
                      <span className="ph-case-info">
                        <IonIcon icon={calendarClearOutline} aria-hidden="true" />
                        {observation.code} · {formatShortDate(observation.date)}
                      </span>
                    </span>
                    <IonIcon className="ph-case-chevron" icon={chevronForwardOutline} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Detalle de la observación */}
        <IonModal isOpen={detailOpen} onDidDismiss={() => setDetailOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-case-modal">
            <div className="ph-case-modal-head">
              <h2 className="ph-modal-title">Detalle de la observación</h2>
              <button
                type="button"
                className="ph-modal-close"
                aria-label="Cerrar detalle de la observación"
                onClick={() => setDetailOpen(false)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </div>

            {detailObservation && detailMeta && detailCategory && (
              <>
                <div className="ph-case-hero">
                  <span className="ph-icon-tile ph-case-hero-icon">
                    <IonIcon icon={detailCategory.icon} aria-hidden="true" />
                  </span>
                  <div className="ph-case-hero-main">
                    <span className="ph-case-hero-code">{detailObservation.code}</span>
                    <span className="ph-case-hero-sub">{detailCategory.label}</span>
                  </div>

                  <StatusStepper
                    steps={OBSERVATION_STATUS_ORDER}
                    labels={Object.fromEntries(
                      OBSERVATION_STATUS_ORDER.map((status) => [
                        status,
                        OBSERVATION_STATUS_META[status].label,
                      ]),
                    ) as Record<ObservationStatus, string>}
                    current={detailObservation.status}
                  />
                  <span className={`ph-badge ph-badge--${detailMeta.tone}`}>{detailMeta.label}</span>
                </div>

                <div className="ph-kv-list">
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Categoría</span>
                    <span className="ph-kv-value">{detailCategory.label}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Ubicación</span>
                    <span className="ph-kv-value">{detailObservation.location}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Fecha</span>
                    <span className="ph-kv-value">{formatLongDate(parseDate(detailObservation.date))}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Propiedad</span>
                    <span className="ph-kv-value">{detailObservation.propertyNumber}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Fotografías</span>
                    <span className="ph-kv-value">
                      {detailObservation.photos.length === 0
                        ? 'Sin fotografías'
                        : `${detailObservation.photos.length} ${
                            detailObservation.photos.length === 1 ? 'fotografía' : 'fotografías'
                          }`}
                    </span>
                  </div>
                </div>

                <div className="ph-case-section">
                  <h3 className="ph-case-section-title">Descripción</h3>
                  <p className="ph-case-description">{detailObservation.description}</p>
                </div>

                {detailObservation.photos.length > 0 && (
                  <div className="ph-case-section">
                    <h3 className="ph-case-section-title">Fotografías adjuntas</h3>
                    <div className="ph-case-photos">
                      {detailObservation.photos.map((photo, index) => (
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

                {detailObservation.response && (
                  <div className="ph-case-section">
                    <h3 className="ph-case-section-title">Respuesta de administración</h3>
                    <div className="ph-alert ph-alert--info">
                      <IonIcon icon={chatbubbleEllipsesOutline} aria-hidden="true" />
                      <span>{detailObservation.response}</span>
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
const Observations: React.FC = () => {
  return (
    <IonPage>
      <PageHeader title="Observaciones" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">
          <ObservationsContent />
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Observations;
