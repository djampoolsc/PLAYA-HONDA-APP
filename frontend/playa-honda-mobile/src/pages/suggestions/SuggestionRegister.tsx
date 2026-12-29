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
  checkmarkCircleOutline,
  createOutline,
  informationCircleOutline,
  paperPlaneOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import type { FormEvent } from 'react';

import Field from '../../components/forms/Field';
import PhotoPicker from '../../components/forms/PhotoPicker';
import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { suggestionsService } from '../../services/api/suggestions.service';
import { API_CONFIG } from '../../services/api/client';
import type { Suggestion, SuggestionCategory } from '../../types/suggestion';
import { formatLongDateSentence, getTodayKey } from '../../utils/format';
import { SUGGESTION_CATEGORY_META, SUGGESTION_CATEGORY_ORDER } from '../../utils/suggestions';

interface SuggestionFormValues {
  subject: string;
  category: SuggestionCategory | '';
  description: string;
  image: string;
}

type SuggestionFormField = keyof SuggestionFormValues;

type SuggestionFormErrors = Partial<Record<SuggestionFormField, string>> & { form?: string };

const INITIAL_VALUES: SuggestionFormValues = {
  subject: '',
  category: '',
  description: '',
  image: '',
};

const MIN_SUBJECT = 5;
const MAX_SUBJECT = 80;
const MIN_DESCRIPTION = 15;
const MAX_DESCRIPTION = 600;

