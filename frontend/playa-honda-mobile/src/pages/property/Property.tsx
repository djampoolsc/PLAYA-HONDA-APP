import { IonContent, IonIcon, IonPage, IonSpinner } from '@ionic/react';
import {
  alertCircleOutline,
  businessOutline,
  callOutline,
  cardOutline,
  locationOutline,
  mailOutline,
  personOutline,
  resizeOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { useEffect, useState } from 'react';

import Avatar from '../../components/common/Avatar';
import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { propertyService } from '../../services/api/property.service';
import type { PropertyInfo } from '../../types/property';
import { formatCurrency, getFullName } from '../../utils/format';
import './Property.css';

const Property: React.FC = () => {
  const { user } = useAuth();

  const [property, setProperty] = useState<PropertyInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    propertyService
      .getProperty()
      .then((data) => {
        if (active) {
          setProperty(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar la información de la propiedad.');
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  };

  if (!user) {
    return null;
  }

  const fullName = getFullName(user);

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="ph-card ph-loading-card" role="status" aria-live="polite">
          <IonSpinner name="crescent" className="ph-loading-spinner" />
          <span>Cargando propiedad…</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="ph-status-stack">
          <div className="ph-alert ph-alert--error" role="alert">
            <IonIcon icon={alertCircleOutline} aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button type="button" className="ph-card ph-card--interactive ph-retry-button" onClick={retryLoad}>
            Reintentar
          </button>
        </div>
      );
    }

    if (!property) {
      return null;
    }

    return (
      <>
        {/* Tarjeta principal */}
        <section className="ph-card ph-property-hero" aria-label="Datos del propietario">
          <Avatar name={fullName} src={user.avatarUrl} size={62} />
          <div className="ph-property-hero-info">
            <p className="ph-eyebrow">Propietario</p>
            <h1 className="ph-property-owner">{fullName}</h1>
            <div className="ph-property-hero-badges">
              <span className="ph-badge ph-badge--teal">
                <IonIcon icon={businessOutline} aria-hidden="true" />
                Propiedad {user.propertyNumber}
              </span>
              <span className="ph-badge ph-badge--success">
                <IonIcon icon={shieldCheckmarkOutline} aria-hidden="true" />
                {property.status}
              </span>
            </div>
          </div>
        </section>

        {/* Datos del lote */}
        <section className="ph-section" aria-labelledby="lot-title">
          <h2 className="ph-section-title ph-property-section-title" id="lot-title">
            Datos del lote
          </h2>
                      <div className="ph-property-grid">
              <div className="ph-card ph-property-tile">
                <span className="ph-property-tile-label">N° de propiedad</span>
                <span className="ph-property-tile-value">{property.codigo || user.propertyNumber}</span>
              </div>
              <div className="ph-card ph-property-tile">
                <span className="ph-property-tile-label">Manzana</span>
                <span className="ph-property-tile-value">{property.manzana}</span>
              </div>
              <div className="ph-card ph-property-tile">
                <span className="ph-property-tile-label">Lote</span>
                <span className="ph-property-tile-value">{property.lote}</span>
              </div>
              <div className="ph-card ph-property-tile">
                <span className="ph-property-tile-label">Departamento</span>
                <span className="ph-property-tile-value">
                  {property.departamento > 0 ? property.departamento : '—'}
                </span>
              </div>
              <div className="ph-card ph-property-tile">
                <span className="ph-property-tile-label">Partida electrónica</span>
                <span className="ph-property-tile-value">{property.partida || '—'}</span>
              </div>
              <div className="ph-card ph-property-tile">
                <span className="ph-property-tile-label">Cuota mensual</span>
                <span className="ph-property-tile-value">{formatCurrency(property.cuotaSoles)}</span>
              </div>
            </div>
          <div className="ph-card ph-property-status">
            <span className="ph-icon-tile ph-property-status-icon">
              <IonIcon icon={resizeOutline} aria-hidden="true" />
            </span>
            <div>
              <span className="ph-property-tile-label">Cuota de internet</span>
              <span className="ph-property-status-value">
                {property.cuotaInternet > 0 ? formatCurrency(property.cuotaInternet) : 'Sin cuota de internet'}
              </span>
            </div>
          </div>
          <div className="ph-card ph-property-status">
            <span className="ph-icon-tile ph-property-status-icon ph-property-status-icon--success">
              <IonIcon icon={shieldCheckmarkOutline} aria-hidden="true" />
            </span>
            <div>
              <span className="ph-property-tile-label">Estado de la propiedad</span>
              <span className="ph-property-status-value">{property.status}</span>
              <span className="ph-property-status-detail">{property.statusDetail}</span>
            </div>
          </div>
        </section>

        {/* Ubicación */}
        <section className="ph-section" aria-labelledby="address-title">
          <h2 className="ph-section-title ph-property-section-title" id="address-title">
            Ubicación
          </h2>
          <div className="ph-card ph-property-address">
            <span className="ph-icon-tile ph-property-status-icon">
              <IonIcon icon={locationOutline} aria-hidden="true" />
            </span>
            <div>
              <span className="ph-property-tile-label">Dirección</span>
              <p>{property.address}</p>
            </div>
          </div>
        </section>

        {/* Contacto registrado */}
        <section className="ph-section" aria-labelledby="contact-title">
          <h2 className="ph-section-title ph-property-section-title" id="contact-title">
            Contacto registrado
          </h2>
          <div className="ph-card ph-property-contact">
            <div className="ph-property-contact-row">
              <span className="ph-icon-tile ph-icon-tile--navy">
                <IonIcon icon={personOutline} aria-hidden="true" />
              </span>
              <div>
                <span className="ph-property-contact-label">Nombre completo</span>
                <span className="ph-property-contact-value">{fullName}</span>
              </div>
            </div>
            <div className="ph-property-contact-row">
              <span className="ph-icon-tile ph-icon-tile--navy">
                <IonIcon icon={mailOutline} aria-hidden="true" />
              </span>
              <div>
                <span className="ph-property-contact-label">Correo electrónico</span>
                <span className="ph-property-contact-value">{user.email}</span>
              </div>
            </div>
            <div className="ph-property-contact-row">
              <span className="ph-icon-tile ph-icon-tile--navy">
                <IonIcon icon={callOutline} aria-hidden="true" />
              </span>
              <div>
                <span className="ph-property-contact-label">Teléfono</span>
                <span className="ph-property-contact-value">{user.phone}</span>
              </div>
            </div>
            <div className="ph-property-contact-row">
              <span className="ph-icon-tile ph-icon-tile--navy">
                <IonIcon icon={cardOutline} aria-hidden="true" />
              </span>
              <div>
                <span className="ph-property-contact-label">DNI</span>
                <span className="ph-property-contact-value">{user.dni}</span>
              </div>
            </div>
          </div>
        </section>


      </>
    );
  };

  return (
    <IonPage>
      <PageHeader title="Mi propiedad" defaultHref="/profile" />
      <IonContent>
        <div className="ph-container">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
};

export default Property;
