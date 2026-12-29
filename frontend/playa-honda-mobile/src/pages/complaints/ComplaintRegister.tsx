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
import { complaintsService } from '../../services/api/complaints.service';
import { API_CONFIG } from '../../services/api/client';
import type { Complaint, ComplaintCategory } from '../../types/complaint';
import { COMPLAINT_CATEGORY_META, COMPLAINT_CATEGORY_ORDER } from '../../utils/complaints';
import { formatLongDateSentence, getTodayKey } from '../../utils/format';

interface ComplaintFormValues {
  category: ComplaintCategory | '';
  subject: string;
  description: string;
  location: string;
  photos: string[];
  date: string;
}

type ComplaintFormField = keyof ComplaintFormValues;

type ComplaintFormErrors = Partial<Record<ComplaintFormField, string>> & { form?: string };

function createInitialValues(): ComplaintFormValues {
  return {
    category: '',
    subject: '',
    description: '',
    location: '',
    photos: [],
    date: getTodayKey(),
  };
}

const MIN_SUBJECT = 5;
const MAX_SUBJECT = 80;
const MIN_DESCRIPTION = 15;
const MAX_DESCRIPTION = 600;
const MAX_LOCATION = 100;
const MAX_PHOTOS = 3;

const ComplaintRegister: React.FC = () => {
  const router = useIonRouter();
  const { user } = useAuth();

  const [values, setValues] = useState<ComplaintFormValues>(createInitialValues);
  const [errors, setErrors] = useState<ComplaintFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createdComplaint, setCreatedComplaint] = useState<Complaint | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);

  const todayKey = getTodayKey();

  function updateValue<K extends ComplaintFormField>(key: K, value: ComplaintFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }

  const validate = (): ComplaintFormErrors => {
    const next: ComplaintFormErrors = {};
    const subject = values.subject.trim();
    const description = values.description.trim();
    const location = values.location.trim();

    if (!values.category) {
      next.category = 'Selecciona la categoría del reclamo.';
    }

    if (!subject) {
      next.subject = 'Ingresa el asunto del reclamo.';
    } else if (subject.length < MIN_SUBJECT) {
      next.subject = `El asunto debe tener al menos ${MIN_SUBJECT} caracteres.`;
    } else if (subject.length > MAX_SUBJECT) {
      next.subject = `El asunto no puede superar los ${MAX_SUBJECT} caracteres.`;
    }

    if (!description) {
      next.description = 'Describe el problema con detalle.';
    } else if (description.length < MIN_DESCRIPTION) {
      next.description = `La descripción debe tener al menos ${MIN_DESCRIPTION} caracteres.`;
    } else if (description.length > MAX_DESCRIPTION) {
      next.description = `La descripción no puede superar los ${MAX_DESCRIPTION} caracteres.`;
    }

    if (!location) {
      next.location = 'Indica la ubicación o la propiedad relacionada.';
    } else if (location.length < 3) {
      next.location = 'La ubicación debe tener al menos 3 caracteres.';
    } else if (location.length > MAX_LOCATION) {
      next.location = `La ubicación no puede superar los ${MAX_LOCATION} caracteres.`;
    }

    if (values.photos.length > MAX_PHOTOS) {
      next.photos = `Puedes adjuntar hasta ${MAX_PHOTOS} fotografías.`;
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

    if (nextErrors.form || !values.category) {
      return;
    }

    setIsSubmitting(true);
    try {
      const complaint = await complaintsService.createComplaint({
        category: values.category,
        subject: values.subject.trim(),
        description: values.description.trim(),
        location: values.location.trim(),
        photos: values.photos,
        date: values.date,
        propertyNumber: user?.propertyNumber ?? 'PH-128',
      });
      setCreatedComplaint(complaint);
      setSuccessOpen(true);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'No se pudo registrar el reclamo. Inténtalo de nuevo.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAnother = () => {
    setSuccessOpen(false);
    setCreatedComplaint(null);
    setValues(createInitialValues());
    setErrors({});
  };

  const handleGoToComplaints = () => {
    setSuccessOpen(false);
    router.push('/complaints', 'forward', 'replace');
  };

  return (
    <IonPage>
      <PageHeader title="Nuevo reclamo" defaultHref="/complaints" />
      <IonContent>
        <div className="ph-container">
          {API_CONFIG.mode === 'mock' && (<div className="ph-alert ph-alert--info ph-form-demo" role="note">
            <IonIcon icon={informationCircleOutline} aria-hidden="true" />
            <span>
              <strong>Modo demostración.</strong> El reclamo y sus fotografías se guardan solo en este dispositivo y no
              se envían a administración.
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
                  aria-label="Categoría del reclamo"
                  onIonChange={(event) =>
                    updateValue('category', String(event.detail.value ?? '') as ComplaintCategory | '')
                  }
                >
                  {COMPLAINT_CATEGORY_ORDER.map((category) => (
                    <IonSelectOption key={category} value={category}>
                      {COMPLAINT_CATEGORY_META[category].label}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </Field>

              <Field label="Asunto" error={errors.subject} hint={`Máximo ${MAX_SUBJECT} caracteres.`}>
                <IonInput
                  className={`ph-input${errors.subject ? ' ion-invalid ion-touched' : ''}`}
                  value={values.subject}
                  placeholder="Ej. Fuga de agua en el pasillo"
                  maxlength={MAX_SUBJECT}
                  autocomplete="off"
                  aria-label="Asunto del reclamo"
                  onIonInput={(event) => updateValue('subject', String(event.detail.value ?? ''))}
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
                  placeholder="Describe qué ocurrió, desde cuándo y cómo te afecta…"
                  rows={4}
                  maxlength={MAX_DESCRIPTION}
                  autoGrow
                  aria-label="Descripción detallada del reclamo"
                  onIonInput={(event) => updateValue('description', String(event.detail.value ?? ''))}
                />
              </Field>

              <Field label="Ubicación o propiedad relacionada" error={errors.location}>
                <IonInput
                  className={`ph-input${errors.location ? ' ion-invalid ion-touched' : ''}`}
                  value={values.location}
                  placeholder="Ej. Pasaje 4 · Etapa 1 o PH-128"
                  maxlength={MAX_LOCATION}
                  autocomplete="off"
                  aria-label="Ubicación o propiedad relacionada"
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
                      Enviando reclamo…
                    </>
                  ) : (
                    <>
                      <IonIcon slot="start" icon={paperPlaneOutline} aria-hidden="true" />
                      Enviar reclamo
                    </>
                  )}
                </IonButton>
                <IonButton
                  type="button"
                  expand="block"
                  fill="outline"
                  onClick={() => router.push('/complaints', 'back')}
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
            <h2 className="ph-modal-title">Reclamo registrado</h2>

            {createdComplaint && (
              <>
                <p className="ph-modal-text">
                  Recibimos tu reclamo y quedó registrado el {formatLongDateSentence(createdComplaint.date)}. La
                  administración lo revisará y actualizará su estado en el historial.
                </p>

                <div className="ph-success-code">{createdComplaint.code}</div>

                {API_CONFIG.mode === 'mock' && <div className="ph-alert ph-alert--info">
                  <IonIcon icon={informationCircleOutline} aria-hidden="true" />
                  <span>
                    Modo demostración: el reclamo se guarda solo en este dispositivo y no se envía a administración.
                  </span>
                </div>}

                <div className="ph-modal-actions">
                  <IonButton type="button" expand="block" onClick={handleGoToComplaints}>
                    <IonIcon slot="start" icon={arrowForwardOutline} aria-hidden="true" />
                    Ver historial de reclamos
                  </IonButton>
                  <IonButton type="button" expand="block" fill="outline" onClick={handleCreateAnother}>
                    Registrar otro reclamo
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

export default ComplaintRegister;
