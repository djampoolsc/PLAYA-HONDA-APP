import type { ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import AdminLayout from './components/Layout';
import { Loading } from './components/ui';
import { AuthProvider, useAuth } from './lib/auth';
import Audit from './pages/Audit';
import { CaseDetail, CasesList } from './pages/Cases';
import Dashboard from './pages/Dashboard';
import Landing from './pages/Landing';
import Links from './pages/Links';
import LoginPage from './pages/Login';
import ResetPasswordPage from './pages/ResetPassword';
import MfaSetup from './pages/MfaSetup';
import Privacy from './pages/Privacy';
import { NewsForm, NewsList } from './pages/News';
import Notifications from './pages/Notifications';
import Properties from './pages/Properties';
import Receipts from './pages/Receipts';
import Reservations from './pages/Reservations';
import Surveys from './pages/Surveys';
import Payments from './pages/Payments';
import Roles from './pages/Roles';
import Services from './pages/Services';
import Users from './pages/Users';
import Visitors from './pages/Visitors';

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="fullscreen-loading">
        <Loading label="Verificando sesión…" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

function RequirePermission({ codes, children }: { codes: string[]; children: ReactNode }) {
  const { hasPermission } = useAuth();
  if (!hasPermission(...codes)) {
    return (
      <div className="page">
        <section className="card forbidden-card">
          <span className="forbidden-icon" aria-hidden="true">
            ⛔
          </span>
          <h1>Acceso restringido</h1>
          <p className="muted">
            Tu cuenta no tiene permisos para ver esta sección. Si necesitas acceso, solicítalo al
            administrador del sistema.
          </p>
          <Link to="/admin" className="btn btn-primary">
            Volver al resumen
          </Link>
        </section>
      </div>
    );
  }
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/privacidad" element={<Privacy />} />

      <Route
        path="/admin"
        element={
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route
          path="residentes"
          element={
            <RequirePermission codes={['users.read']}>
              <Users />
            </RequirePermission>
          }
        />
        <Route
          path="vinculos"
          element={
            <RequirePermission codes={['properties.manage']}>
              <Links />
            </RequirePermission>
          }
        />
        <Route
          path="propiedades"
          element={
            <RequirePermission codes={['properties.read']}>
              <Properties />
            </RequirePermission>
          }
        />
        <Route
          path="recibos"
          element={
            <RequirePermission codes={['receipts.read']}>
              <Receipts />
            </RequirePermission>
          }
        />
        <Route
          path="servicios"
          element={
            <RequirePermission codes={['services.manage']}>
              <Services />
            </RequirePermission>
          }
        />
        <Route
          path="reclamos"
          element={
            <RequirePermission codes={['complaints.read']}>
              <CasesList kind="complaints" />
            </RequirePermission>
          }
        />
        <Route
          path="reclamos/:id"
          element={
            <RequirePermission codes={['complaints.read']}>
              <CaseDetail kind="complaints" />
            </RequirePermission>
          }
        />
        <Route
          path="observaciones"
          element={
            <RequirePermission codes={['observations.read']}>
              <CasesList kind="observations" />
            </RequirePermission>
          }
        />
        <Route
          path="observaciones/:id"
          element={
            <RequirePermission codes={['observations.read']}>
              <CaseDetail kind="observations" />
            </RequirePermission>
          }
        />
        <Route
          path="recomendaciones"
          element={
            <RequirePermission codes={['suggestions.read']}>
              <CasesList kind="suggestions" />
            </RequirePermission>
          }
        />
        <Route
          path="recomendaciones/:id"
          element={
            <RequirePermission codes={['suggestions.read']}>
              <CaseDetail kind="suggestions" />
            </RequirePermission>
          }
        />
        <Route
          path="incidencias"
          element={
            <RequirePermission codes={['incidents.read']}>
              <CasesList kind="incidents" />
            </RequirePermission>
          }
        />
        <Route
          path="incidencias/:id"
          element={
            <RequirePermission codes={['incidents.read']}>
              <CaseDetail kind="incidents" />
            </RequirePermission>
          }
        />
        <Route
          path="invitados"
          element={
            <RequirePermission codes={['visitors.read']}>
              <Visitors />
            </RequirePermission>
          }
        />
        <Route
          path="reservas"
          element={
            <RequirePermission codes={['reservations.manage']}>
              <Reservations />
            </RequirePermission>
          }
        />
        <Route
          path="encuestas"
          element={
            <RequirePermission codes={['surveys.manage']}>
              <Surveys />
            </RequirePermission>
          }
        />
        <Route
          path="pagos"
          element={
            <RequirePermission codes={['payments.manage']}>
              <Payments />
            </RequirePermission>
          }
        />
        <Route
          path="comunicados"
          element={
            <RequirePermission codes={['news.read']}>
              <NewsList />
            </RequirePermission>
          }
        />
        <Route
          path="comunicados/nuevo"
          element={
            <RequirePermission codes={['news.manage']}>
              <NewsForm />
            </RequirePermission>
          }
        />
        <Route
          path="comunicados/:id"
          element={
            <RequirePermission codes={['news.read']}>
              <NewsForm />
            </RequirePermission>
          }
        />
        <Route
          path="notificaciones"
          element={
            <RequirePermission codes={['notifications.manage']}>
              <Notifications />
            </RequirePermission>
          }
        />
        <Route
          path="auditoria"
          element={
            <RequirePermission codes={['audit.read']}>
              <Audit />
            </RequirePermission>
          }
        />
        <Route
          path="mfa"
          element={
            <RequirePermission codes={['admin.manage']}>
              <MfaSetup />
            </RequirePermission>
          }
        />
        <Route
          path="roles"
          element={
            <RequirePermission codes={['users.read']}>
              <Roles />
            </RequirePermission>
          }
        />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
