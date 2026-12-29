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
import { observationsService } from '../../services/api/observations.service';
import { API_CONFIG } from '../../services/api/client';
import type { Observation, ObservationCategory } from '../../types/observation';
import { formatLongDateSentence, getTodayKey } from '../../utils/format';
import { OBSERVATION_CATEGORY_META, OBSERVATION_CATEGORY_ORDER } from '../../utils/observations';

interface ObservationFormValues {
  category: ObservationCategory | '';
  description: string;
  location: string;
  photos: string[];
  date: string;
}

type ObservationFormField = keyof ObservationFormValues;

type ObservationFormErrors = Partial<Record<ObservationFormField, string>> & { form?: string };

function createInitialValues(): ObservationFormValues {
  return {
    category: '',
    description: '',
    location: '',
    photos: [],
    date: getTodayKey(),
  };
}

const MIN_DESCRIPTION = 15;
const MAX_DESCRIPTION = 500;
const MAX_LOCATION = 100;
const MAX_PHOTOS = 3;

const ObservationRegister: React.FC = () => {
  const router = useIonRouter();
  const { user } = useAuth();

  const [values, setValues] = useState<ObservationFormValues>(createInitialValues);
  const [errors, setErrors] = useState<ObservationFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createdObservation, setCreatedObservation] = useState<Observation | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);

  const todayKey = getTodayKey();

  function updateValue<K extends ObservationFormField>(key: K, value: ObservationFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }

  const validate = (): ObservationFormErrors => {
    const next: ObservationFormErrors = {};
    const description = values.description.trim();
    const location = values.location.trim();

    if (!values.category) {
      next.category = 'Selecciona la categoría de la observación.';
    }

    if (!description) {
      next.description = 'Describe lo que observaste.';
    } else if (description.length < MIN_DESCRIPTION) {
      next.description = `La descripción debe tener al menos ${MIN_DESCRIPTION} caracteres.`;
    } else if (description.length > MAX_DESCRIPTION) {
      next.description = `La descripción no puede superar los ${MAX_DESCRIPTION} caracteres.`;
    }

    if (!location) {
      next.location = 'Indica la ubicación de lo observado.';
    } else if (location.length < 3) {
      next.location = 'La ubicación debe tener al menos 3 caracteres.';
    } else if (location.length > MAX_LOCATION) {
      next.location = `La ubicación no puede superar los ${MAX_LOCATION} caracteres.`;
    }

    if (values.photos.length > MAX_PHOTOS) {
      next.photos = `Puedes adjuntar hasta ${MAX_PHOTOS} fotografías.`;
    }

    if (!values.date) {
      next.date = 'Selecciona la fecha de la observación.';
    } else if (values.date > todayKey) {
      next.date = 'La fecha no puede ser futura.';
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

    if (nextErrors.form || !values.category) {
      return;
    }

    setIsSubmitting(true);
    try {
      const observation = await observationsService.createObservation({
        category: values.category,
        description: values.description.trim(),
        location: values.location.trim(),
        photos: values.photos,
        date: values.date,
        propertyNumber: user?.propertyNumber ?? 'PH-128',
      });
      setCreatedObservation(observation);
      setSuccessOpen(true);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'No se pudo registrar la observación. Inténtalo de nuevo.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAnother = () => {
    setSuccessOpen(false);
    setCreatedObservation(null);
    setValues(createInitialValues());
    setErrors({});
  };

  const handleGoToObservations = () => {
    setSuccessOpen(false);
    router.push('/observations', 'forward', 'replace');
  };

  return (
    <IonPage>
      <PageHeader title="Nueva observación" defaultHref="/observations" />
      <IonContent>
        <div className="ph-container">
          {API_CONFIG.mode === 'mock' && (<div className="ph-alert ph-alert--info ph-form-demo" role="note">
            <IonIcon icon={informationCircleOutline} aria-hidden="true" />
            <span>
              <strong>Modo demostración.</strong> La observación y sus fotografías se guardan solo en este dispositivo y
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
              <Field label="Categoría" error={errors.category}>
                <IonSelect
                  className={errors.category ? 'ion-invalid ion-touched' : ''}
                  value={values.category}
                  placeholder="Selecciona una categoría"
                  interface="popover"
                  aria-label="Categoría de la observación"
                  onIonChange={(event) =>
                    updateValue('category', String(event.detail.value ?? '') as ObservationCategory | '')
                  }
                >
                  {OBSERVATION_CATEGORY_ORDER.map((category) => (
                    <IonSelectOption key={category} value={category}>
                      {OBSERVATION_CATEGORY_META[category].label}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </Field>

              <Field
                label="Descripción"
                error={errors.description}
                hint={`${values.description.length}/${MAX_DESCRIPTION} caracteres`}
              >
                <IonTextarea
                  className={`ph-input ph-textarea${errors.description ? ' ion-invalid ion-touched' : ''}`}
                  value={values.description}
                  placeholder="Describe lo que observaste y desde cuándo ocurre…"
                  rows={4}
                  maxlength={MAX_DESCRIPTION}
                  autoGrow
                  aria-label="Descripción de la observación"
                  onIonInput={(event) => updateValue('description', String(event.detail.value ?? ''))}
                />
              </Field>

              <Field label="Ubicación" error={errors.location}>
                <IonInput
                  className={`ph-input${errors.location ? ' ion-invalid ion-touched' : ''}`}
                  value={values.location}
                  placeholder="Ej. Zona de parrillas · Etapa 1"
                  maxlength={MAX_LOCATION}
                  autocomplete="off"
                  aria-label="Ubicación de la observación"
                  onIonInput={(event) => updateValue('location', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={locationOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>

              <Field
                label="Fotografías (opcional)"
                error={errors.photos}
                hint={`Hasta ${MAX_PHOTOS} imágenes. Se guardan en este dispositivo como demostración.`}
              >
                <PhotoPicker
                  photos={values.photos}
                  max={MAX_PHOTOS}
                  onChange={(photos) => updateValue('photos', photos)}
                />
              </Field>

              <Field label="Fecha" error={errors.date} hint="Puedes registrar lo observado hoy o en días anteriores.">
                <IonInput
                  className={`ph-input${errors.date ? ' ion-invalid ion-touched' : ''}`}
                  type="date"
                  value={values.date}
                  max={todayKey}
                  aria-label="Fecha de la observación"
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
                      Enviando observación…
                    </>
                  ) : (
                    <>
                      <IonIcon slot="start" icon={paperPlaneOutline} aria-hidden="true" />
                      Enviar observación
                    </>
                  )}
                </IonButton>
                <IonButton
                  type="button"
                  expand="block"
                  fill="outline"
                  onClick={() => router.push('/observations', 'back')}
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
            <h2 className="ph-modal-title">Observación registrada</h2>

            {createdObservation && (
              <>
                <p className="ph-modal-text">
                  Recibimos tu observación y quedó registrada el {formatLongDateSentence(createdObservation.date)}. La
                  administración revisará el caso y actualizará su estado en el historial.
                </p>

                <div className="ph-success-code">{createdObservation.code}</div>

                {API_CONFIG.mode === 'mock' && <div className="ph-alert ph-alert--info">
                  <IonIcon icon={informationCircleOutline} aria-hidden="true" />
                  <span>
                    Modo demostración: la observación se guarda solo en este dispositivo y no se envía a administración.
                  </span>
                </div>}

                <div className="ph-modal-actions">
                  <IonButton type="button" expand="block" onClick={handleGoToObservations}>
                    <IonIcon slot="start" icon={arrowForwardOutline} aria-hidden="true" />
                    Ver historial de observaciones
                  </IonButton>
                  <IonButton type="button" expand="block" fill="outline" onClick={handleCreateAnother}>
                    Registrar otra observación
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

export default ObservationRegister;
