import { IonButton, IonContent, IonIcon, IonPage, useIonRouter } from '@ionic/react';
import {
  businessOutline,
  callOutline,
  cardOutline,
  chevronForwardOutline,
  logOutOutline,
  mailOutline,
} from 'ionicons/icons';

import Avatar from '../../components/common/Avatar';
import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { getFullName } from '../../utils/format';
import './Profile.css';

const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const router = useIonRouter();

  if (!user) {
    return null;
  }

  const fullName = getFullName(user);

  const handleLogout = () => {
    logout();
    router.navigateRoot('/login');
  };

  return (
    <IonPage>
      <PageHeader title="Mi perfil" back={false} />

      <IonContent>
        <div className="ph-container">
          <section className="ph-card ph-profile-card">
            <Avatar name={fullName} src={user.avatarUrl} size={68} />
            <h1 className="ph-profile-name">{fullName}</h1>
            <span className="ph-badge ph-badge--teal">Propietario · {user.propertyNumber}</span>
          </section>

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
                  <span className="ph-profile-value">{user.email}</span>
                </div>
              </div>
              <div className="ph-profile-row">
                <span className="ph-icon-tile ph-icon-tile--navy">
                  <IonIcon icon={callOutline} aria-hidden="true" />
                </span>
                <div>
                  <span className="ph-profile-label">Teléfono</span>
                  <span className="ph-profile-value">{user.phone}</span>
                </div>
              </div>
              <div className="ph-profile-row">
                <span className="ph-icon-tile ph-icon-tile--navy">
                  <IonIcon icon={cardOutline} aria-hidden="true" />
                </span>
                <div>
                  <span className="ph-profile-label">DNI</span>
                  <span className="ph-profile-value">{user.dni}</span>
                </div>
              </div>
              <div className="ph-profile-row">
                <span className="ph-icon-tile ph-icon-tile--navy">
                  <IonIcon icon={businessOutline} aria-hidden="true" />
                </span>
                <div>
                  <span className="ph-profile-label">Propiedad</span>
                  <span className="ph-profile-value">{user.propertyNumber}</span>
                </div>
              </div>
            </div>
          </section>

          <div className="ph-section">
            <IonButton expand="block" fill="outline" color="danger" onClick={handleLogout}>
              <IonIcon slot="start" icon={logOutOutline} aria-hidden="true" />
              Cerrar sesión
            </IonButton>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Profile;