const SuggestionRegister: React.FC = () => {
  const router = useIonRouter();
  const { user } = useAuth();

  const [values, setValues] = useState<SuggestionFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<SuggestionFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createdSuggestion, setCreatedSuggestion] = useState<Suggestion | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);

  function updateValue<K extends SuggestionFormField>(key: K, value: SuggestionFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }

  const validate = (): SuggestionFormErrors => {
    const next: SuggestionFormErrors = {};
    const subject = values.subject.trim();
    const description = values.description.trim();

    if (!subject) {
      next.subject = 'Ingresa un asunto para la recomendación.';
    } else if (subject.length < MIN_SUBJECT) {
      next.subject = `El asunto debe tener al menos ${MIN_SUBJECT} caracteres.`;
    } else if (subject.length > MAX_SUBJECT) {
      next.subject = `El asunto no puede superar los ${MAX_SUBJECT} caracteres.`;
    }

    if (!values.category) {
      next.category = 'Selecciona la categoría de la recomendación.';
    }

    if (!description) {
      next.description = 'Describe tu recomendación con detalle.';
    } else if (description.length < MIN_DESCRIPTION) {
      next.description = `La descripción debe tener al menos ${MIN_DESCRIPTION} caracteres.`;
    } else if (description.length > MAX_DESCRIPTION) {
      next.description = `La descripción no puede superar los ${MAX_DESCRIPTION} caracteres.`;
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
      const suggestion = await suggestionsService.createSuggestion({
        subject: values.subject.trim(),
        category: values.category,
        description: values.description.trim(),
        ...(values.image ? { image: values.image } : {}),
        date: getTodayKey(),
        propertyNumber: user?.propertyNumber ?? 'PH-128',
      });
      setCreatedSuggestion(suggestion);
      setSuccessOpen(true);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'No se pudo enviar la recomendación. Inténtalo de nuevo.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAnother = () => {
    setSuccessOpen(false);
    setCreatedSuggestion(null);
    setValues(INITIAL_VALUES);
    setErrors({});
  };

  const handleGoToSuggestions = () => {
    setSuccessOpen(false);
    router.push('/suggestions', 'forward', 'replace');
  };

  return (
    <IonPage>
      <PageHeader title="Nueva recomendación" defaultHref="/suggestions" />
      <IonContent>
        <div className="ph-container">
          {API_CONFIG.mode === 'mock' && (<div className="ph-alert ph-alert--info ph-form-demo" role="note">
            <IonIcon icon={informationCircleOutline} aria-hidden="true" />
            <span>
              <strong>Modo demostración.</strong> La recomendación y su imagen se guardan solo en este dispositivo y no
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
              <Field label="Asunto" error={errors.subject} hint={`Máximo ${MAX_SUBJECT} caracteres.`}>
                <IonInput
                  className={`ph-input${errors.subject ? ' ion-invalid ion-touched' : ''}`}
                  value={values.subject}
                  placeholder="Ej. Bicicletero techado en la zona norte"
                  maxlength={MAX_SUBJECT}
                  autocomplete="off"
                  aria-label="Asunto de la recomendación"
                  onIonInput={(event) => updateValue('subject', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={createOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>

              <Field label="Categoría" error={errors.category}>
                <IonSelect
                  className={errors.category ? 'ion-invalid ion-touched' : ''}
                  value={values.category}
                  placeholder="Selecciona una categoría"
                  interface="popover"
                  aria-label="Categoría de la recomendación"
                  onIonChange={(event) =>
                    updateValue('category', String(event.detail.value ?? '') as SuggestionCategory | '')
                  }
                >
                  {SUGGESTION_CATEGORY_ORDER.map((category) => (
                    <IonSelectOption key={category} value={category}>
                      {SUGGESTION_CATEGORY_META[category].label}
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
                  placeholder="Cuenta tu idea y cómo ayudaría a mejorar el condominio…"
                  rows={4}
                  maxlength={MAX_DESCRIPTION}
                  autoGrow
                  aria-label="Descripción de la recomendación"
                  onIonInput={(event) => updateValue('description', String(event.detail.value ?? ''))}
                />
              </Field>

              <Field label="Imagen (opcional)" hint="Una sola imagen. Se guarda en este dispositivo como demostración.">
                <PhotoPicker
                  photos={values.image ? [values.image] : []}
                  max={1}
                  onChange={(photos) => updateValue('image', photos[0] ?? '')}
                />
              </Field>

              <div className="ph-form-actions">
                <IonButton type="submit" expand="block" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <IonSpinner name="crescent" className="ph-btn-spinner" />
                      Enviando recomendación…
                    </>
                  ) : (
                    <>
                      <IonIcon slot="start" icon={paperPlaneOutline} aria-hidden="true" />
                      Enviar recomendación
                    </>
                  )}
                </IonButton>
                <IonButton
                  type="button"
                  expand="block"
                  fill="outline"
                  onClick={() => router.push('/suggestions', 'back')}
                >
                  Cancelar
                </IonButton>
              </div>
            </form>
          </div>
        </div>

        {/* Confirmación de envío */}
        <IonModal isOpen={successOpen} onDidDismiss={() => setSuccessOpen(false)} className="ph-glass-modal" mode="md">
          <div className="ph-modal-card ph-success-modal">
            <span className="ph-modal-icon ph-modal-icon--success">
              <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
            </span>
            <h2 className="ph-modal-title">Recomendación enviada</h2>

            {createdSuggestion && (
              <>
                <p className="ph-modal-text">
                  Tu recomendación fue enviada a la administración el {formatLongDateSentence(createdSuggestion.date)}.
                  La administración la revisará y actualizará su estado en el historial.
                </p>

                <div className="ph-success-code">{createdSuggestion.code}</div>

                {API_CONFIG.mode === 'mock' && <div className="ph-alert ph-alert--info">
                  <IonIcon icon={informationCircleOutline} aria-hidden="true" />
                  <span>
                    Modo demostración: la recomendación se guarda solo en este dispositivo y no se envía a
                    administración.
                  </span>
                </div>}

                <div className="ph-modal-actions">
                  <IonButton type="button" expand="block" onClick={handleGoToSuggestions}>
                    <IonIcon slot="start" icon={arrowForwardOutline} aria-hidden="true" />
                    Ver mis recomendaciones
                  </IonButton>
                  <IonButton type="button" expand="block" fill="outline" onClick={handleCreateAnother}>
                    Enviar otra recomendación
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

export default SuggestionRegister;
