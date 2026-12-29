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
  alertCircleOutline,
  calendarOutline,
  chatboxEllipsesOutline,
  closeOutline,
  hourglassOutline,
  peopleOutline,
  personAddOutline,
  qrCodeOutline,
  refreshOutline,
  searchOutline,
} from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Avatar from '../../components/common/Avatar';
import DemoQr from '../../components/common/DemoQr';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/layout/PageHeader';
import { visitorsService } from '../../services/api/visitors.service';
import type { Visitor, VisitorStatus } from '../../types/visitor';
import { formatLongDate, formatShortDate, formatShortDateTime, getTodayKey, parseDate } from '../../utils/format';
import { isUpcomingVisitor, VISITOR_STATUS_META } from '../../utils/visitors';
import './Visitors.css';

type VisitorsSection = 'proximas' | 'historial';
type VisitorStatusFilter = 'todos' | VisitorStatus;

const STATUS_FILTERS: { value: VisitorStatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'autorizado', label: 'Autorizados' },
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'finalizado', label: 'Finalizados' },
  { value: 'rechazado', label: 'Rechazados' },
];

function getStatusCounts(visitors: Visitor[]): Record<VisitorStatusFilter, number> {
  const counts: Record<VisitorStatusFilter, number> = {
    todos: visitors.length,
    autorizado: 0,
    pendiente: 0,
    finalizado: 0,
    rechazado: 0,
  };
  visitors.forEach((visitor) => {
    counts[visitor.status] += 1;
  });
  return counts;
}

