import {
  IonButton,
  IonContent,
  IonIcon,
  IonModal,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/react';
import {
  alertCircleOutline,
  analyticsOutline,
  arrowDownOutline,
  arrowUpOutline,
  closeOutline,
  informationCircleOutline,
  qrCodeOutline,
  timeOutline,
} from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';

import ConsumptionChart from '../../components/charts/ConsumptionChart';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { API_CONFIG } from '../../services/api/client';
import { servicesService } from '../../services/api/services.service';
import type { UtilityReading, UtilityType } from '../../types/utility';
import { canRecordReadings } from '../../utils/access';
import { formatNumber, formatShortDate } from '../../utils/format';
import { computeIndicators, getConsumption, READING_STATUS_META, UTILITY_META } from '../../utils/utilities';
import './Services.css';

const UTILITIES: UtilityType[] = ['water', 'electricity'];

const Services: React.FC = () => {
  const { user } = useAuth();
  const canRecord = canRecordReadings(user);
  const [readings, setReadings] = useState<UtilityReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [activeUtility, setActiveUtility] = useState<UtilityType>('water');
  const [monthFilter, setMonthFilter] = useState('todos');

  const [detailReading, setDetailReading] = useState<UtilityReading | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    let active = true;
    servicesService
      .getReadings()
      .then((data) => {
        if (active) {
          setReadings(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar las lecturas.');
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

  const activeMeta = UTILITY_META[activeUtility];

  // Lecturas del servicio activo, ordenadas cronológicamente (más antigua primero).
  const chronological = useMemo(
    () =>
      readings
        .filter((reading) => reading.utility === activeUtility)
        .sort((a, b) => a.monthKey.localeCompare(b.monthKey)),
    [readings, activeUtility],
  );

  // Más recientes primero, para indicadores e historial.
  const descending = useMemo(() => [...chronological].reverse(), [chronological]);

  const indicators = useMemo(() => computeIndicators(descending), [descending]);

  const filteredReadings = useMemo(
    () => (monthFilter === 'todos' ? descending : descending.filter((reading) => reading.monthKey === monthFilter)),
    [descending, monthFilter],
  );

  const chartData = useMemo(
    () =>
      chronological.map((reading) => ({
        monthKey: reading.monthKey,
        period: reading.period,
        consumption: getConsumption(reading),
        unit: activeMeta.unit,
      })),
    [chronological, activeMeta.unit],
  );

  const changeUtility = (utility: UtilityType) => {
    setActiveUtility(utility);
    setMonthFilter('todos');
  };

  const openDetail = (reading: UtilityReading) => {
    setDetailReading(reading);
    setDetailOpen(true);
  };

  const variationTone = indicators?.variation !== null && (indicators?.variation ?? 0) > 0 ? 'gold' : 'success';
  const variationLabel =
    indicators && indicators.variation !== null
      ? `${indicators.variation > 0 ? '+' : ''}${indicators.variation.toFixed(0)}%`
      : '—';

  const detailMeta = detailReading ? READING_STATUS_META[detailReading.status] : null;
  const detailUtilityMeta = detailReading ? UTILITY_META[detailReading.utility] : null;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando lecturas…</span>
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
            Reintentar
          </button>
        </div>
      );
    }

    return (
      <>
        {API_CONFIG.mode === 'mock' && (
          <div className="ph-alert ph-alert--info ph-demo-notice" role="note">
            <IonIcon icon={informationCircleOutline} aria-hidden="true" />
            <span>
              <strong>Datos de demostración.</strong> Las lecturas son ficticias y sirven para probar la aplicación.
            </span>
          </div>
        )}

        {canRecord && (
          <IonButton type="button" expand="block" routerLink="/services/reading" className="ph-services-record-button">
            <IonIcon slot="start" icon={qrCodeOutline} aria-hidden="true" />
            Registrar lectura con QR
          </IonButton>
        )}

        {/* Selector Agua / Electricidad */}
        <div className="ph-segment" role="tablist" aria-label="Tipo de servicio">
          {UTILITIES.map((utility) => {
            const meta = UTILITY_META[utility];
            const isActive = activeUtility === utility;
            return (
              <button
                key={utility}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`ph-segment-button ph-segment-button--${utility}${isActive ? ' ph-segment-button--active' : ''}`}
                onClick={() => changeUtility(utility)}
              >
                <IonIcon icon={meta.icon} aria-hidden="true" />
                {meta.label}
              </button>
            );
          })}
        </div>

        {indicators && (
          <>
            {/* Indicadores */}
            <section className="ph-service-stats" aria-label={`Indicadores de ${activeMeta.label.toLowerCase()}`}>
              <div className="ph-card ph-stat-card">
                <span
                  className={`ph-icon-tile ph-stat-icon ph-stat-icon--${activeUtility === 'water' ? 'teal' : 'gold'}`}
                >
                  <IonIcon icon={activeMeta.icon} aria-hidden="true" />
                </span>
                <span className="ph-stat-label">Última lectura</span>
                <span className="ph-stat-value">
                  {formatNumber(indicators.latestConsumption)} {activeMeta.unit}
                </span>
                <span className="ph-stat-sub">{indicators.latest.period}</span>
              </div>

              <div className="ph-card ph-stat-card">
                <span className="ph-icon-tile ph-stat-icon ph-stat-icon--ocean">
                  <IonIcon icon={analyticsOutline} aria-hidden="true" />
                </span>
                <span className="ph-stat-label">Promedio mensual</span>
                <span className="ph-stat-value">
                  {formatNumber(indicators.average)} {activeMeta.unit}
                </span>
                <span className="ph-stat-sub">{chronological.length} meses</span>
              </div>

              <div className="ph-card ph-stat-card">
                <span className={`ph-icon-tile ph-stat-icon ph-stat-icon--${variationTone}`}>
                  <IonIcon
                    icon={(indicators.variation ?? 0) > 0 ? arrowUpOutline : arrowDownOutline}
                    aria-hidden="true"
                  />
                </span>
                <span className="ph-stat-label">Variación mensual</span>
                <span className="ph-stat-value">{variationLabel}</span>
                <span className="ph-stat-sub">
                  {indicators.previous ? `vs. ${indicators.previous.period}` : 'Sin comparación'}
                </span>
              </div>
            </section>

            {/* Gráfico de consumo */}
            <section className="ph-section" aria-label="Consumo histórico">
              <h2 className="ph-section-title ph-service-section-title">Consumo histórico</h2>
              <ConsumptionChart
                title={`Consumo de ${activeMeta.label.toLowerCase()}`}
                subtitle={`${activeMeta.unit} por mes · toca una barra para filtrar`}
                data={chartData}
                selectedMonth={monthFilter}
                onSelectMonth={setMonthFilter}
                tone={activeUtility}
              />
            </section>

            {/* Historial de lecturas */}
            <section className="ph-section" aria-labelledby="readings-title">
              <div className="ph-section-header">
                <h2 className="ph-section-title" id="readings-title">
                  Historial de lecturas
                </h2>
                <span className="ph-result-count">
                  {filteredReadings.length} {filteredReadings.length === 1 ? 'lectura' : 'lecturas'}
                </span>
              </div>

              <div className="ph-filter-select">
                <IonSelect
                  value={monthFilter}
                  interface="popover"
                  aria-label="Filtrar por mes"
                  onIonChange={(event) => setMonthFilter(String(event.detail.value ?? 'todos'))}
                >
                  <IonSelectOption value="todos">Todos los meses</IonSelectOption>
                  {descending.map((reading) => (
                    <IonSelectOption key={reading.id} value={reading.monthKey}>
                      {reading.period}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </div>

              {filteredReadings.length === 0 ? (
                <div style={{ marginTop: 12 }}>
                  <EmptyState
                    icon={timeOutline}
                    title="Sin lecturas"
                    message="No hay lecturas registradas para este mes."
                    action={
                      <button type="button" className="ph-filter-clear" onClick={() => setMonthFilter('todos')}>
                        Ver todos los meses
                      </button>
                    }
                  />
                </div>
              ) : (
                <div className="ph-card ph-readings-card" style={{ marginTop: 12 }}>
                  {filteredReadings.map((reading) => {
                    const statusMeta = READING_STATUS_META[reading.status];
                    const consumption = getConsumption(reading);
                    return (
                      <button
                        key={reading.id}
                        type="button"
                        className="ph-reading-row"
                        onClick={() => openDetail(reading)}
                      >
                        <span className={`ph-reading-icon ph-reading-icon--${reading.utility}`}>
                          <IonIcon icon={activeMeta.icon} aria-hidden="true" />
                        </span>
                        <span className="ph-reading-main">
                          <span className="ph-reading-period">{reading.period}</span>
                          <span className="ph-reading-values">
                            Anterior {formatNumber(reading.previousReading)} {activeMeta.unit} · Actual{' '}
                            {formatNumber(reading.currentReading)} {activeMeta.unit}
                          </span>
                          <span className="ph-reading-date">Lectura: {formatShortDate(reading.readingDate)}</span>
                        </span>
                        <span className="ph-reading-side">
                          <span className="ph-reading-consumption">
                            {formatNumber(consumption)} {activeMeta.unit}
                          </span>
                          <span className={`ph-badge ph-badge--${statusMeta.tone}`}>{statusMeta.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* Detalle de la lectura */}
        <IonModal isOpen={detailOpen} onDidDismiss={() => setDetailOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-reading-modal">
            <div className="ph-reading-modal-head">
              <h2 className="ph-modal-title">Detalle de lectura</h2>
              <button
                type="button"
                className="ph-modal-close"
                aria-label="Cerrar detalle de lectura"
                onClick={() => setDetailOpen(false)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </div>

            {detailReading && detailMeta && detailUtilityMeta && (
              <>
                <div className="ph-reading-hero">
                  <span className={`ph-reading-icon ph-reading-icon--${detailReading.utility}`}>
                    <IonIcon icon={detailUtilityMeta.icon} aria-hidden="true" />
                  </span>
                  <div className="ph-reading-hero-info">
                    <span className="ph-reading-hero-period">{detailReading.period}</span>
                    <span className="ph-reading-hero-sub">{detailUtilityMeta.label}</span>
                  </div>
                  <span className="ph-reading-hero-value">
                    {formatNumber(getConsumption(detailReading))} {detailUtilityMeta.unit}
                  </span>
                </div>

                <div className="ph-reading-detail-list">
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Tipo de servicio</span>
                    <span className="ph-reading-detail-value">{detailUtilityMeta.label}</span>
                  </div>
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Periodo</span>
                    <span className="ph-reading-detail-value">{detailReading.period}</span>
                  </div>
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Fecha de lectura</span>
                    <span className="ph-reading-detail-value">{formatShortDate(detailReading.readingDate)}</span>
                  </div>
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Lectura anterior</span>
                    <span className="ph-reading-detail-value">
                      {formatNumber(detailReading.previousReading)} {detailUtilityMeta.unit}
                    </span>
                  </div>
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Lectura actual</span>
                    <span className="ph-reading-detail-value">
                      {formatNumber(detailReading.currentReading)} {detailUtilityMeta.unit}
                    </span>
                  </div>
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Consumo</span>
                    <span className="ph-reading-detail-value">
                      {formatNumber(getConsumption(detailReading))} {detailUtilityMeta.unit}
                    </span>
                  </div>
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Estado</span>
                    <span className={`ph-badge ph-badge--${detailMeta.tone}`}>{detailMeta.label}</span>
                  </div>
                </div>

                {detailReading.note && (
                  <div className="ph-alert ph-alert--info ph-reading-note">
                    <IonIcon icon={informationCircleOutline} aria-hidden="true" />
                    <span>{detailReading.note}</span>
                  </div>
                )}

                {API_CONFIG.mode === 'mock' && (
                  <p className="ph-reading-demo">Dato de demostración. No corresponde a un consumo real.</p>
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

  return (
    <IonPage>
      <PageHeader title="Servicios" back={false} />
      <IonContent>
        <div className="ph-container">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
};

export default Services;
