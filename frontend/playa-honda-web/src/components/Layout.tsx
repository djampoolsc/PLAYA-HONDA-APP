import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../lib/auth';
import { labelRole } from '../lib/format';

interface NavItem {
  to: string;
  label: string;
  icon: string;
  permissions?: string[];
  end?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Principal',
    items: [{ to: '/admin', label: 'Resumen', icon: '◈', end: true }],
  },
  {
    title: 'Comunidad',
    items: [
      { to: '/admin/residentes', label: 'Residentes', icon: '◉', permissions: ['users.read'] },
      { to: '/admin/vinculos', label: 'Vínculos', icon: '⇄', permissions: ['properties.manage'] },
      { to: '/admin/propiedades', label: 'Propiedades', icon: '⌂', permissions: ['properties.read'] },
      { to: '/admin/recibos', label: 'Recibos', icon: '▤', permissions: ['receipts.read'] },
      { to: '/admin/servicios', label: 'Servicios (luz y agua)', icon: '◍', permissions: ['services.manage'] },
    ],
  },
  {
    title: 'Atención al residente',
    items: [
      { to: '/admin/reclamos', label: 'Reclamos', icon: '✎', permissions: ['complaints.read'] },
      { to: '/admin/observaciones', label: 'Observaciones', icon: '◎', permissions: ['observations.read'] },
      { to: '/admin/recomendaciones', label: 'Recomendaciones', icon: '✦', permissions: ['suggestions.read'] },
      { to: '/admin/incidencias', label: 'Incidencias', icon: '⚠', permissions: ['incidents.read'] },
    ],
  },
  {
    title: 'Control de acceso',
    items: [
      { to: '/admin/invitados', label: 'Invitados', icon: '◫', permissions: ['visitors.read'] },
      { to: '/admin/reservas', label: 'Reservas', icon: '◷', permissions: ['reservations.manage'] },
    ],
  },
  {
    title: 'Comunicación',
    items: [
      { to: '/admin/comunicados', label: 'Comunicados', icon: '▣', permissions: ['news.read'] },
      { to: '/admin/notificaciones', label: 'Notificaciones', icon: '◔', permissions: ['notifications.manage'] },
      { to: '/admin/encuestas', label: 'Encuestas', icon: '☑', permissions: ['surveys.manage'] },
      { to: '/admin/pagos', label: 'Pagos', icon: 'S/', permissions: ['payments.manage'] },
    ],
  },
  {
    title: 'Sistema',
    items: [
      { to: '/admin/roles', label: 'Roles y permisos', icon: '⚙', permissions: ['users.read'] },
      { to: '/admin/auditoria', label: 'Auditoría', icon: '≡', permissions: ['audit.read'] },
      { to: '/admin/mfa', label: 'Seguridad MFA', icon: '⌾', permissions: ['admin.manage'] },
    ],
  },
];

export default function AdminLayout() {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // Cierra el menú móvil al cambiar de sección.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Con el menú abierto en móvil: bloquea el scroll del fondo y cierra con Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Si la ventana pasa a escritorio, el menú lateral deja de ser un panel deslizante.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 901px)');
    const onChange = () => {
      if (media.matches) setOpen(false);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permissions || hasPermission(...item.permissions)),
  })).filter((group) => group.items.length > 0);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || 'PH';

  return (
    <div className="admin-shell">
      <aside id="admin-sidebar" className={`sidebar${open ? ' sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <img src="/brand/logo-emblem.png" alt="Playa La Honda" />
          <div>
            <strong>Playa La Honda</strong>
            <span>Panel de administración</span>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
          >
            ×
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Menú principal">
          {groups.map((group) => (
            <div className="nav-group" key={group.title}>
              <span className="nav-group-title">{group.title}</span>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-item${isActive ? ' nav-item-active' : ''}`}
                  onClick={() => setOpen(false)}
                >
                  <span className="nav-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <a href="/" className="sidebar-public-link" target="_blank" rel="noreferrer">
            ↗ Ver sitio público
          </a>
        </div>
      </aside>

      {open ? <button type="button" className="sidebar-scrim" aria-label="Cerrar menú" onClick={() => setOpen(false)} /> : null}

      <div className="admin-main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn topbar-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-controls="admin-sidebar"
            aria-expanded={open}
          >
            ☰
          </button>
          <div className="topbar-spacer" />
          <div className="topbar-user">
            <span className="avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="topbar-user-info">
              <strong>
                {user?.firstName} {user?.lastName}
              </strong>
              <span>{labelRole(user?.role?.code, user?.role?.name)}</span>
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-outline topbar-logout" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
