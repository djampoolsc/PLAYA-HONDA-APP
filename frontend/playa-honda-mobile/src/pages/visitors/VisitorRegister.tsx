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
  arrowForwardOutline,
  calendarOutline,
  cardOutline,
  chatboxEllipsesOutline,
  checkmarkCircleOutline,
  informationCircleOutline,
  peopleOutline,
  personAddOutline,
  personOutline,
  timeOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import type { FormEvent } from 'react';

import DemoQr from '../../components/common/DemoQr';
import Field from '../../components/forms/Field';
import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { API_CONFIG } from '../../services/api/client';
import { visitorsService } from '../../services/api/visitors.service';
import type { Visitor } from '../../types/visitor';
import { formatLongDateSentence, getTodayKey } from '../../utils/format';
import { isDocument } from '../../utils/validation';
import './VisitorRegister.css';

interface VisitorFormValues {
  fullName: string;
  document: string;
  visitDate: string;
  entryTime: string;
  exitTime: string;
  guests: string;
  notes: string;
}

type VisitorFormField = keyof VisitorFormValues;

type VisitorFormErrors = Partial<Record<VisitorFormField, string>> & { form?: string };

function createInitialValues(): VisitorFormValues {
  return {
    fullName: '',
    document: '',
    visitDate: getTodayKey(),
    entryTime: '',
    exitTime: '',
    guests: '1',
    notes: '',
  };
}

const MAX_NOTES = 300;

