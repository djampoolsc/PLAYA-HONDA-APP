import { IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/react';
import { gridOutline, homeOutline, personOutline } from 'ionicons/icons';
import { Navigate, Route } from 'react-router-dom';

import ComplaintRegister from '../../pages/complaints/ComplaintRegister';
import Complaints from '../../pages/complaints/Complaints';
import Dashboard from '../../pages/home/Dashboard';
import IncidentRegister from '../../pages/incidents/IncidentRegister';
import Incidents from '../../pages/incidents/Incidents';
import News from '../../pages/news/News';
import NewsDetail from '../../pages/news/NewsDetail';
import ObservationRegister from '../../pages/observations/ObservationRegister';
import Observations from '../../pages/observations/Observations';
import Profile from '../../pages/profile/Profile';
import Property from '../../pages/property/Property';
import ReceiptDetail from '../../pages/receipts/ReceiptDetail';
import Receipts from '../../pages/receipts/Receipts';
import Services from '../../pages/services/Services';
import SuggestionRegister from '../../pages/suggestions/SuggestionRegister';
import Suggestions from '../../pages/suggestions/Suggestions';
import VisitorRegister from '../../pages/visitors/VisitorRegister';
import Visitors from '../../pages/visitors/Visitors';
import './AppTabs.css';

/**
 * Navegación principal de la aplicación.
 * La barra inferior tiene tres pestañas: Servicios, Inicio y Perfil.
 * El resto de módulos se abre desde los accesos rápidos o desde Perfil.
 * Todas las rutas privadas viven en el IonRouterOutlet dentro de IonTabs,
 * por eso la barra inferior se mantiene visible en las subpantallas.
 */
const AppTabs: React.FC = () => {
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route index element={<Navigate to="/home" replace />} />

        {/* Pestañas principales */}
        <Route path="home" element={<Dashboard />} />
        <Route path="services" element={<Services />} />
        <Route path="profile" element={<Profile />} />

        {/* Subpantallas y módulos */}
        <Route path="property" element={<Property />} />
        <Route path="news" element={<News />} />
        <Route path="news/:id" element={<NewsDetail />} />
        <Route path="receipts" element={<Receipts />} />
        <Route path="receipts/:id" element={<ReceiptDetail />} />
        <Route path="visitors" element={<Visitors />} />
        <Route path="visitors/register" element={<VisitorRegister />} />
        <Route path="complaints" element={<Complaints />} />
        <Route path="complaints/new" element={<ComplaintRegister />} />
        <Route path="observations" element={<Observations />} />
        <Route path="observations/new" element={<ObservationRegister />} />
        <Route path="suggestions" element={<Suggestions />} />
        <Route path="suggestions/new" element={<SuggestionRegister />} />
        <Route path="incidents" element={<Incidents />} />
        <Route path="incidents/new" element={<IncidentRegister />} />

        <Route path="*" element={<Navigate to="/home" replace />} />
      </IonRouterOutlet>

      <IonTabBar slot="bottom" className="ph-tab-bar">
        <IonTabButton tab="services" href="/services" className="ph-tab-button">
          <IonIcon icon={gridOutline} aria-hidden="true" />
          <IonLabel>Servicios</IonLabel>
        </IonTabButton>
        <IonTabButton tab="home" href="/home" className="ph-tab-button">
          <IonIcon icon={homeOutline} aria-hidden="true" />
          <IonLabel>Inicio</IonLabel>
        </IonTabButton>
        <IonTabButton tab="profile" href="/profile" className="ph-tab-button">
          <IonIcon icon={personOutline} aria-hidden="true" />
          <IonLabel>Perfil</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
};

export default AppTabs;
