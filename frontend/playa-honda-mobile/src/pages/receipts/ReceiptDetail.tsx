import { IonButton, IonContent, IonIcon, IonModal, IonPage, IonSpinner, useIonRouter, useIonToast } from '@ionic/react';
import { alertCircleOutline, closeOutline, documentTextOutline, downloadOutline, receiptOutline } from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { receiptsService } from '../../services/api/receipts.service';
import { API_CONFIG } from '../../services/api/client';
import type { Receipt } from '../../types/receipt';
import { formatCurrency, formatShortDate, getFullName } from '../../utils/format';
import { downloadBlob } from '../../utils/pdf';
import { buildReceiptPdf } from '../../utils/receiptPdf';
import { RECEIPT_STATUS_META } from '../../utils/receipts';
import './ReceiptDetail.css';

const ReceiptDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const router = useIonRouter();
  const { user } = useAuth();
  const [presentToast] = useIonToast();

  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const request = id ? receiptsService.getReceiptById(id) : Promise.resolve(null);
    request
      .then((data) => {
        if (active) {
          setReceipt(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el recibo.');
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
  }, [id, reloadKey]);

  const retryLoad = () => {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  };

  const handleDownload = () => {
    if (!receipt || !user) {
      return;
    }
    const blob = buildReceiptPdf(
      receipt,
      getFullName(user),
      user.propertyNumber,
      API_CONFIG.mode === 'mock',
    );
    downloadBlob(blob, `${receipt.number}.pdf`);
    void presentToast({
      message: API_CONFIG.mode === 'mock'
        ? 'PDF descargado (demostración).'
        : 'PDF descargado.',
      duration: 1800,
      position: 'top',
      cssClass: 'ph-toast',
    });
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando recibo…</span>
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
          <IonButton expand="block" fill="outline" onClick={retryLoad}>
            Reintentar
          </IonButton>
        </div>
      );
    }

    if (!receipt || !user) {
      return (
        <EmptyState
          icon={documentTextOutline}
          title="Recibo no encontrado"
          message="El recibo que buscas no existe o ya no está disponible."
          action={
            <button
              type="button"
              className="ph-filter-clear"
              onClick={() => router.push('/receipts', 'back', 'replace')}
            >
              Volver a recibos
            </button>
          }
        />
      );
    }

    const meta = RECEIPT_STATUS_META[receipt.status];
    const fullName = getFullName(user);

    return (
      <>
        <section className="ph-card ph-detail-hero" aria-label="Resumen del recibo">
          <div className="ph-detail-top">
            <span className="ph-icon-tile ph-detail-icon">
              <IonIcon icon={receiptOutline} aria-hidden="true" />
            </span>
            <span className={`ph-badge ph-badge--${meta.tone}`}>{meta.label}</span>
          </div>
          <span className="ph-detail-number">{receipt.number}</span>
          <span className="ph-detail-concept">{receipt.concept}</span>
          <span className="ph-detail-period">{receipt.period}</span>
          <span className="ph-detail-amount-label">Importe</span>
          <span className="ph-detail-amount">{formatCurrency(receipt.amount, undefined, receipt.currency)}</span>
        </section>

        <section className="ph-section">
          <h2 className="ph-section-title ph-detail-section-title">Detalles del recibo</h2>
          <div className="ph-card ph-detail-rows">
            <div className="ph-detail-row">
              <span className="ph-detail-row-label">N° de recibo</span>
              <span className="ph-detail-row-value">{receipt.number}</span>
            </div>
            <div className="ph-detail-row">
              <span className="ph-detail-row-label">Concepto</span>
              <span className="ph-detail-row-value">{receipt.concept}</span>
            </div>
            <div className="ph-detail-row">
              <span className="ph-detail-row-label">Periodo</span>
              <span className="ph-detail-row-value">{receipt.period}</span>
            </div>
            <div className="ph-detail-row">
              <span className="ph-detail-row-label">Fecha de emisión</span>
              <span className="ph-detail-row-value">{formatShortDate(receipt.issuedAt)}</span>
            </div>
            <div className="ph-detail-row">
              <span className="ph-detail-row-label">Fecha de vencimiento</span>
              <span className="ph-detail-row-value">{formatShortDate(receipt.dueAt)}</span>
            </div>
            <div className="ph-detail-row">
              <span className="ph-detail-row-label">Fecha de pago</span>
              <span className="ph-detail-row-value">
                {receipt.paidAt ? formatShortDate(receipt.paidAt) : 'Pendiente de pago'}
              </span>
            </div>
            <div className="ph-detail-row">
              <span className="ph-detail-row-label">Propietario</span>
              <span className="ph-detail-row-value">{fullName}</span>
            </div>
            <div className="ph-detail-row">
              <span className="ph-detail-row-label">Propiedad</span>
              <span className="ph-detail-row-value">{user.propertyNumber}</span>
            </div>
          </div>
        </section>

        <div className="ph-detail-actions">
          <IonButton type="button" expand="block" onClick={() => setPdfOpen(true)}>
            <IonIcon slot="start" icon={documentTextOutline} aria-hidden="true" />
            Ver PDF
          </IonButton>
          <IonButton type="button" expand="block" fill="outline" onClick={handleDownload}>
            <IonIcon slot="start" icon={downloadOutline} aria-hidden="true" />
            Descargar PDF
          </IonButton>
        </div>

        <IonModal
          isOpen={pdfOpen}
          onDidDismiss={() => setPdfOpen(false)}
          className="ph-glass-modal ph-doc-modal"
          mode="md"
        >
          <div className="ph-modal-card ph-doc-modal-card">
            <div className="ph-doc-head">
              <h2 className="ph-modal-title">Vista previa del PDF</h2>
              <button
                type="button"
                className="ph-modal-close"
                aria-label="Cerrar vista previa"
                onClick={() => setPdfOpen(false)}
              >
                <IonIcon icon={closeOutline} aria-hidden="true" />
              </button>
            </div>

            <div className="ph-doc-preview">
              <div className="ph-doc-sheet">
                <img className="ph-doc-logo" src="/brand/logo-playa-honda.png" alt="Condominio Playa La Honda" />
                <p className="ph-doc-kind">Recibo de mantenimiento</p>
                <h3 className="ph-doc-number">{receipt.number}</h3>

                <div className="ph-doc-lines">
                  <div>
                    <span>Periodo</span>
                    <strong>{receipt.period}</strong>
                  </div>
                  <div>
                    <span>Propietario</span>
                    <strong>{fullName}</strong>
                  </div>
                  <div>
                    <span>Propiedad</span>
                    <strong>{user.propertyNumber}</strong>
                  </div>
                  <div>
                    <span>Emisión</span>
                    <strong>{formatShortDate(receipt.issuedAt)}</strong>
                  </div>
                  <div>
                    <span>Vencimiento</span>
                    <strong>{formatShortDate(receipt.dueAt)}</strong>
                  </div>
                  {receipt.paidAt && (
                    <div>
                      <span>Fecha de pago</span>
                      <strong>{formatShortDate(receipt.paidAt)}</strong>
                    </div>
                  )}
                </div>

                <div className="ph-doc-concept">
                  <span>{receipt.concept}</span>
                  <strong>{formatCurrency(receipt.amount, undefined, receipt.currency)}</strong>
                </div>
                <div className="ph-doc-total">
                  <span>Total</span>
                  <strong>{formatCurrency(receipt.amount, undefined, receipt.currency)}</strong>
                </div>

                <span className={`ph-badge ph-badge--${meta.tone} ph-doc-badge`}>{meta.label}</span>
                {API_CONFIG.mode === 'mock' && (
                  <p className="ph-doc-note">Documento de demostración. No tiene validez de pago.</p>
                )}
              </div>
            </div>

            <div className="ph-modal-actions ph-doc-actions">
              <IonButton type="button" expand="block" onClick={handleDownload}>
                <IonIcon slot="start" icon={downloadOutline} aria-hidden="true" />
                Descargar PDF
              </IonButton>
              <IonButton type="button" expand="block" fill="outline" onClick={() => setPdfOpen(false)}>
                Cerrar
              </IonButton>
            </div>
          </div>
        </IonModal>
      </>
    );
  };

  return (
    <IonPage>
      <PageHeader title="Detalle del recibo" defaultHref="/receipts" />
      <IonContent>
        <div className="ph-container">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
};

export default ReceiptDetail;