const VisitorsContent: React.FC = () => {
  const navigate = useNavigate();
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [section, setSection] = useState<VisitorsSection>('proximas');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<VisitorStatusFilter>('todos');

  const [detailVisitor, setDetailVisitor] = useState<Visitor | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    let active = true;
    visitorsService
      .getVisitors()
      .then((data) => {
        if (active) {
          setVisitors(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar los invitados.');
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

  // Al entrar o volver a esta pantalla (por ejemplo, después de registrar un invitado), se recarga la lista.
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

  const todayKey = getTodayKey();

  // Próximas visitas: fecha de hoy o futura, con autorización vigente. Primero la más cercana.
  const upcoming = useMemo(
    () =>
      visitors
        .filter((visitor) => isUpcomingVisitor(visitor, todayKey))
        .sort((a, b) => `${a.visitDate} ${a.entryTime}`.localeCompare(`${b.visitDate} ${b.entryTime}`)),
    [visitors, todayKey],
  );

  // Historial: visitas pasadas, finalizadas o rechazadas. Primero la más reciente.
  const history = useMemo(
    () =>
      visitors
        .filter((visitor) => !isUpcomingVisitor(visitor, todayKey))
        .sort((a, b) => `${b.visitDate} ${b.entryTime}`.localeCompare(`${a.visitDate} ${a.entryTime}`)),
    [visitors, todayKey],
  );

  const pendingCount = useMemo(() => upcoming.filter((visitor) => visitor.status === 'pendiente').length, [upcoming]);

  const sectionVisitors = section === 'proximas' ? upcoming : history;
  const statusCounts = useMemo(() => getStatusCounts(sectionVisitors), [sectionVisitors]);

  const visibleStatusFilters = useMemo(
    () =>
      STATUS_FILTERS.filter(
        (filter) => filter.value === 'todos' || statusCounts[filter.value] > 0 || statusFilter === filter.value,
      ),
    [statusCounts, statusFilter],
  );

  const filteredVisitors = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sectionVisitors.filter((visitor) => {
      if (statusFilter !== 'todos' && visitor.status !== statusFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      return visitor.fullName.toLowerCase().includes(term) || visitor.document.toLowerCase().includes(term);
    });
  }, [sectionVisitors, statusFilter, search]);

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'todos';

  const changeSection = (next: VisitorsSection) => {
    setSection(next);
    setStatusFilter('todos');
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('todos');
  };

  const openDetail = (visitor: Visitor) => {
    setDetailVisitor(visitor);
    setDetailOpen(true);
  };

  const sectionTitle = section === 'proximas' ? 'Próximas visitas' : 'Historial';
  const detailMeta = detailVisitor ? VISITOR_STATUS_META[detailVisitor.status] : null;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando invitados…</span>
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
        <section className="ph-visitor-stats" aria-label="Resumen de invitados">
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--teal">
              <IonIcon icon={peopleOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">Próximas visitas</span>
            <span className="ph-stat-value">{upcoming.length}</span>
            <span className="ph-stat-sub">{upcoming.length === 1 ? 'visita vigente' : 'visitas vigentes'}</span>
          </div>
          <div className="ph-card ph-stat-card">
            <span className="ph-icon-tile ph-stat-icon ph-stat-icon--gold">
              <IonIcon icon={hourglassOutline} aria-hidden="true" />
            </span>
            <span className="ph-stat-label">Por autorizar</span>
            <span className="ph-stat-value">{pendingCount}</span>
            <span className="ph-stat-sub">en espera de respuesta</span>
          </div>
        </section>

        <IonButton type="button" expand="block" routerLink="/visitors/register" className="ph-visitors-add">
          <IonIcon slot="start" icon={personAddOutline} aria-hidden="true" />
          Registrar invitado
        </IonButton>

        {/* Próximas / Historial */}
        <div className="ph-segment" role="tablist" aria-label="Sección de invitados">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'proximas'}
            className={`ph-segment-button${section === 'proximas' ? ' ph-segment-button--active' : ''}`}
            onClick={() => changeSection('proximas')}
          >
            Próximas ({upcoming.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'historial'}
            className={`ph-segment-button${section === 'historial' ? ' ph-segment-button--active' : ''}`}
            onClick={() => changeSection('historial')}
          >
            Historial ({history.length})
          </button>
        </div>

        {/* Buscador y filtros */}
        <section className="ph-section" aria-label="Buscar y filtrar invitados">
          <IonSearchbar
            className="ph-searchbar"
            value={search}
            placeholder="Buscar por nombre o documento"
            debounce={150}
            aria-label="Buscar invitados"
            onIonInput={(event) => setSearch(String(event.detail.value ?? ''))}
          />

          <div className="ph-filter-chips" role="group" aria-label="Filtrar por estado de autorización">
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

        {/* Listado */}
        <section className="ph-section" aria-labelledby="visitors-list-title">
          <div className="ph-section-header">
            <h2 className="ph-section-title" id="visitors-list-title">
              {sectionTitle}
            </h2>
            <span className="ph-result-count">
              {filteredVisitors.length} {filteredVisitors.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {filteredVisitors.length === 0 ? (
            <EmptyState
              icon={searchOutline}
              title="Sin invitados"
              message={
                hasActiveFilters
                  ? 'No se encontraron invitados con los filtros seleccionados.'
                  : section === 'proximas'
                    ? 'No tienes visitas próximas registradas.'
                    : 'Todavía no hay visitas en el historial.'
              }
              action={
                hasActiveFilters ? (
                  <button type="button" className="ph-filter-clear" onClick={clearFilters}>
                    Limpiar filtros
                  </button>
                ) : (
                  <IonButton type="button" routerLink="/visitors/register" size="small">
                    <IonIcon slot="start" icon={personAddOutline} aria-hidden="true" />
                    Registrar invitado
                  </IonButton>
                )
              }
            />
          ) : (
            <div className="ph-card ph-visitors-card">
              {filteredVisitors.map((visitor) => {
                const statusMeta = VISITOR_STATUS_META[visitor.status];
                return (
                  <button key={visitor.id} type="button" className="ph-visitor-row" onClick={() => openDetail(visitor)}>
                    <Avatar name={visitor.fullName} size={42} />
                    <span className="ph-visitor-main">
                      <span className="ph-visitor-name">{visitor.fullName}</span>
                      <span className="ph-visitor-meta">
                        Doc. {visitor.document} · {visitor.guests} {visitor.guests === 1 ? 'invitado' : 'invitados'}
                      </span>
                      <span className="ph-visitor-date">
                        <IonIcon icon={calendarOutline} aria-hidden="true" />
                        {formatShortDate(visitor.visitDate)} · {visitor.entryTime} – {visitor.exitTime}
                      </span>
                    </span>
                    <span className="ph-visitor-side">
                      <span className={`ph-badge ph-badge--${statusMeta.tone}`}>{statusMeta.label}</span>
                      <span className="ph-visitor-qr">
                        <IonIcon icon={qrCodeOutline} aria-hidden="true" />
                        Ver QR
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Detalle del invitado con QR de demostración */}
        <IonModal isOpen={detailOpen} onDidDismiss={() => setDetailOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-visitor-modal">
            <div className="ph-visitor-modal-head">
              <h2 className="ph-modal-title">Detalle del invitado</h2>
              <button
                type="button"
                className="ph-modal-close"
                aria-label="Cerrar detalle del invitado"
                onClick={() => setDetailOpen(false)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </div>

            {detailVisitor && detailMeta && (
              <>
                <div className="ph-visitor-hero">
                  <Avatar name={detailVisitor.fullName} size={46} />
                  <div className="ph-visitor-hero-info">
                    <span className="ph-visitor-hero-name">{detailVisitor.fullName}</span>
                    <span className="ph-visitor-hero-doc">Documento {detailVisitor.document}</span>
                  </div>
                  <span className={`ph-badge ph-badge--${detailMeta.tone}`}>{detailMeta.label}</span>
                </div>

                <div className="ph-qr-panel">
                  <DemoQr value={detailVisitor.qrCode} label={detailVisitor.fullName} />
                  <p className="ph-qr-help">
                    Presenta este código en portería. Es un QR de demostración y no abre ningún acceso real.
                  </p>
                </div>

                <div className="ph-kv-list">
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Fecha de visita</span>
                    <span className="ph-kv-value">{formatLongDate(parseDate(detailVisitor.visitDate))}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Horario estimado</span>
                    <span className="ph-kv-value">
                      {detailVisitor.entryTime} – {detailVisitor.exitTime}
                    </span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Número de invitados</span>
                    <span className="ph-kv-value">{detailVisitor.guests}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Propiedad</span>
                    <span className="ph-kv-value">{detailVisitor.propertyNumber}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Estado de autorización</span>
                    <span className={`ph-badge ph-badge--${detailMeta.tone}`}>{detailMeta.label}</span>
                  </div>
                  <div className="ph-kv-row">
                    <span className="ph-kv-label">Registrado</span>
                    <span className="ph-kv-value">{formatShortDateTime(detailVisitor.createdAt)}</span>
                  </div>
                </div>

                {detailVisitor.notes && (
                  <div className="ph-alert ph-alert--info ph-visitor-note">
                    <IonIcon icon={chatboxEllipsesOutline} aria-hidden="true" />
                    <span>{detailVisitor.notes}</span>
                  </div>
                )}

                <IonButton
                  type="button"
                  expand="block"
                  fill="outline"
                  onClick={() =>
                    navigate('/visitors/register', {
                      state: { repeat: detailVisitor },
                    })
                  }
                >
                  Registrar nuevamente
                </IonButton>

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
const Visitors: React.FC = () => {
  return (
    <IonPage>
      <PageHeader title="Registro de invitados" defaultHref="/home" />
      <IonContent>
        <div className="ph-container">
          <VisitorsContent />
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Visitors;
