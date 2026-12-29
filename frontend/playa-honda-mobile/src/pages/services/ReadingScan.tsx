import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonModal,
  IonPage,
  IonSpinner,
  IonTextarea,
  useIonRouter,
} from '@ionic/react';
import {
  alertCircleOutline,
  bulbOutline,
  calendarOutline,
  checkmarkCircleOutline,
  closeOutline,
  businessOutline,
  qrCodeOutline,
  scanOutline,
  waterOutline,
} from 'ionicons/icons';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import Field from '../../components/forms/Field';
import PageHeader from '../../components/layout/PageHeader';
import { API_CONFIG } from '../../services/api/client';
import { useAuth } from '../../hooks/useAuth';
import { normalizePropertyQr, servicesService } from '../../services/api/services.service';
import type { PropertyReadingContext, ServiceReadingRecord } from '../../types/serviceReading';
import { isReadingStaff } from '../../utils/access';
import { formatNumber, getTodayKey } from '../../utils/format';
import './ReadingScan.css';

interface DetectedBarcode {
  rawValue: string;
}

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

function getBarcodeDetectorCtor(): BarcodeDetectorCtor | null {
  const candidate = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  return typeof candidate === 'function' ? candidate : null;
}

type Step = 'scan' | 'form';

interface ReadingFormValues {
  electricityReading: string;
  waterReading: string;
  readingDate: string;
  notes: string;
}

type ReadingFormField = keyof ReadingFormValues;
type ReadingFormErrors = Partial<Record<ReadingFormField, string>> & { form?: string };

function formatValue(value: number | null): string {
  return formatNumber(value);
}

