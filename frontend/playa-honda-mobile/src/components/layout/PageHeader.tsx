import { IonButton, IonButtons, IonHeader, IonIcon, IonTitle, IonToolbar, useIonRouter } from '@ionic/react';
import { chevronBackOutline } from 'ionicons/icons';
import type { ReactNode } from 'react';

import './PageHeader.css';

interface PageHeaderProps {
  title: string;
  /** Ruta de respaldo si no hay historial de navegación. */
  defaultHref?: string;
  /** Muestra el botón de regreso. Por defecto true. */
  back?: boolean;
  /** Contenido opcional a la derecha del encabezado (por ejemplo, un botón de acción). */
  end?: ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, defaultHref = '/home', back = true, end }) => {
  const router = useIonRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.goBack();
      return;
    }
    router.push(defaultHref, 'back', 'replace');
  };

  return (
    <IonHeader className="ph-page-header">
      <IonToolbar>
        {back && (
          <IonButtons slot="start">
            <IonButton className="ph-back-button" fill="clear" onClick={handleBack} aria-label="Volver">
              <IonIcon slot="icon-only" icon={chevronBackOutline} aria-hidden="true" />
            </IonButton>
          </IonButtons>
        )}
        <IonTitle className={back ? '' : 'ph-title-start'}>{title}</IonTitle>
        {end && <IonButtons slot="end">{end}</IonButtons>}
      </IonToolbar>
    </IonHeader>
  );
};

export default PageHeader;
