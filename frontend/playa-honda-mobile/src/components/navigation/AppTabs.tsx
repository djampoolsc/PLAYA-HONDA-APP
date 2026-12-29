import { IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/react';
import { gridOutline, homeOutline, personOutline, qrCodeOutline } from 'ionicons/icons';
import { lazy, Suspense } from 'react';
import { Navigate, Route } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { canRecordReadings, isReadingStaff } from '../../utils/access';
import './AppTabs.css';

const ComplaintRegister = lazy(() => import('../../pages/complaints/ComplaintRegister'));
const Complaints = lazy(() => import('../../pages/complaints/Complaints'));
const Dashboard = lazy(() => import('../../pages/home/Dashboard'));
const IncidentRegister = lazy(() => import('../../pages/incidents/IncidentRegister'));
const Incidents = lazy(() => import('../../pages/incidents/Incidents'));
const News = lazy(() => import('../../pages/news/News'));
const NewsDetail = lazy(() => import('../../pages/news/NewsDetail'));
const ObservationRegister = lazy(() => import('../../pages/observations/ObservationRegister'));
const Observations = lazy(() => import('../../pages/observations/Observations'));
const Profile = lazy(() => import('../../pages/profile/Profile'));
const Help = lazy(() => import('../../pages/profile/Help'));
const Property = lazy(() => import('../../pages/property/Property'));
const ReceiptDetail = lazy(() => import('../../pages/receipts/ReceiptDetail'));
const Receipts = lazy(() => import('../../pages/receipts/Receipts'));
const ReadingScan = lazy(() => import('../../pages/services/ReadingScan'));
const Services = lazy(() => import('../../pages/services/Services'));
const SuggestionRegister = lazy(() => import('../../pages/suggestions/SuggestionRegister'));
const Suggestions = lazy(() => import('../../pages/suggestions/Suggestions'));
const VisitorRegister = lazy(() => import('../../pages/visitors/VisitorRegister'));
const Visitors = lazy(() => import('../../pages/visitors/Visitors'));
const Reservations = lazy(() => import('../../pages/reservations/Reservations'));
const Surveys = lazy(() => import('../../pages/surveys/Surveys'));
const Payments = lazy(() => import('../../pages/payments/Payments'));

/**
 * Navegación principal de la aplicación.
 * El personal de lecturas (STAFF) solo ve el escáner de medidores y su perfil.
 * Los propietarios y demás roles ven los módulos normales, sin el registro de lecturas.
 * Todas las rutas privadas viven en el IonRouterOutlet dentro de IonTabs,
 * por eso la barra inferior se mantiene visible en las subpantallas.
 */
const AppTabs: React.FC = () => {
  const { user } = useAuth();
  const staffMode = isReadingStaff(user);
  const allowReading = canRecordReadings(user);

  if (staffMode) {
    return (
      <IonTabs>
        <Suspense fallback={null}>
        <IonRouterOutlet>
          <Route index element={<Navigate to="/services/reading" replace />} />
          <Route path="services/reading" element={<ReadingScan />} />
          <Route path="profile" element={<Profile />} />
          <Route path="help" element={<Help />} />
          <Route path="*" element={<Navigate to="/services/reading" replace />} />
        </IonRouterOutlet>
        </Suspense>

        <IonTabBar slot="bottom" className="ph-tab-bar">
          <IonTabButton tab="reading" href="/services/reading" className="ph-tab-button">
            <IonIcon icon={qrCodeOutline} aria-hidden="true" />
            <IonLabel>Lecturas</IonLabel>
          </IonTabButton>
          <IonTabButton tab="profile" href="/profile" className="ph-tab-button">
            <IonIcon icon={personOutline} aria-hidden="true" />
            <IonLabel>Perfil</IonLabel>
          </IonTabButton>
        </IonTabBar>
      </IonTabs>
    );
  }

  return (
    <IonTabs>
      <Suspense fallback={null}>
      <IonRouterOutlet>
        <Route index element={<Navigate to="/home" replace />} />

        {/* Pestañas principales */}
        <Route path="home" element={<Dashboard />} />
        <Route path="services" element={<Services />} />
        <Route
          path="services/reading"
          element={allowReading ? <ReadingScan /> : <Navigate to="/home" replace />}
        />
        <Route path="profile" element={<Profile />} />
        <Route path="help" element={<Help />} />

        {/* Subpantallas y módulos */}
        <Route path="property" element={<Property />} />
        <Route path="news" element={<News />} />
        <Route path="news/:id" element={<NewsDetail />} />
        <Route path="receipts" element={<Receipts />} />
        <Route path="receipts/:id" element={<ReceiptDetail />} />
        <Route path="visitors" element={<Visitors />} />
        <Route path="visitors/register" element={<VisitorRegister />} />
        <Route path="reservations" element={<Reservations />} />
        <Route path="surveys" element={<Surveys />} />
        <Route path="payments" element={<Payments />} />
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
      </Suspense>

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
