import {
  IonButton,
  IonContent,
  IonIcon,
  IonModal,
  IonPage,
  IonSpinner,
  useIonRouter,
} from '@ionic/react';
import {
  businessOutline,
  callOutline,
  cardOutline,
  chevronForwardOutline,
  eyeOffOutline,
  eyeOutline,
  downloadOutline,
  helpCircleOutline,
  logOutOutline,
  trashOutline,
  mailOutline,
} from 'ionicons/icons';

import Avatar from '../../components/common/Avatar';
import PageHeader from '../../components/layout/PageHeader';
import PasswordField from '../../components/forms/PasswordField';
import { useAuth } from '../../hooks/useAuth';
import { authService, type AuthSessionDto } from '../../services/api/auth.service';
import { useEffect, useState } from 'react';
import { isReadingStaff } from '../../utils/access';
import { getFullName } from '../../utils/format';
import './Profile.css';

const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const router = useIonRouter();
  const [showSensitive, setShowSensitive] = useState(false);
  const [sessions, setSessions] = useState<AuthSessionDto[]>([]);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    authService
      .getSessions()
      .then(setSessions)
      .catch((error: unknown) =>
        setSessionsError(error instanceof Error ? error.message : 'No se pudieron cargar las sesiones.')
      );
  }, []);

  if (!user) {
    return null;
  }

  const fullName = getFullName(user);
  const staffMode = isReadingStaff(user);

  const handleLogout = async () => {
    await logout();
    router.navigateRoot('/login');
  };

  const maskEmail = (value: string): string => {
    const [name, domain] = value.split('@');
    return name && domain ? `${name.slice(0, 2)}***@${domain}` : '***';
  };

  const revokeSession = async (sessionId: string) => {
    await authService.revokeSession(sessionId);
    setSessions((current) => current.filter((session) => session.id !== sessionId));
  };

  const revokeAll = async () => {
    await authService.revokeAllSessions();
    setSessions([]);
    await logout();
    router.navigateRoot('/login');
  };

  const exportData = async () => {
    setExportError(null);
    try {
      const data = await authService.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `playa-honda-datos-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'No se pudieron exportar los datos.');
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await authService.deleteAccount(deletePassword);
      await logout();
      router.navigateRoot('/login');
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'No se pudo eliminar la cuenta.');
    } finally {
      setDeleting(false);
    }
  };
  const maskPhone = (value: string): string =>
    value.length > 4 ? `${value.slice(0, 2)}***${value.slice(-2)}` : '***';
  const maskDni = (value: string): string =>
    value.length > 4 ? `${value.slice(0, 2)}***${value.slice(-2)}` : '***';

  return (
    <IonPage>
      <PageHeader title="Mi perfil" back={false} />

      <IonContent>
        <div className="ph-container">
          <section className="ph-card ph-profile-card">
            <Avatar name={fullName} src={user.avatarUrl} size={68} />
            <h1 className="ph-profile-name">{fullName}</h1>
            <span className="ph-badge ph-badge--teal">
              {staffMode ? 'Personal de lecturas' : `Propietario · ${user.propertyNumber}`}
            </span>
          </section>

          {!staffMode && (
            <div className="ph-section">
              <button
                type="button"
                className="ph-card ph-card--interactive ph-profile-link"
                onClick={() => router.push('/property', 'forward', 'push')}
              >
                <span className="ph-icon-tile ph-icon-tile--navy">
                  <IonIcon icon={businessOutline} aria-hidden="true" />
                </span>
                <span className="ph-profile-link-text">
                  <span className="ph-profile-link-title">Mi propiedad</span>
                  <span className="ph-profile-link-subtitle">Datos de tu lote, área y estado</span>
                </span>
                <IonIcon className="ph-profile-link-arrow" icon={chevronForwardOutline} aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="ph-section">
            <IonButton expand="block" fill="outline" color="danger" onClick={() => setDeleteOpen(true)}>
              <IonIcon slot="start" icon={trashOutline} />
              Eliminar cuenta
            </IonButton>
          </div>

          <div className="ph-section">
            <IonButton expand="block" fill="outline" onClick={() => void exportData()}>
              <IonIcon slot="start" icon={downloadOutline} />
              Exportar mis datos
            </IonButton>
            {exportError && <div className="ph-alert ph-alert--error">{exportError}</div>}
          </div>

          <div className="ph-section">
            <button
              type="button"
              className="ph-card ph-card--interactive ph-profile-link"
              onClick={() => router.push('/help', 'forward', 'push')}
            >
              <span className="ph-icon-tile ph-icon-tile--navy">
                <IonIcon icon={helpCircleOutline} aria-hidden="true" />
              </span>
              <span className="ph-profile-link-text">
                <span className="ph-profile-link-title">Centro de ayuda</span>
                <span className="ph-profile-link-subtitle">Contacto, horarios y preferencias</span>
              </span>
              <IonIcon className="ph-profile-link-arrow" icon={chevronForwardOutline} aria-hidden="true" />
            </button>
          </div>

          <section className="ph-section">
            <h2 className="ph-section-title" style={{ marginBottom: 10 }}>
              Sesiones activas
            </h2>
            <div className="ph-card ph-profile-list">
              {sessionsError && <div className="ph-alert ph-alert--error">{sessionsError}</div>}
              {sessions.map((session) => (
                <div className="ph-profile-row" key={session.id}>
                  <div>
                    <span className="ph-profile-label">
                      {session.current ? 'Este dispositivo' : session.device}
                    </span>
                    <span className="ph-profile-value">
                      {session.ipAddress ?? 'IP no disponible'} · {' '}
                      {new Date(session.lastUsedAt ?? session.createdAt).toLocaleString('es-PE')}
                    </span>
                  </div>
                  {!session.current && (
                    <IonButton
                      fill="outline"
                      color="danger"
                      onClick={() => void revokeSession(session.id)}
                    >
                      Cerrar
                    </IonButton>
                  )}
                </div>
              ))}
            </div>
            {sessions.length > 1 && (
              <IonButton expand="block" fill="outline" color="danger" onClick={() => void revokeAll()}>
                Cerrar todas las sesiones
              </IonButton>
            )}
          </section>

          <section className="ph-section">
            <h2 className="ph-section-title" style={{ marginBottom: 10 }}>
              Datos de contacto
            </h2>
            <div className="ph-card ph-profile-list">
              <div className="ph-profile-row">
                <span className="ph-icon-tile ph-icon-tile--navy">
                  <IonIcon icon={mailOutline} aria-hidden="true" />
                </span>
                <div>
                  <span className="ph-profile-label">Correo electrónico</span>
                  <span className="ph-profile-value">
                    {showSensitive ? user.email : maskEmail(user.email)}
                  </span>
                </div>
              </div>
              <div className="ph-profile-row">
                <span className="ph-icon-tile ph-icon-tile--navy">
                  <IonIcon icon={callOutline} aria-hidden="true" />
                </span>
                <div>
                  <span className="ph-profile-label">Teléfono</span>
                  <span className="ph-profile-value">
                    {showSensitive ? user.phone : maskPhone(user.phone)}
                  </span>
                </div>
              </div>
              <div className="ph-profile-row">
                <span className="ph-icon-tile ph-icon-tile--navy">
                  <IonIcon icon={cardOutline} aria-hidden="true" />
                </span>
                <div>
                  <span className="ph-profile-label">DNI</span>
                  <span className="ph-profile-value">
                    {showSensitive ? user.dni : maskDni(user.dni)}
                  </span>
                </div>
              </div>
              {!staffMode && (
                <div className="ph-profile-row">
                  <span className="ph-icon-tile ph-icon-tile--navy">
                    <IonIcon icon={businessOutline} aria-hidden="true" />
                  </span>
                  <div>
                    <span className="ph-profile-label">Propiedad</span>
                    <span className="ph-profile-value">{user.propertyNumber}</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          <div className="ph-section">
            <IonButton expand="block" fill="outline" onClick={() => setShowSensitive((value) => !value)}>
              <IonIcon slot="start" icon={showSensitive ? eyeOffOutline : eyeOutline} />
              {showSensitive ? 'Ocultar datos sensibles' : 'Mostrar datos sensibles'}
            </IonButton>
          </div>

          <div className="ph-section">
            <IonButton expand="block" fill="outline" color="danger" onClick={handleLogout}>
              <IonIcon slot="start" icon={logOutOutline} aria-hidden="true" />
              Cerrar sesión
            </IonButton>
          </div>
        </div>
      </IonContent>

      <IonModal isOpen={deleteOpen} onDidDismiss={() => setDeleteOpen(false)}>
        <div className="ph-modal-card">
          <h2 className="ph-modal-title">Eliminar cuenta</h2>
          <p className="ph-modal-text">
            Se anonimizarán tus datos personales y se cerrarán todas las sesiones.
          </p>
          <PasswordField
            label="Contraseña"
            value={deletePassword}
            placeholder="Tu contraseña"
            autocomplete="current-password"
            onValueChange={setDeletePassword}
          />
          {deleteError && <div className="ph-alert ph-alert--error">{deleteError}</div>}
          <IonButton expand="block" color="danger" disabled={deleting} onClick={() => void deleteAccount()}>
            {deleting ? <IonSpinner /> : 'Eliminar definitivamente'}
          </IonButton>
          <IonButton expand="block" fill="outline" onClick={() => setDeleteOpen(false)}>
            Cancelar
          </IonButton>
        </div>
      </IonModal>
    </IonPage>
  );
};

export default Profile;
