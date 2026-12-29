import { IonButton, IonIcon, IonInput, IonModal, IonSpinner } from '@ionic/react';
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  logInOutline,
  mailOutline,
  mailUnreadOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';

import Field from '../../components/forms/Field';
import PasswordField from '../../components/forms/PasswordField';
import AuthShell from '../../components/layout/AuthShell';
import { DEMO_CREDENTIALS, DEMO_STAFF_CREDENTIALS } from '../../data/mock/user';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/api/auth.service';
import { API_CONFIG } from '../../services/api/client';
import { isDni, isEmail, isUsername } from '../../utils/validation';
import './auth.css';

interface LoginErrors {
  identifier?: string;
  password?: string;
  form?: string;
}

const Login: React.FC = () => {
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Recuperar contraseña
  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverError, setRecoverError] = useState<string | undefined>(undefined);
  const [recoverLoading, setRecoverLoading] = useState(false);
  const [recoverSent, setRecoverSent] = useState(false);

  const handleIdentifierChange = (value: string) => {
    setIdentifier(value);
    if (errors.identifier || errors.form) {
      setErrors((prev) => ({ ...prev, identifier: undefined, form: undefined }));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (errors.password || errors.form) {
      setErrors((prev) => ({ ...prev, password: undefined, form: undefined }));
    }
  };

  const validate = (): LoginErrors => {
    const next: LoginErrors = {};
    const trimmedIdentifier = identifier.trim();

    if (!trimmedIdentifier) {
      next.identifier = 'Ingresa tu usuario, correo o DNI.';
    } else if (!isEmail(trimmedIdentifier) && !isDni(trimmedIdentifier) && !isUsername(trimmedIdentifier)) {
      next.identifier = 'Ingresa tu usuario, un correo válido o un DNI de 8 dígitos.';
    }

    if (!password) {
      next.password = 'Ingresa tu contraseña.';
    } else if (password.length < 6) {
      next.password = 'La contraseña debe tener al menos 6 caracteres.';
    }

    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (nextErrors.identifier || nextErrors.password) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ identifier: identifier.trim(), password });
      // Al activarse la sesión, la ruta protegida redirige a /home.
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'No se pudo iniciar sesión. Inténtalo de nuevo.',
      });
      setIsSubmitting(false);
    }
  };

  const openRecover = () => {
    setRecoverEmail(identifier.includes('@') ? identifier.trim() : '');
    setRecoverError(undefined);
    setRecoverSent(false);
    setRecoverLoading(false);
    setRecoverOpen(true);
  };

  const closeRecover = () => {
    setRecoverOpen(false);
  };

  const handleRecover = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = recoverEmail.trim();

    if (!email) {
      setRecoverError('Ingresa tu correo electrónico.');
      return;
    }
    if (!isEmail(email)) {
      setRecoverError('Ingresa un correo electrónico válido.');
      return;
    }

    setRecoverError(undefined);
    setRecoverLoading(true);
    try {
      await authService.requestPasswordReset(email);
      setRecoverSent(true);
    } catch (error) {
      setRecoverError(error instanceof Error ? error.message : 'No se pudo enviar la solicitud. Inténtalo de nuevo.');
    } finally {
      setRecoverLoading(false);
    }
  };

  return (
    <AuthShell tagline="Tu condominio, siempre a mano.">
      <div className="ph-auth-card">
        <h1 className="ph-auth-card-title">Iniciar sesión</h1>
        <p className="ph-auth-card-subtitle">Ingresa con tu usuario, correo o DNI para acceder al portal de propietarios.</p>

        {errors.form && (
          <div className="ph-alert ph-alert--error ph-auth-summary" role="alert">
            <IonIcon icon={alertCircleOutline} aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <Field label="Usuario, correo o DNI" error={errors.identifier}>
            <IonInput
              className={`ph-input${errors.identifier ? ' ion-invalid ion-touched' : ''}`}
              value={identifier}
              placeholder="usuario o ejemplo@correo.com"
              autocomplete="username"
              aria-label="Usuario, correo o DNI"
              onIonInput={(event) => handleIdentifierChange(String(event.detail.value ?? ''))}
            >
              <IonIcon slot="start" icon={mailOutline} aria-hidden="true" className="ph-input-icon" />
            </IonInput>
          </Field>

          <PasswordField
            label="Contraseña"
            value={password}
            placeholder="Tu contraseña"
            autocomplete="current-password"
            error={errors.password}
            onValueChange={handlePasswordChange}
          />

          <div className="ph-auth-row-end">
            <button type="button" className="ph-link-button" onClick={openRecover}>
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <IonButton type="submit" expand="block" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <IonSpinner name="crescent" className="ph-btn-spinner" />
                Ingresando…
              </>
            ) : (
              <>
                <IonIcon slot="start" icon={logInOutline} aria-hidden="true" />
                Iniciar sesión
              </>
            )}
          </IonButton>
        </form>

        {API_CONFIG.mode === 'mock' && (
          <p className="ph-auth-demo">
            Propietario: <strong>{DEMO_CREDENTIALS.identifier}</strong> / <strong>{DEMO_CREDENTIALS.password}</strong>
            <br />
            Personal: <strong>{DEMO_STAFF_CREDENTIALS.identifier}</strong> /{' '}
            <strong>{DEMO_STAFF_CREDENTIALS.password}</strong>
          </p>
        )}

        <p className="ph-auth-footer">
          ¿Aún no tienes cuenta? <Link to="/register">Crear cuenta</Link>
        </p>
      </div>

      <IonModal isOpen={recoverOpen} onDidDismiss={closeRecover} className="ph-glass-modal" mode="md">
        <div className="ph-modal-card">
          {recoverSent ? (
            <>
              <span className="ph-modal-icon ph-modal-icon--success">
                <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
              </span>
              <h2 className="ph-modal-title">Revisa tu correo</h2>
              <p className="ph-modal-text">
                Si <strong>{recoverEmail.trim()}</strong> está registrado, recibirás un enlace para restablecer tu
                contraseña.
              </p>
              <div className="ph-alert ph-alert--info">
                <IonIcon icon={alertCircleOutline} aria-hidden="true" />
                <span>Demostración: no se envía ningún correo real hasta conectar el backend.</span>
              </div>
              <div className="ph-modal-actions">
                <IonButton type="button" expand="block" onClick={closeRecover}>
                  Volver a iniciar sesión
                </IonButton>
              </div>
            </>
          ) : (
            <>
              <span className="ph-modal-icon">
                <IonIcon icon={mailUnreadOutline} aria-hidden="true" />
              </span>
              <h2 className="ph-modal-title">Recuperar contraseña</h2>
              <p className="ph-modal-text">
                Ingresa tu correo electrónico y te enviaremos las instrucciones para restablecer tu contraseña.
              </p>
              <form onSubmit={handleRecover} noValidate>
                <Field label="Correo electrónico" error={recoverError}>
                  <IonInput
                    className={`ph-input${recoverError ? ' ion-invalid ion-touched' : ''}`}
                    type="email"
                    value={recoverEmail}
                    placeholder="ejemplo@correo.com"
                    autocomplete="email"
                    inputmode="email"
                    aria-label="Correo electrónico"
                    onIonInput={(event) => {
                      setRecoverEmail(String(event.detail.value ?? ''));
                      if (recoverError) {
                        setRecoverError(undefined);
                      }
                    }}
                  >
                    <IonIcon slot="start" icon={mailOutline} aria-hidden="true" className="ph-input-icon" />
                  </IonInput>
                </Field>
                <div className="ph-modal-actions">
                  <IonButton type="submit" expand="block" disabled={recoverLoading}>
                    {recoverLoading ? (
                      <>
                        <IonSpinner name="crescent" className="ph-btn-spinner" />
                        Enviando…
                      </>
                    ) : (
                      'Enviar instrucciones'
                    )}
                  </IonButton>
                  <IonButton
                    type="button"
                    expand="block"
                    fill="outline"
                    disabled={recoverLoading}
                    onClick={closeRecover}
                  >
                    Cancelar
                  </IonButton>
                </div>
              </form>
            </>
          )}
        </div>
      </IonModal>
    </AuthShell>
  );
};

export default Login;
