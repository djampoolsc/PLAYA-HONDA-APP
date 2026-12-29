import { IonButton, IonIcon, IonPage, IonSpinner, useIonRouter } from '@ionic/react';
import { checkmarkCircleOutline, keyOutline } from 'ionicons/icons';
import { useState, type FormEvent } from 'react';

import PasswordField from '../../components/forms/PasswordField';
import AuthShell from '../../components/layout/AuthShell';
import { authService } from '../../services/api/auth.service';
import { isStrongPassword } from '../../utils/validation';
import './auth.css';

const ResetPassword: React.FC = () => {
  const router = useIonRouter();
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!token) {
      setError('El enlace de recuperación no es válido.');
      return;
    }
    if (!isStrongPassword(password)) {
      setError('La contraseña debe tener al menos 8 caracteres, una letra y un número.');
      return;
    }
    if (password !== confirmation) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setSubmitting(true);
    try {
      await authService.resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restablecer la contraseña.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <IonPage>
      <AuthShell tagline="Protege tu cuenta.">
        <div className="ph-auth-card">
          {success ? (
            <>
              <span className="ph-modal-icon ph-modal-icon--success">
                <IonIcon icon={checkmarkCircleOutline} aria-hidden="true" />
              </span>
              <h1 className="ph-auth-card-title">Contraseña actualizada</h1>
              <p className="ph-auth-card-subtitle">Ya puedes iniciar sesión con tu nueva contraseña.</p>
              <IonButton expand="block" onClick={() => router.navigateRoot('/login')}>
                Iniciar sesión
              </IonButton>
            </>
          ) : (
            <form onSubmit={submit} noValidate>
              <h1 className="ph-auth-card-title">Restablecer contraseña</h1>
              <PasswordField
                label="Nueva contraseña"
                value={password}
                placeholder="Nueva contraseña"
                autocomplete="new-password"
                onValueChange={setPassword}
              />
              <PasswordField
                label="Confirmar contraseña"
                value={confirmation}
                placeholder="Repite la contraseña"
                autocomplete="new-password"
                onValueChange={setConfirmation}
              />
              {error && <div className="ph-alert ph-alert--error" role="alert">{error}</div>}
              <IonButton type="submit" expand="block" disabled={submitting}>
                {submitting ? <IonSpinner name="crescent" /> : <><IonIcon slot="start" icon={keyOutline} />Cambiar contraseña</>}
              </IonButton>
            </form>
          )}
        </div>
      </AuthShell>
    </IonPage>
  );
};

export default ResetPassword;
