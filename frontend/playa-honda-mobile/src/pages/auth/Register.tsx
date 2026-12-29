import {
  IonButton,
  IonCheckbox,
  IonIcon,
  IonInput,
  IonModal,
  IonSpinner,
  useIonRouter,
  useIonToast,
} from '@ionic/react';
import {
  alertCircleOutline,
  businessOutline,
  callOutline,
  cardOutline,
  mailOutline,
  personAddOutline,
  personOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';

import Field from '../../components/forms/Field';
import PasswordField from '../../components/forms/PasswordField';
import AuthShell from '../../components/layout/AuthShell';
import { useAuth } from '../../hooks/useAuth';
import { isDni, isEmail, isPhone, isPropertyNumber, isStrongPassword } from '../../utils/validation';
import './auth.css';

interface RegisterFormValues {
  firstName: string;
  lastName: string;
  dni: string;
  propertyNumber: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}

type RegisterField = keyof RegisterFormValues;

type RegisterErrors = Partial<Record<RegisterField, string>> & { form?: string };

const INITIAL_VALUES: RegisterFormValues = {
  firstName: '',
  lastName: '',
  dni: '',
  propertyNumber: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  acceptedTerms: false,
};

const PASSWORD_HINT = 'Mínimo 8 caracteres, con al menos una letra y un número.';

const Register: React.FC = () => {
  const { register } = useAuth();
  const [presentToast] = useIonToast();
  const router = useIonRouter();

  const [values, setValues] = useState<RegisterFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  function updateValue<K extends RegisterField>(key: K, value: RegisterFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }

  const validate = (): RegisterErrors => {
    const next: RegisterErrors = {};
    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    const dni = values.dni.trim();
    const propertyNumber = values.propertyNumber.trim();
    const email = values.email.trim();
    const phone = values.phone.trim();

    if (!firstName) {
      next.firstName = 'Ingresa tus nombres.';
    } else if (firstName.length < 2) {
      next.firstName = 'El nombre debe tener al menos 2 caracteres.';
    }

    if (!lastName) {
      next.lastName = 'Ingresa tus apellidos.';
    } else if (lastName.length < 2) {
      next.lastName = 'El apellido debe tener al menos 2 caracteres.';
    }

    if (!dni) {
      next.dni = 'Ingresa tu DNI.';
    } else if (!isDni(dni)) {
      next.dni = 'El DNI debe tener 8 dígitos.';
    }

    if (!propertyNumber) {
      next.propertyNumber = 'Ingresa el número de tu propiedad o lote.';
    } else if (!isPropertyNumber(propertyNumber)) {
      next.propertyNumber = 'Ingresa un número válido, por ejemplo PH-128 o Lote 12.';
    }

    if (!email) {
      next.email = 'Ingresa tu correo electrónico.';
    } else if (!isEmail(email)) {
      next.email = 'Ingresa un correo electrónico válido.';
    }

    if (!phone) {
      next.phone = 'Ingresa tu número de teléfono.';
    } else if (!isPhone(phone)) {
      next.phone = 'Ingresa un teléfono válido de 7 a 15 dígitos.';
    }

    if (!values.password) {
      next.password = 'Crea una contraseña.';
    } else if (!isStrongPassword(values.password)) {
      next.password = PASSWORD_HINT;
    }

    if (!values.confirmPassword) {
      next.confirmPassword = 'Confirma tu contraseña.';
    } else if (values.confirmPassword !== values.password) {
      next.confirmPassword = 'Las contraseñas no coinciden.';
    }

    if (!values.acceptedTerms) {
      next.acceptedTerms = 'Debes aceptar los términos y condiciones para crear tu cuenta.';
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

    setIsSubmitting(true);
    try {
      await register({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        dni: values.dni.trim(),
        propertyNumber: values.propertyNumber.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        password: values.password,
      });
      // La cuenta permanece pendiente hasta que administración la aprueba.
      await presentToast({
        message: 'Solicitud enviada. Debe ser aprobada por administración.',
        duration: 2600,
        position: 'top',
        cssClass: 'ph-toast',
      });
      router.navigateRoot('/login');
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'No se pudo crear la cuenta. Inténtalo de nuevo.',
      });
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell tagline="Únete al portal de propietarios." logoSize={88}>
      <div className="ph-auth-card">
        <h1 className="ph-auth-card-title">Crear cuenta</h1>
        <p className="ph-auth-card-subtitle">Registra tus datos como propietario del condominio.</p>

        {errors.form && (
          <div className="ph-alert ph-alert--error ph-auth-summary" role="alert">
            <IonIcon icon={alertCircleOutline} aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="ph-form-grid">
            <Field label="Nombres" error={errors.firstName}>
              <IonInput
                className={`ph-input${errors.firstName ? ' ion-invalid ion-touched' : ''}`}
                value={values.firstName}
                placeholder="Ej. Carlos"
                autocomplete="given-name"
                aria-label="Nombres"
                onIonInput={(event) => updateValue('firstName', String(event.detail.value ?? ''))}
              >
                <IonIcon slot="start" icon={personOutline} aria-hidden="true" className="ph-input-icon" />
              </IonInput>
            </Field>

            <Field label="Apellidos" error={errors.lastName}>
              <IonInput
                className={`ph-input${errors.lastName ? ' ion-invalid ion-touched' : ''}`}
                value={values.lastName}
                placeholder="Ej. Mendoza Ríos"
                autocomplete="family-name"
                aria-label="Apellidos"
                onIonInput={(event) => updateValue('lastName', String(event.detail.value ?? ''))}
              >
                <IonIcon slot="start" icon={personOutline} aria-hidden="true" className="ph-input-icon" />
              </IonInput>
            </Field>

            <Field label="DNI" error={errors.dni}>
              <IonInput
                className={`ph-input${errors.dni ? ' ion-invalid ion-touched' : ''}`}
                value={values.dni}
                placeholder="8 dígitos"
                inputmode="numeric"
                maxlength={8}
                autocomplete="off"
                aria-label="DNI"
                onIonInput={(event) => updateValue('dni', String(event.detail.value ?? ''))}
              >
                <IonIcon slot="start" icon={cardOutline} aria-hidden="true" className="ph-input-icon" />
              </IonInput>
            </Field>

            <Field label="Número de propiedad o lote" error={errors.propertyNumber}>
              <IonInput
                className={`ph-input${errors.propertyNumber ? ' ion-invalid ion-touched' : ''}`}
                value={values.propertyNumber}
                placeholder="Ej. PH-128"
                autocomplete="off"
                aria-label="Número de propiedad o lote"
                onIonInput={(event) => updateValue('propertyNumber', String(event.detail.value ?? ''))}
              >
                <IonIcon slot="start" icon={businessOutline} aria-hidden="true" className="ph-input-icon" />
              </IonInput>
            </Field>

            <div className="ph-span-2">
              <Field label="Correo electrónico" error={errors.email}>
                <IonInput
                  className={`ph-input${errors.email ? ' ion-invalid ion-touched' : ''}`}
                  type="email"
                  value={values.email}
                  placeholder="ejemplo@correo.com"
                  autocomplete="email"
                  inputmode="email"
                  aria-label="Correo electrónico"
                  onIonInput={(event) => updateValue('email', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={mailOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>
            </div>

            <div className="ph-span-2">
              <Field label="Teléfono" error={errors.phone}>
                <IonInput
                  className={`ph-input${errors.phone ? ' ion-invalid ion-touched' : ''}`}
                  type="tel"
                  value={values.phone}
                  placeholder="+51 987 654 321"
                  autocomplete="tel"
                  inputmode="tel"
                  aria-label="Teléfono"
                  onIonInput={(event) => updateValue('phone', String(event.detail.value ?? ''))}
                >
                  <IonIcon slot="start" icon={callOutline} aria-hidden="true" className="ph-input-icon" />
                </IonInput>
              </Field>
            </div>

            <PasswordField
              label="Contraseña"
              value={values.password}
              placeholder="Crea una contraseña"
              autocomplete="new-password"
              error={errors.password}
              hint={PASSWORD_HINT}
              onValueChange={(value) => updateValue('password', value)}
            />

            <PasswordField
              label="Confirmar contraseña"
              value={values.confirmPassword}
              placeholder="Repite tu contraseña"
              autocomplete="new-password"
              error={errors.confirmPassword}
              onValueChange={(value) => updateValue('confirmPassword', value)}
            />
          </div>

          <div className="ph-terms">
            <IonCheckbox
              className={errors.acceptedTerms ? 'ion-invalid ion-touched' : ''}
              checked={values.acceptedTerms}
              aria-label="Acepto los términos y condiciones"
              onIonChange={(event) => updateValue('acceptedTerms', event.detail.checked)}
            />
            <span className="ph-terms-text">
              Acepto los{' '}
              <button type="button" className="ph-link-button" onClick={() => setTermsOpen(true)}>
                términos y condiciones
              </button>{' '}
              del condominio.
            </span>
          </div>
          {errors.acceptedTerms && (
            <span className="ph-field-error ph-terms-error" role="alert">
              {errors.acceptedTerms}
            </span>
          )}

          <IonButton type="submit" expand="block" disabled={isSubmitting} className="ph-terms-submit">
            {isSubmitting ? (
              <>
                <IonSpinner name="crescent" className="ph-btn-spinner" />
                Creando cuenta…
              </>
            ) : (
              <>
                <IonIcon slot="start" icon={personAddOutline} aria-hidden="true" />
                Crear cuenta
              </>
            )}
          </IonButton>
        </form>

        <p className="ph-auth-footer">
          ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </div>

      <IonModal isOpen={termsOpen} onDidDismiss={() => setTermsOpen(false)} className="ph-glass-modal" mode="md">
        <div className="ph-modal-card ph-terms-modal">
          <span className="ph-modal-icon">
            <IonIcon icon={cardOutline} aria-hidden="true" />
          </span>
          <h2 className="ph-modal-title">Términos y condiciones</h2>
          <div className="ph-terms-body">
            <p>
              <strong>Documento de demostración.</strong> Este texto es una referencia para el prototipo. Los términos
              definitivos serán publicados por la administración de Playa La Honda.
            </p>
            <h3>1. Uso del portal</h3>
            <p>
              El portal de propietarios permite consultar recibos, servicios, noticias y registrar invitados, reclamos,
              observaciones, recomendaciones e incidencias del condominio.
            </p>
            <h3>2. Datos del propietario</h3>
            <p>
              El usuario se compromete a registrar datos verdaderos y a mantener actualizada su información de contacto.
              La administración puede verificar la titularidad de la propiedad o lote.
            </p>
            <h3>3. Confidencialidad</h3>
            <p>
              Las credenciales de acceso son personales. El propietario es responsable del uso de su cuenta y debe
              informar cualquier acceso no autorizado.
            </p>
            <h3>4. Invitados y visitas</h3>
            <p>
              El propietario es responsable de las personas que registra como invitadas y de que cumplan las normas de
              convivencia del condominio.
            </p>
            <h3>5. Comunicaciones</h3>
            <p>
              Los comunicados enviados por la administración a través del portal se consideran válidos para informar
              sobre temas del condominio.
            </p>
          </div>
          <div className="ph-modal-actions">
            <IonButton type="button" expand="block" onClick={() => setTermsOpen(false)}>
              Entendido
            </IonButton>
          </div>
        </div>
      </IonModal>
    </AuthShell>
  );
};

export default Register;
