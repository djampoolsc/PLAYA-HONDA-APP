import { IonButton, IonContent, IonIcon, IonPage, IonToggle } from '@ionic/react';
import {
  callOutline,
  chatbubblesOutline,
  informationCircleOutline,
  mailOutline,
  notificationsOutline,
  shieldCheckmarkOutline,
  timeOutline,
} from 'ionicons/icons';
import { useState } from 'react';

import PageHeader from '../../components/layout/PageHeader';
import './Profile.css';

const PREFERENCE_KEY = 'playa-honda.notification-preferences';
const PRIVACY_URL = (import.meta.env.VITE_PRIVACY_URL as string | undefined)?.trim() ?? '';

interface Preferences {
  cases: boolean;
  visitors: boolean;
  news: boolean;
}

function readPreferences(): Preferences {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFERENCE_KEY) ?? '{}') as Partial<Preferences>;
    return {
      cases: parsed.cases ?? true,
      visitors: parsed.visitors ?? true,
      news: parsed.news ?? true,
    };
  } catch {
    return { cases: true, visitors: true, news: true };
  }
}

const Help: React.FC = () => {
  const [preferences, setPreferences] = useState<Preferences>(readPreferences);

  const updatePreference = (key: keyof Preferences, value: boolean) => {
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    localStorage.setItem(PREFERENCE_KEY, JSON.stringify(next));
  };

  return (
    <IonPage>
      <PageHeader title="Centro de ayuda" defaultHref="/profile" />
      <IonContent>
        <div className="ph-container">
          <section className="ph-card ph-profile-card">
            <IonIcon icon={informationCircleOutline} style={{ fontSize: 36 }} />
            <h1 className="ph-profile-name">¿Cómo podemos ayudarte?</h1>
            <p className="ph-profile-link-subtitle">
              Contacta a administración o seguridad según tu necesidad.
            </p>
          </section>

          <section className="ph-section">
            <h2 className="ph-section-title">Contacto directo</h2>
            <div className="ph-card ph-profile-list">
              <a className="ph-profile-row" href="https://wa.me/51946064644" target="_blank" rel="noreferrer">
                <IonIcon icon={chatbubblesOutline} />
                <div>
                  <span className="ph-profile-label">Administración por WhatsApp</span>
                  <span className="ph-profile-value">+51 946 064 644</span>
                </div>
              </a>
              <a className="ph-profile-row" href="tel:+51981350646">
                <IonIcon icon={shieldCheckmarkOutline} />
                <div>
                  <span className="ph-profile-label">Seguridad 24 h · Garita 1</span>
                  <span className="ph-profile-value">+51 981 350 646</span>
                </div>
              </a>
              <a className="ph-profile-row" href="tel:+51981448647">
                <IonIcon icon={callOutline} />
                <div>
                  <span className="ph-profile-label">Asistente</span>
                  <span className="ph-profile-value">+51 981 448 647</span>
                </div>
              </a>
              <a className="ph-profile-row" href="mailto:clubplayahonda@gmail.com">
                <IonIcon icon={mailOutline} />
                <div>
                  <span className="ph-profile-label">Correo institucional</span>
                  <span className="ph-profile-value">clubplayahonda@gmail.com</span>
                </div>
              </a>
            </div>
          </section>

          <section className="ph-section">
            <h2 className="ph-section-title">Horarios de atención</h2>
            <div className="ph-card ph-profile-list">
              <div className="ph-profile-row">
                <IonIcon icon={timeOutline} />
                <div>
                  <span className="ph-profile-label">Administración</span>
                  <span className="ph-profile-value">Lunes a viernes · 09:00 a 17:00</span>
                </div>
              </div>
              <div className="ph-profile-row">
                <IonIcon icon={timeOutline} />
                <div>
                  <span className="ph-profile-label">Administración sábados</span>
                  <span className="ph-profile-value">09:00 a 13:00</span>
                </div>
              </div>
              <div className="ph-profile-row">
                <IonIcon icon={shieldCheckmarkOutline} />
                <div>
                  <span className="ph-profile-label">Seguridad</span>
                  <span className="ph-profile-value">Disponible las 24 horas</span>
                </div>
              </div>
            </div>
          </section>

          <section className="ph-section">
            <h2 className="ph-section-title">Preferencias de notificación</h2>
            <div className="ph-card ph-profile-list">
              <div className="ph-profile-row">
                <IonIcon icon={notificationsOutline} />
                <div>
                  <span className="ph-profile-label">Reclamos e incidencias</span>
                  <span className="ph-profile-value">Cambios de estado y respuestas</span>
                </div>
                <IonToggle
                  checked={preferences.cases}
                  onIonChange={(event) => updatePreference('cases', event.detail.checked)}
                />
              </div>
              <div className="ph-profile-row">
                <IonIcon icon={notificationsOutline} />
                <div>
                  <span className="ph-profile-label">Invitados</span>
                  <span className="ph-profile-value">Autorizaciones y accesos</span>
                </div>
                <IonToggle
                  checked={preferences.visitors}
                  onIonChange={(event) => updatePreference('visitors', event.detail.checked)}
                />
              </div>
              <div className="ph-profile-row">
                <IonIcon icon={notificationsOutline} />
                <div>
                  <span className="ph-profile-label">Comunicados</span>
                  <span className="ph-profile-value">Noticias y mantenimiento</span>
                </div>
                <IonToggle
                  checked={preferences.news}
                  onIonChange={(event) => updatePreference('news', event.detail.checked)}
                />
              </div>
            </div>
          </section>

          <div className="ph-section">
            <IonButton expand="block" fill="outline" href="mailto:clubplayahonda@gmail.com">
              <IonIcon slot="start" icon={mailOutline} />
              Escribir a administración
            </IonButton>
          </div>

          {PRIVACY_URL && (
            <div className="ph-section">
              <IonButton expand="block" fill="outline" href={PRIVACY_URL}>
                Política de privacidad
              </IonButton>
            </div>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Help;