const ReadingScan: React.FC = () => {
  const { user } = useAuth();
  const staffMode = isReadingStaff(user);
  const router = useIonRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const detectedRef = useRef<(code: string) => void>(() => undefined);

  const [step, setStep] = useState<Step>('scan');
  const [manualCode, setManualCode] = useState('');
  const [scanError, setScanError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  const [isLoadingProperty, setIsLoadingProperty] = useState(false);
  const [propertyError, setPropertyError] = useState<string | null>(null);
  const [context, setContext] = useState<PropertyReadingContext | null>(null);

  const [values, setValues] = useState<ReadingFormValues>({
    electricityReading: '',
    waterReading: '',
    readingDate: getTodayKey(),
    notes: '',
  });
  const [errors, setErrors] = useState<ReadingFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createdReading, setCreatedReading] = useState<ServiceReadingRecord | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);

  const loadProperty = async (rawCode: string) => {
    const code = normalizePropertyQr(rawCode);
    if (!code) {
      setPropertyError('Escanea o ingresa el código de la propiedad.');
      return;
    }
    setPropertyError(null);
    setIsLoadingProperty(true);
    try {
      const data = await servicesService.getPropertyForReading(code);
      setContext(data);
      setValues({
        electricityReading: '',
        waterReading: '',
        readingDate: getTodayKey(),
        notes: '',
      });
      setErrors({});
      setStep('form');
    } catch (err) {
      setPropertyError(err instanceof Error ? err.message : 'No se pudo consultar la propiedad.');
    } finally {
      setIsLoadingProperty(false);
    }
  };

  detectedRef.current = (rawCode: string) => {
    void loadProperty(rawCode);
  };

  // Cámara y lector QR mientras la pantalla está en el paso de escaneo.
  useEffect(() => {
    if (step !== 'scan') {
      return;
    }
    let cancelled = false;
    let stream: MediaStream | null = null;
    let timer: number | null = null;

    const stop = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
    };

    const start = async () => {
      const Detector = getBarcodeDetectorCtor();
      if (!Detector) {
        setScanError('Este dispositivo no tiene lector QR en la cámara. Ingresa el código manualmente.');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setScanError('No se pudo acceder a la cámara. Ingresa el código manualmente.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stop();
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraReady(true);
        const detector = new Detector({ formats: ['qr_code'] });

        const scan = async () => {
          if (cancelled) {
            return;
          }
          const video = videoRef.current;
          if (video && video.readyState >= 2) {
            try {
              const results = await detector.detect(video);
              const raw = results[0]?.rawValue?.trim();
              if (raw) {
                stop();
                detectedRef.current(raw);
                return;
              }
            } catch {
              // Ignora lecturas fallidas y continúa con el siguiente intento.
            }
          }
          timer = window.setTimeout(() => {
            void scan();
          }, 350);
        };
        void scan();
      } catch {
        if (!cancelled) {
          setScanError('No se pudo abrir la cámara. Revisa el permiso o ingresa el código manualmente.');
        }
      }
    };

    void start();
    return () => {
      cancelled = true;
      stop();
      setCameraReady(false);
    };
  }, [step]);

  const updateValue = <K extends ReadingFormField>(key: K, value: ReadingFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  const validate = (): ReadingFormErrors => {
    const next: ReadingFormErrors = {};
    const electricityText = values.electricityReading.trim();
    const waterText = values.waterReading.trim();
    const todayKey = getTodayKey();

    if (!electricityText && !waterText) {
      next.electricityReading = 'Ingresa al menos la lectura de luz o la de agua.';
      next.waterReading = 'Ingresa al menos la lectura de luz o la de agua.';
    }

    const parseReading = (
      field: ReadingFormField,
      label: string,
      text: string,
      previous: number | null,
      unit: string,
    ) => {
      if (!text) {
        return;
      }
      const parsed = Number(text.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) {
        next[field] = `Ingresa una lectura válida de ${label}.`;
        return;
      }
      if (previous !== null && parsed < previous) {
        next[field] = `La lectura no puede ser menor a la anterior (${formatNumber(previous)} ${unit}).`;
      }
    };

    parseReading(
      'electricityReading',
      'luz',
      electricityText,
      context?.previous.electricityReading ?? null,
      'kWh',
    );
    parseReading(
      'waterReading',
      'agua',
      waterText,
      context?.previous.waterReading ?? null,
      'm³',
    );

    if (!values.readingDate) {
      next.readingDate = 'Selecciona la fecha de la lectura.';
    } else if (values.readingDate > todayKey) {
      next.readingDate = 'La fecha no puede ser futura.';
    }

    if (values.notes.trim().length > 300) {
      next.notes = 'Las observaciones no pueden superar los 300 caracteres.';
    }

    if (Object.keys(next).length > 0) {
      next.form = 'Revisa los campos marcados antes de guardar.';
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!context) {
      return;
    }
    const nextErrors = validate();
    setErrors(nextErrors);
    if (nextErrors.form) {
      return;
    }

    const electricityText = values.electricityReading.trim();
    const waterText = values.waterReading.trim();
    const notes = values.notes.trim();

    setIsSubmitting(true);
    try {
      const reading = await servicesService.recordReading({
        propertyCode: context.property.codigo,
        readingDate: values.readingDate,
        ...(electricityText ? { electricityReading: Number(electricityText.replace(',', '.')) } : {}),
        ...(waterText ? { waterReading: Number(waterText.replace(',', '.')) } : {}),
        ...(notes ? { notes } : {}),
      });
      setCreatedReading(reading);
      setSuccessOpen(true);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'No se pudo registrar la lectura. Inténtalo de nuevo.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetToScan = () => {
    setSuccessOpen(false);
    setCreatedReading(null);
    setContext(null);
    setValues({ electricityReading: '', waterReading: '', readingDate: getTodayKey(), notes: '' });
    setErrors({});
    setManualCode('');
    setPropertyError(null);
    setScanError(null);
    setStep('scan');
  };

  const renderScanStep = () => (
    <>
      {API_CONFIG.mode === 'mock' && (
        <div className="ph-alert ph-alert--info ph-form-demo" role="note">
          <IonIcon icon={bulbOutline} aria-hidden="true" />
          <span>
            <strong>Modo demostración.</strong> Usa el código 145 para probar el formulario de lecturas.
          </span>
        </div>
      )}

      <section className="ph-card ph-reading-scan-card" aria-label="Escanear QR de propiedad">
        <div className="ph-reading-scan-stage">
          <video ref={videoRef} className="ph-reading-scan-video" playsInline muted />
          {!cameraReady && (
            <div className="ph-reading-scan-overlay">
              <IonIcon icon={qrCodeOutline} aria-hidden="true" />
              <p>Apunta la cámara al QR de la propiedad</p>
            </div>
          )}
        </div>
        {scanError && (
          <div className="ph-alert ph-alert--error" role="alert">
            <IonIcon icon={alertCircleOutline} aria-hidden="true" />
            <span>{scanError}</span>
          </div>
        )}
        <p className="ph-reading-scan-help">
          El QR contiene el código de la propiedad (por ejemplo, <strong>145</strong> o{' '}
          <strong>PH-PROP:145</strong>). Al leerlo se abre el formulario de luz y agua.
        </p>
      </section>

      <section className="ph-card ph-form-card" aria-label="Ingresar código manualmente">
        <h2 className="ph-section-title ph-reading-scan-title">¿No puedes escanear?</h2>
        <Field
          label="Código de propiedad"
          error={propertyError ?? undefined}
          hint="Ingresa el código que aparece en el QR de la propiedad."
        >
          <IonInput
            className={`ph-input${propertyError ? ' ion-invalid ion-touched' : ''}`}
            value={manualCode}
            placeholder="Ej. 145"
            maxlength={60}
            autocomplete="off"
            aria-label="Código de propiedad"
            onIonInput={(event) => setManualCode(String(event.detail.value ?? ''))}
          >
            <IonIcon slot="start" icon={businessOutline} aria-hidden="true" className="ph-input-icon" />
          </IonInput>
        </Field>
        <IonButton
          type="button"
          expand="block"
          disabled={isLoadingProperty || !manualCode.trim()}
          onClick={() => void loadProperty(manualCode)}
        >
          {isLoadingProperty ? (
            <>
              <IonSpinner name="crescent" className="ph-btn-spinner" />
              Buscando propiedad…
            </>
          ) : (
            <>
              <IonIcon slot="start" icon={scanOutline} aria-hidden="true" />
              Continuar
            </>
          )}
        </IonButton>
      </section>
    </>
  );

  const renderFormStep = () => {
    if (!context) {
      return null;
    }
    const { property, previous, todayReading } = context;
    const todayKey = getTodayKey();

    return (
      <>
        <section className="ph-card ph-reading-property-card" aria-label="Propiedad escaneada">
          <span className="ph-reading-icon ph-reading-icon--water">
            <IonIcon icon={businessOutline} aria-hidden="true" />
          </span>
          <div className="ph-reading-property-info">
            <span className="ph-reading-property-code">Propiedad {property.codigo}</span>
            <span className="ph-reading-property-meta">
              Manzana {property.manzana || '—'} · Lote {property.lote || '—'}
              {property.propietarioNombre ? ` · ${property.propietarioNombre}` : ''}
            </span>
          </div>
          <button type="button" className="ph-modal-close" aria-label="Escanear otra propiedad" onClick={resetToScan}>
            <IonIcon icon={closeOutline} aria-hidden="true" />
          </button>
        </section>

        {todayReading && (
          <div className="ph-alert ph-alert--info" role="note">
            <IonIcon icon={calendarOutline} aria-hidden="true" />
            <span>
              Hoy ya se registró una lectura para esta propiedad (luz {formatValue(todayReading.electricityReading)} kWh ·
              agua {formatValue(todayReading.waterReading)} m³). Escanea otra propiedad o revisa el historial.
            </span>
          </div>
        )}

        <div className="ph-card ph-form-card">
          {errors.form && (
            <div className="ph-alert ph-alert--error ph-form-summary" role="alert">
              <IonIcon icon={alertCircleOutline} aria-hidden="true" />
              <span>{errors.form}</span>
            </div>
          )}

          <form className="ph-form" onSubmit={handleSubmit} noValidate>
            <div className="ph-reading-meter-block">
              <div className="ph-reading-meter-head">
                <span className="ph-reading-meter-title">
                  <IonIcon icon={bulbOutline} aria-hidden="true" />
                  Luz (kWh)
                </span>
                <span className="ph-reading-meter-prev">
                  Anterior: {formatValue(previous.electricityReading)} kWh
                </span>
              </div>
              <Field label="Lectura actual del medidor de luz" error={errors.electricityReading}>
                <IonInput
                  className={`ph-input${errors.electricityReading ? ' ion-invalid ion-touched' : ''}`}
                  type="number"
                  inputmode="decimal"
                  step="0.01"
                  min="0"
                  value={values.electricityReading}
                  placeholder="Ej. 1280.5"
                  aria-label="Lectura actual de luz"
                  onIonInput={(event) =>
                    updateValue('electricityReading', String(event.detail.value ?? ''))
                  }
                />
              </Field>
            </div>

            <div className="ph-reading-meter-block">
              <div className="ph-reading-meter-head">
                <span className="ph-reading-meter-title">
                  <IonIcon icon={waterOutline} aria-hidden="true" />
                  Agua (m³)
                </span>
                <span className="ph-reading-meter-prev">
                  Anterior: {formatValue(previous.waterReading)} m³
                </span>
              </div>
              <Field label="Lectura actual del medidor de agua" error={errors.waterReading}>
                <IonInput
                  className={`ph-input${errors.waterReading ? ' ion-invalid ion-touched' : ''}`}
                  type="number"
                  inputmode="decimal"
                  step="0.01"
                  min="0"
                  value={values.waterReading}
                  placeholder="Ej. 342.75"
                  aria-label="Lectura actual de agua"
                  onIonInput={(event) => updateValue('waterReading', String(event.detail.value ?? ''))}
                />
              </Field>
            </div>

            <Field label="Fecha de lectura" error={errors.readingDate}>
              <IonInput
                className={`ph-input${errors.readingDate ? ' ion-invalid ion-touched' : ''}`}
                type="date"
                value={values.readingDate}
                max={todayKey}
                aria-label="Fecha de lectura"
                onIonInput={(event) => updateValue('readingDate', String(event.detail.value ?? ''))}
              >
                <IonIcon slot="start" icon={calendarOutline} aria-hidden="true" className="ph-input-icon" />
              </IonInput>
            </Field>

            <Field label="Observaciones (opcional)" error={errors.notes}>
              <IonTextarea
                className={`ph-input ph-textarea${errors.notes ? ' ion-invalid ion-touched' : ''}`}
                value={values.notes}
                placeholder="Ej. Medidor de agua con tapa trabada"
                rows={3}
                maxlength={300}
                autoGrow
                aria-label="Observaciones de la lectura"
                onIonInput={(event) => updateValue('notes', String(event.detail.value ?? ''))}
              />
            </Field>

            <div className="ph-form-actions">
              <IonButton type="submit" expand="block" disabled={isSubmitting || Boolean(todayReading)}>
                {isSubmitting ? (
                  <>
                    <IonSpinner name="crescent" className="ph-btn-spinner" />
                    Guardando lectura…
                  </>
                ) : (
                  <>
                    <IonIcon slot="start" icon={checkmarkCircleOutline} aria-hidden="true" />
                    Guardar lectura
                  </>
                )}
              </IonButton>
              <IonButton type="button" expand="block" fill="outline" onClick={resetToScan}>
                Escanear otra propiedad
              </IonButton>
            </div>
          </form>
        </div>
      </>
    );
  };

  return (
    <IonPage>
      <PageHeader title="Registrar lecturas" defaultHref={staffMode ? '/services/reading' : '/services'} back={!staffMode} />
      <IonContent>
        <div className="ph-container">{step === 'scan' ? renderScanStep() : renderFormStep()}</div>

        <IonModal isOpen={successOpen} onDidDismiss={() => setSuccessOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-success-modal">
            <span className="ph-modal-icon ph-modal-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <h2 className="ph-modal-title">Lectura registrada</h2>

            {createdReading && context && (
              <>
                <p className="ph-modal-text">
                  Lectura de la propiedad {createdReading.propertyCode} registrada el {createdReading.readingDate}.
                </p>

                <div className="ph-reading-detail-list">
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Luz</span>
                    <span className="ph-reading-detail-value">
                      {formatValue(createdReading.electricityReading)} kWh
                      {createdReading.electricityConsumption !== null
                        ? ` · consumo ${formatValue(createdReading.electricityConsumption)} kWh`
                        : ''}
                    </span>
                  </div>
                  <div className="ph-reading-detail-row">
                    <span className="ph-reading-detail-label">Agua</span>
                    <span className="ph-reading-detail-value">
                      {formatValue(createdReading.waterReading)} m³
                      {createdReading.waterConsumption !== null
                        ? ` · consumo ${formatValue(createdReading.waterConsumption)} m³`
                        : ''}
                    </span>
                  </div>
                </div>

                <div className="ph-modal-actions">
                  <IonButton type="button" expand="block" onClick={resetToScan}>
                    <IonIcon slot="start" icon={qrCodeOutline} aria-hidden="true" />
                    Escanear otra propiedad
                  </IonButton>
                  {!staffMode && (
                    <IonButton
                      type="button"
                      expand="block"
                      fill="outline"
                      onClick={() => {
                        setSuccessOpen(false);
                        router.push('/services', 'back', 'replace');
                      }}
                    >
                      Volver a servicios
                    </IonButton>
                  )}
                </div>
              </>
            )}
          </div>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default ReadingScan;
