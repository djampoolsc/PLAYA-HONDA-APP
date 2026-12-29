import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonModal,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTextarea,
  useIonRouter,
} from '@ionic/react';
import {
  alertCircleOutline,
  arrowForwardOutline,
  calendarOutline,
  checkmarkCircleOutline,
  documentTextOutline,
  informationCircleOutline,
  locationOutline,
  paperPlaneOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import type { FormEvent } from 'react';

import Field from '../../components/forms/Field';
import PhotoPicker from '../../components/forms/PhotoPicker';
import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { incidentsService } from '../../services/api/incidents.service';
import { API_CONFIG } from '../../services/api/client';
import type { Incident, IncidentPriority, IncidentType } from '../../types/incident';
import { formatLongDateSentence, getTodayKey } from '../../utils/format';
import {
  INCIDENT_PRIORITY_META,
  INCIDENT_PRIORITY_ORDER,
  INCIDENT_TYPE_META,
  INCIDENT_TYPE_ORDER,
} from '../../utils/incidents';

interface IncidentFormValues {
  type: IncidentType | '';
  priority: IncidentPriority | '';
  title: string;
  description: string;
  location: string;
  photos: string[];
  date: string;
}

type IncidentFormField = keyof IncidentFormValues;

type IncidentFormErrors = Partial<Record<IncidentFormField, string>> & { form?: string };

function createInitialValues(): IncidentFormValues {
  return {
    type: '',
    priority: '',
    title: '',
    description: '',
    location: '',
    photos: [],
    date: getTodayKey(),
  };
}

const MIN_TITLE = 5;
const MAX_TITLE = 80;
const MIN_DESCRIPTION = 15;
const MAX_DESCRIPTION = 600;
const MAX_LOCATION = 100;
const MAX_PHOTOS = 3;

const IncidentRegister: React.FC = () => {
  const router = useIonRouter();
  const { user } = useAuth();

  const [values, setValues] = useState<IncidentFormValues>(createInitialValues);
  const [errors, setErrors] = useState<IncidentFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createdIncident, setCreatedIncident] = useState<Incident | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);

  const todayKey = getTodayKey();

  function updateValue<K extends IncidentFormField>(key: K, value: IncidentFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }

  const validate = (): IncidentFormErrors => {
    const next: IncidentFormErrors = {};
    const title = values.title.trim();
    const description = values.description.trim();
    const location = values.location.trim();

    if (!values.type) {
      next.type = 'Selecciona el tipo de incidencia.';
    }

    if (!values.priority) {
      next.priority = 'Selecciona la prioridad de la incidencia.';
    }

    if (!title) {
      next.title = 'Ingresa el título de la incidencia.';
    } else if (title.length < MIN_TITLE) {
      next.title = `El título debe tener al menos ${MIN_TITLE} caracteres.`;
    } else if (title.length > MAX_TITLE) {
      next.title = `El título no puede superar los ${MAX_TITLE} caracteres.`;
    }

    if (!description) {
      next.description = 'Describe la incidencia con detalle.';
    } else if (description.length < MIN_DESCRIPTION) {
      next.description = `La descripción debe tener al menos ${MIN_DESCRIPTION} caracteres.`;
    } else if (description.length > MAX_DESCRIPTION) {
      next.description = `La descripción no puede superar los ${MAX_DESCRIPTION} caracteres.`;
    }

    if (!location) {
      next.location = 'Indica la ubicación de la incidencia.';
    } else if (location.length < 3) {
      next.location = 'La ubicación debe tener al menos 3 caracteres.';
    } else if (location.length > MAX_LOCATION) {
      next.location = `La ubicación no puede superar los ${MAX_LOCATION} caracteres.`;
    }

    if (values.photos.length > MAX_PHOTOS) {
      next.photos = `Puedes adjuntar hasta ${MAX_PHOTOS} evidencias.`;
    }

    if (!values.date) {
      next.date = 'Selecciona la fecha de registro.';
    } else if (values.date > todayKey) {
      next.date = 'La fecha de registro no puede ser futura.';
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

    if (nextErrors.form || !values.type || !values.priority) {
      return;
    }

    setIsSubmitting(true);
    try {
      const incident = await incidentsService.createIncident({
        type: values.type,
        priority: values.priority,
        title: values.title.trim(),
        description: values.description.trim(),
        location: values.location.trim(),
        photos: values.photos,
        date: values.date,
        propertyNumber: user?.propertyNumber ?? 'PH-128',
      });
      setCreatedIncident(incident);
      setSuccessOpen(true);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'No se pudo registrar la incidencia. Inténtalo de nuevo.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAnother = () => {
    setSuccessOpen(false);
    setCreatedIncident(null);
    setValues(createInitialValues());
    setErrors({});
  };

  const handleGoToIncidents = () => {
    setSuccessOpen(false);
    router.push('/incidents', 'forward', 'replace');
  };

  return (
    <IonPage>
      <PageHeader title="Nueva incidencia" defaultHref="/incidents" />
      <IonContent>
        <div className="ph-container">
          {API_CONFIG.mode === 'mock' && (<div className="ph-alert ph-alert--info ph-form-demo" role="note">
            <IonIcon icon={informationCircleOutline} aria-hidden="true" />
            <span>
              <strong>Modo demostración.</strong> La incidencia y sus evidencias se guardan solo en este dispositivo y
              no se envían a administración.
            </span>
          </div>)}

          <div className="ph-card ph-form-card">
            {errors.form && (
              <div className="ph-alert ph-alert--error ph-form-summary" role="alert">
                <IonIcon icon={alertCircleOutline} aria-hidden="true" />
                <span>{errors.form}</span>
              </div>
            )}

            <form className="ph-form" onSubmit={handleSubmit} noValidate>
              <Field label="Tipo de incidencia" error={errors.type}>
                <IonSelect
                  className={errors.type ? 'ion-invalid ion-touched' : ''}
                  value={values.type}
                  placeholder="Selecciona un tipo"
                  interface="popover"
                  aria-label="Tipo de incidencia"
                  onIonChange={(event) => updateValue('type', String(event.detail.value ?? '') as IncidentType | '')}
                >
                  {INCIDENT_TYPE_ORDER.map((type) => (
                    <IonSelectOption key={type} value={type}>
                      {INCIDENT_TYPE_META[type].label}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </Field>

              <Field label="Prioridad" error={errors.priority} hint="Elige según la urgencia de la incidencia.">
                <div
                  className={`ph-priority-picker${errors.priority ? ' ph-priority-picker--invalid' : ''}`}
                  role="radiogroup"
                  aria-label="Prioridad de la incidencia"
                >
                  {INCIDENT_PRIORITY_ORDER.map((priority) => {
                    const meta = INCIDENT_PRIORITY_META[priority];
                    const selected = values.priority === priority;
                    return (
                      <button
                        key={priority}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`ph-priority-option ph-priority-option--${priority}${
                          selected ? ' ph-priority-option--active' : ''
                        }`}
                        onClick={() => updateValue('priority', priority)}
                      >
                        <IonIcon icon={meta.icon} aria-hidden="true" />
                        <span className="ph-priority-option-main">
                          <span className="ph-priority-option-label">{meta.label}</span>
                          <span className="ph-priority-option-desc">{meta.description}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Field>

              <Field label="Título" error={errors.title} hint={`Máximo ${MAX_TITLE} caracteres.`}>
                <IonInput
                  className={`ph-input${errors.title ? ' ion-invalid ion-touched' : ''}`}
                  value={values.title}
                  placeholder="Ej. Luminaria apagada en la calle 3"
                  maxlength={MAX_TITLE}
                  autocomplete="off"
                  aria-label="Título de la incidencia"
                  onIonInput={(event) => updateValue('title', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={documentTextOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>

              <Field
                label="Descripción detallada"
                error={errors.description}
                hint={`${values.description.length}/${MAX_DESCRIPTION} caracteres`}
              >
                <IonTextarea
                  className={`ph-input ph-textarea${errors.description ? ' ion-invalid ion-touched' : ''}`}
                  value={values.description}
                  placeholder="Describe qué ocurre, desde cuándo y a quiénes afecta…"
                  rows={4}
                  maxlength={MAX_DESCRIPTION}
                  autoGrow
                  aria-label="Descripción detallada de la incidencia"
                  onIonInput={(event) => updateValue('description', String(event.detail.value ?? ''))}
                />
              </Field>

              <Field label="Ubicación" error={errors.location}>
                <IonInput
                  className={`ph-input${errors.location ? ' ion-invalid ion-touched' : ''}`}
                  value={values.location}
                  placeholder="Ej. Calle 3, poste 7"
                  maxlength={MAX_LOCATION}
                  autocomplete="off"
                  aria-label="Ubicación de la incidencia"
                  onIonInput={(event) => updateValue('location', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={locationOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>

              <Field
                label="Evidencias fotográficas (opcional)"
                error={errors.photos}
                hint={`Hasta ${MAX_PHOTOS} imágenes. Se guardan en este dispositivo como demostración.`}
              >
                <PhotoPicker
                  photos={values.photos}
                  max={MAX_PHOTOS}
                  onChange={(photos) => updateValue('photos', photos)}
                />
              </Field>

              <Field
                label="Fecha de registro"
                error={errors.date}
                hint="Puedes registrar hechos de hoy o de días anteriores."
              >
                <IonInput
                  className={`ph-input${errors.date ? ' ion-invalid ion-touched' : ''}`}
                  type="date"
                  value={values.date}
                  max={todayKey}
                  aria-label="Fecha de registro"
                  onIonInput={(event) => updateValue('date', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={calendarOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>

              <div className="ph-form-actions">
                <IonButton type="submit" expand="block" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <IonSpinner name="crescent" className="ph-btn-spinner" />
                      Enviando incidencia…
                    </>
                  ) : (
                    <>
                      <IonIcon slot="start" icon={paperPlaneOutline} aria-hidden="true" />
                      Enviar incidencia
                    </>
                  )}
                </IonButton>
                <IonButton
                  type="button"
                  expand="block"
                  fill="outline"
                  onClick={() => router.push('/incidents', 'back')}
                >
                  Cancelar
                </IonButton>
              </div>
            </form>
          </div>
        </div>

        {/* Confirmación de registro */}
        <IonModal isOpen={successOpen} onDidDismiss={() => setSuccessOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-success-modal">
            <span className="ph-modal-icon ph-modal-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <h2 className="ph-modal-title">Incidencia registrada</h2>

            {createdIncident && (
              <>
                <p className="ph-modal-text">
                  Recibimos tu incidencia y quedó registrada el {formatLongDateSentence(createdIncident.date)}. El
                  equipo de mantenimiento la revisará según su prioridad y actualizará su estado en el historial.
                </p>

                <div className="ph-success-code">{createdIncident.code}</div>

                {API_CONFIG.mode === 'mock' && <div className="ph-alert ph-alert--info">
                  <IonIcon icon={informationCircleOutline} aria-hidden="true" />
                  <span>
                    Modo demostración: la incidencia se guarda solo en este dispositivo y no se envía a administración.
                  </span>
                </div>}

                <div className="ph-modal-actions">
                  <IonButton type="button" expand="block" onClick={handleGoToIncidents}>
                    <IonIcon slot="start" icon={arrowForwardOutline} aria-hidden="true" />
                    Ver historial de incidencias
                  </IonButton>
                  <IonButton type="button" expand="block" fill="outline" onClick={handleCreateAnother}>
                    Registrar otra incidencia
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

export default IncidentRegister;