const VisitorRegister: React.FC = () => {
  const router = useIonRouter();
  const { user } = useAuth();

  const [values, setValues] = useState<VisitorFormValues>(createInitialValues);
  const [errors, setErrors] = useState<VisitorFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createdVisitor, setCreatedVisitor] = useState<Visitor | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);

  const todayKey = getTodayKey();
  // En modo HTTP la base de datos solo guarda nombre, documento y observaciones (vehículo).
  const isHttp = API_CONFIG.mode === 'http';

  function updateValue<K extends VisitorFormField>(key: K, value: VisitorFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }

  const validate = (): VisitorFormErrors => {
    const next: VisitorFormErrors = {};
    const fullName = values.fullName.trim();
    const document = values.document.trim();
    const guestsNumber = Number(values.guests);

    if (!fullName) {
      next.fullName = 'Ingresa el nombre completo del invitado.';
    } else if (fullName.length < 3) {
      next.fullName = 'El nombre debe tener al menos 3 caracteres.';
    } else if (!fullName.includes(' ')) {
      next.fullName = 'Ingresa nombres y apellidos del invitado.';
    }

    if (!document) {
      next.document = 'Ingresa el DNI o documento del invitado.';
    } else if (!isDocument(document)) {
      next.document = 'Ingresa un DNI de 8 dígitos o un documento de 6 a 12 caracteres.';
    }

    if (!isHttp) {
      if (!values.visitDate) {
        next.visitDate = 'Selecciona la fecha de visita.';
      } else if (values.visitDate < todayKey) {
        next.visitDate = 'La fecha de visita no puede ser anterior a hoy.';
      }

      if (!values.entryTime) {
        next.entryTime = 'Indica la hora de ingreso estimada.';
      }

      if (!values.exitTime) {
        next.exitTime = 'Indica la hora de salida estimada.';
      } else if (values.entryTime && values.exitTime <= values.entryTime) {
        next.exitTime = 'La hora de salida debe ser posterior a la hora de ingreso.';
      }

      if (!values.guests.trim()) {
        next.guests = 'Indica el número de invitados.';
      } else if (!Number.isInteger(guestsNumber) || guestsNumber < 1 || guestsNumber > 10) {
        next.guests = 'Ingresa entre 1 y 10 invitados.';
      }
    }

    if (values.notes.trim().length > MAX_NOTES) {
      next.notes = `Las observaciones no pueden superar los ${MAX_NOTES} caracteres.`;
    }

    if (Object.keys(next).length > 0) {
      next.form = 'Revisa los campos marcados antes de continuar.';
    }

    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (nextErrors.form) {
      return;
    }

    const notes = values.notes.trim();
    setIsSubmitting(true);
    try {
      const visitor = await visitorsService.createVisitor({
        fullName: values.fullName.trim(),
        document: values.document.trim().toUpperCase(),
        visitDate: isHttp ? todayKey : values.visitDate,
        entryTime: isHttp ? '' : values.entryTime,
        exitTime: isHttp ? '' : values.exitTime,
        guests: isHttp ? 1 : Number(values.guests),
        propertyNumber: user?.propertyNumber ?? '',
        ...(notes ? { notes } : {}),
      });
      setCreatedVisitor(visitor);
      setSuccessOpen(true);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'No se pudo registrar al invitado. Inténtalo de nuevo.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterAnother = () => {
    setSuccessOpen(false);
    setCreatedVisitor(null);
    setValues(createInitialValues());
    setErrors({});
  };

  const handleGoToVisitors = () => {
    setSuccessOpen(false);
    router.push('/visitors', 'forward', 'replace');
  };

  return (
    <IonPage>
      <PageHeader title="Registrar invitado" defaultHref="/visitors" />
      <IonContent>
        <div className="ph-container">
          {!isHttp && (
            <div className="ph-alert ph-alert--info ph-form-demo" role="note">
              <IonIcon icon={informationCircleOutline} aria-hidden="true" />
              <span>
                <strong>Modo demostración.</strong> El registro se guarda solo en este dispositivo y no se envía a
                portería.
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
              <Field label="Nombre completo del invitado" error={errors.fullName}>
                <IonInput
                  className={`ph-input${errors.fullName ? ' ion-invalid ion-touched' : ''}`}
                  value={values.fullName}
                  placeholder="Ej. Rosa Delgado Paredes"
                  autocomplete="name"
                  aria-label="Nombre completo del invitado"
                  onIonInput={(event) => updateValue('fullName', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={personOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>

              <Field
                label="DNI o documento"
                error={errors.document}
                hint="DNI de 8 dígitos o documento de 6 a 12 caracteres."
              >
                <IonInput
                  className={`ph-input${errors.document ? ' ion-invalid ion-touched' : ''}`}
                  value={values.document}
                  placeholder="Ej. 41258736 o CE-004512"
                  maxlength={12}
                  autocomplete="off"
                  aria-label="DNI o documento"
                  onIonInput={(event) => updateValue('document', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={cardOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>

              {!isHttp && (
                <>
                  <Field label="Fecha de visita" error={errors.visitDate}>
                    <IonInput
                      className={`ph-input${errors.visitDate ? ' ion-invalid ion-touched' : ''}`}
                      type="date"
                      value={values.visitDate}
                      min={todayKey}
                      aria-label="Fecha de visita"
                      onIonInput={(event) => updateValue('visitDate', String(event.detail.value ?? ''))}
                    >
                      <IonIcon slot="start" icon={calendarOutline} aria-hidden="true" className="ph-input-icon" />
                    </IonInput>
                  </Field>

                  <div className="ph-visitor-time-grid">
                    <Field label="Hora de ingreso estimada" error={errors.entryTime}>
                      <IonInput
                        className={`ph-input${errors.entryTime ? ' ion-invalid ion-touched' : ''}`}
                        type="time"
                        value={values.entryTime}
                        aria-label="Hora de ingreso estimada"
                        onIonInput={(event) => updateValue('entryTime', String(event.detail.value ?? ''))}
                      >
                        <IonIcon slot="start" icon={timeOutline} aria-hidden="true" className="ph-input-icon" />
                      </IonInput>
                    </Field>

                    <Field label="Hora de salida estimada" error={errors.exitTime}>
                      <IonInput
                        className={`ph-input${errors.exitTime ? ' ion-invalid ion-touched' : ''}`}
                        type="time"
                        value={values.exitTime}
                        aria-label="Hora de salida estimada"
                        onIonInput={(event) => updateValue('exitTime', String(event.detail.value ?? ''))}
                      >
                        <IonIcon slot="start" icon={timeOutline} aria-hidden="true" className="ph-input-icon" />
                      </IonInput>
                    </Field>
                  </div>

                  <Field label="Número de invitados" error={errors.guests} hint="Entre 1 y 10 personas.">
                    <IonInput
                      className={`ph-input${errors.guests ? ' ion-invalid ion-touched' : ''}`}
                      type="number"
                      inputmode="numeric"
                      min="1"
                      max="10"
                      step="1"
                      value={values.guests}
                      aria-label="Número de invitados"
                      onIonInput={(event) => updateValue('guests', String(event.detail.value ?? ''))}
                    >
                      <IonIcon slot="start" icon={peopleOutline} aria-hidden="true" className="ph-input-icon" />
                    </IonInput>
                  </Field>
                </>
              )}

              <Field
                label="Observaciones"
                error={errors.notes}
                hint={`Opcional · ${values.notes.length}/${MAX_NOTES} caracteres`}
              >
                <IonTextarea
                  className={`ph-input ph-textarea${errors.notes ? ' ion-invalid ion-touched' : ''}`}
                  value={values.notes}
                  placeholder="Motivo de la visita, vehículo, indicaciones para portería…"
                  rows={3}
                  maxlength={MAX_NOTES}
                  autoGrow
                  aria-label="Observaciones"
                  onIonInput={(event) => updateValue('notes', String(event.detail.value ?? ''))}
                />
              </Field>

              <div className="ph-form-actions">
                <IonButton type="submit" expand="block" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <IonSpinner name="crescent" className="ph-btn-spinner" />
                      Registrando invitado…
                    </>
                  ) : (
                    <>
                      <IonIcon slot="start" icon={personAddOutline} aria-hidden="true" />
                      Registrar invitado
                    </>
                  )}
                </IonButton>
                <IonButton type="button" expand="block" fill="outline" onClick={() => router.push('/visitors', 'back')}>
                  Cancelar
                </IonButton>
              </div>
            </form>
          </div>
        </div>

        {/* Confirmación con el QR del registro */}
        <IonModal isOpen={successOpen} onDidDismiss={() => setSuccessOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-visitor-success">
            <span className="ph-modal-icon ph-modal-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <h2 className="ph-modal-title">Invitado registrado</h2>

            {createdVisitor && (
              <>
                {isHttp ? (
                  <p className="ph-modal-text">
                    <strong>{createdVisitor.fullName}</strong> quedó registrado en la base de datos del condominio. La
                    portería confirmará su ingreso. El estado es <strong>Pendiente</strong>.
                  </p>
                ) : (
                  <>
                    <p className="ph-modal-text">
                      <strong>{createdVisitor.fullName}</strong> quedó registrado para el{' '}
                      {formatLongDateSentence(createdVisitor.visitDate)}, de {createdVisitor.entryTime} a{' '}
                      {createdVisitor.exitTime}. El estado de autorización es <strong>Pendiente</strong>.
                    </p>

                    <div className="ph-qr-panel">
                      <DemoQr value={createdVisitor.qrCode} label={createdVisitor.fullName} />
                      <p className="ph-qr-help">
                        Guarda este código y preséntalo en portería el día de la visita. Es un QR de demostración y no
                        abre ningún acceso real.
                      </p>
                    </div>
                  </>
                )}

                <div className="ph-alert ph-alert--info ph-visitor-note">
                  <IonIcon icon={chatboxEllipsesOutline} aria-hidden="true" />
                  <span>La administración confirmará la autorización. Puedes revisar el estado en el registro.</span>
                </div>

                <div className="ph-modal-actions">
                  <IonButton type="button" expand="block" onClick={handleGoToVisitors}>
                    <IonIcon slot="start" icon={arrowForwardOutline} aria-hidden="true" />
                    Ver registro de invitados
                  </IonButton>
                  <IonButton type="button" expand="block" fill="outline" onClick={handleRegisterAnother}>
                    Registrar otro invitado
                  </IonButton>
                </div>
              </>
            )}
          </div>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default VisitorRegister;
