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
  refreshOutline,
  searchOutline,
} from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';

import EmptyState from '../../components/common/EmptyState';
import StatusStepper from '../../components/common/StatusStepper';
import PageHeader from '../../components/layout/PageHeader';
import { suggestionsService } from '../../services/api/suggestions.service';
import type { Suggestion, SuggestionStatus } from '../../types/suggestion';
import { formatLongDate, formatShortDate, parseDate } from '../../utils/format';
import { SUGGESTION_CATEGORY_META, SUGGESTION_STATUS_META, SUGGESTION_STATUS_ORDER } from '../../utils/suggestions';

type StatusFilter = 'todos' | SuggestionStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  ...SUGGESTION_STATUS_ORDER.map((status) => ({ value: status, label: SUGGESTION_STATUS_META[status].label })),
];

function getStatusCounts(suggestions: Suggestion[]): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    todos: suggestions.length,
    enviada: 0,
    en_evaluacion: 0,
    aprobada: 0,
    implementada: 0,
  };
  suggestions.forEach((suggestion) => {
    counts[suggestion.status] += 1;
  });
  return counts;
}

const SuggestionsContent: React.FC = () => {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  const [detailSuggestion, setDetailSuggestion] = useState<Suggestion | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    let active = true;
    suggestionsService
      .getSuggestions()
      .then((data) => {
        if (active) {
          setSuggestions(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar las recomendaciones.');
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

  // Al entrar o volver a esta pantalla (por ejemplo, después de enviar una recomendación), se recarga el historial.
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
    () => [...suggestions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [suggestions],
  );

  const statusCounts = useMemo(() => getStatusCounts(sorted), [sorted]);

  const inEvaluationCount = statusCounts.enviada + statusCounts.en_evaluacion;
  const approvedCount = statusCounts.aprobada + statusCounts.implementada;

  const visibleStatusFilters = useMemo(
    () =>
      STATUS_FILTERS.filter(
        (filter) => filter.value === 'todos' || statusCounts[filter.value] > 0 || statusFilter === filter.value,
      ),
    [statusCounts, statusFilter],
  );

  const filteredSuggestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sorted.filter((suggestion) => {
      if (statusFilter !== 'todos' && suggestion.status !== statusFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      const categoryLabel = SUGGESTION_CATEGORY_META[suggestion.category].label;
      const haystack = `${suggestion.code} ${suggestion.subject} ${suggestion.description} ${categoryLabel}`;
      return haystack.toLowerCase().includes(term);
    });
  }, [sorted, statusFilter, search]);

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'todos';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('todos');
  };

  const openDetail = (suggestion: Suggestion) => {
    setDetailSuggestion(suggestion);
    setDetailOpen(true);
  };

  const detailMeta = detailSuggestion ? SUGGESTION_STATUS_META[detailSuggestion.status] : null;
  const detailCategory = detailSuggestion ? SUGGESTION_CATEGORY_META[detailSuggestion.category] : null;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando recomendaciones…</span>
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
        <section className="ph-cases-stats" aria-label="Resumen de recomendaciones">
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--gold">
              <IonIcon icon={hourglassOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">En evaluación</span>
            <span className="ph-stat-value">{inEvaluationCount}</span>
            <span className="ph-stat-sub">enviadas o en revisión</span>
          </div>
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">Aprobadas</span>
            <span className="ph-stat-value">{approvedCount}</span>
            <span className="ph-stat-sub">aprobadas o implementadas</span>
          </div>
        </section>

        <IonButton type="button" expand="block" routerLink="/suggestions/new" className="ph-cases-add">
          <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
          Nueva recomendación
        </IonButton>

        {/* Buscador y filtros */}
        <section className="ph-cases-filters" aria-label="Buscar y filtrar recomendaciones">
          <IonSearchbar
            className="ph-searchbar"
            value={search}
            placeholder="Buscar por código, asunto o tema"
            debounce={150}
            aria-label="Buscar recomendaciones"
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
        <section className="ph-section" aria-labelledby="suggestions-list-title">
          <div className="ph-section-header">
            <h2 className="ph-section-title" id="suggestions-list-title">
              Historial de recomendaciones
            </h2>
            <span className="ph-result-count">
              {filteredSuggestions.length} {filteredSuggestions.length === 1 ? 'recomendación' : 'recomendaciones'}
            </span>
          </div>

          {filteredSuggestions.length === 0 ? (
            <EmptyState
              icon={searchOutline}
              title="Sin recomendaciones"
              message={
                hasActiveFilters
                  ? 'No se encontraron recomendaciones con los filtros seleccionados.'
                  : 'Todavía no has enviado recomendaciones.'
              }
              action={
                hasActiveFilters ? (
                  <button type="button" className="ph-filter-clear" onClick={clearFilters}>
                    Limpiar filtros
                  </button>
                ) : (
                  <IonButton type="button" routerLink="/suggestions/new" size="small">
                    <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
                    Nueva recomendación
                  </IonButton>
                )
              }
            />
          ) : (
            <div className="ph-card ph-case-list">
              {filteredSuggestions.map((suggestion) => {
                const category = SUGGESTION_CATEGORY_META[suggestion.category];
                const status = SUGGESTION_STATUS_META[suggestion.status];
                return (
                  <button
                    key={suggestion.id}
                    type="button"
                    className="ph-case-row"
                    onClick={() => openDetail(suggestion)}
                  >
                    <span className="ph-icon-tile ph-case-icon">
                      <IonIcon icon={category.icon} aria-hidden="true" />
                    </span>
                    <span className="ph-case-main">
                      <span className="ph-case-meta">
                        <span className="ph-badge">{category.label}</span>
                        <span className={`ph-badge ph-badge--${status.tone}`}>{status.label}</span>
                      </span>
                      <span className="ph-case-title">{suggestion.subject}</span>
                      <span className="ph-case-text">{suggestion.description}</span>
                      <span className="ph-case-info">
                        <IonIcon icon={calendarClearOutline} aria-hidden="true" />
                        {suggestion.code} · {formatShortDate(suggestion.date)}
                      </span>
                    </span>
                    <IonIcon className="ph-case-chevron" icon={chevronForwardOutline} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Detalle de la recomendación */}
        <IonModal isOpen={detailOpen} onDidDismiss={() => setDetailOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-case-modal">
            <div className="ph-case-modal-head">
              <h2 className="ph-modal-title">Detalle de la recomendación</h2>
              <button
                type="button"
                className="ph-modal-close"
                aria-label="Cerrar detalle de la recomendación"
                onClick={() => setDetailOpen(false)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </div>

            {detailSuggestion && detailMeta && detailCategory && (
              <>
                <div className="ph-case-hero">
                  <span className="ph-icon-tile ph-case-hero-icon">
                    <IonIcon icon={detailCategory.icon} aria-hidden="true" />
                  </span>
                  <div className="ph-case-hero-main">
                    <span className="ph-case-hero-code">{detailSuggestion.code}</span>
                    <span className="ph-case-hero-sub">{detailCategory.label}</span>
                  </div>

                  <StatusStepper
                    steps={SUGGESTION_STATUS_ORDER}
                    labels={Object.fromEntries(
                      SUGGESTION_STATUS_ORDER.map((status) => [
                        status,
                        SUGGESTION_STATUS_META[status].label,
                      ]),
                    ) as Record<SuggestionStatus, string>}
                    current={detailSuggestion.status}
                  />
                  <span className={`ph-badge ph-badge--${detailMeta.tone}`}>{detailMeta.label}</span>
                </div>

                <h3 className="ph-case-subject">{detailSuggestion.subject}</h3>

                <div className="ph-kv-list">
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Categoría</span>
                    <span className="ph-kv-value">{detailCategory.label}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Fecha de envío</span>
                    <span className="ph-kv-value">{formatLongDate(parseDate(detailSuggestion.date))}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Propiedad</span>
                    <span className="ph-kv-value">{detailSuggestion.propertyNumber}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Imagen adjunta</span>
                    <span className="ph-kv-value">{detailSuggestion.image ? '1 imagen' : 'Sin imagen'}</span>
                  </div>
                </div>

                <div className="ph-case-section">
                  <h3 className="ph-case-section-title">Descripción</h3>
                  <p className="ph-case-description">{detailSuggestion.description}</p>
                </div>

                {detailSuggestion.image && (
                  <div className="ph-case-section">
                    <h3 className="ph-case-section-title">Imagen adjunta</h3>
                    <div className="ph-case-photos ph-case-photos--single">
                      <img
                        className="ph-case-photo"
                        src={detailSuggestion.image}
                        alt="Imagen adjunta a la recomendación"
                      />
                    </div>
                  </div>
                )}

                {detailSuggestion.response && (
                  <div className="ph-case-section">
                    <h3 className="ph-case-section-title">Respuesta de administración</h3>
                    <div className="ph-alert ph-alert--info">
                      <IonIcon icon={chatbubbleEllipsesOutline} aria-hidden="true" />
                      <span>{detailSuggestion.response}</span>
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
const Suggestions: React.FC = () => {
  return (
    <IonPage>
      <PageHeader title="Recomendaciones" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">
          <SuggestionsContent />
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Suggestions;
