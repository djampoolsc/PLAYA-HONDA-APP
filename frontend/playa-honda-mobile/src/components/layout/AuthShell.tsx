import { IonContent, IonPage } from '@ionic/react';
import type { ReactNode } from 'react';

import BrandLogo from '../common/BrandLogo';
import '../../pages/auth/auth.css';

interface AuthShellProps {
  tagline: string;
  /** Altura del logotipo completo en píxeles. */
  logoSize?: number;
  children: ReactNode;
}

/**
 * Estructura común de las pantallas de autenticación:
 * fondo azul marino con resplandor turquesa, logotipo oficial y tarjeta de vidrio.
 */
const AuthShell: React.FC<AuthShellProps> = ({ tagline, logoSize = 104, children }) => {
  return (
    <IonPage>
      <IonContent className="ph-auth-content">
        <div className="ph-auth-shell">
          <div className="ph-auth-brand">
            <BrandLogo variant="full" size={logoSize} theme="dark" />
            <p className="ph-auth-tagline">{tagline}</p>
          </div>
          {children}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default AuthShell;
