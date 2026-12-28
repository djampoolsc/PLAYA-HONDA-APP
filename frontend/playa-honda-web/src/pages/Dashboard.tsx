import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { ErrorBanner, Loading, PageHeader, StatCard, StatusBadge } from '../components/ui';
import { apiRequest, type Paginated } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDateTime, labelNewsCategory, labelPriority, tonePriority, truncate } from '../lib/format';
import type {
  AuditLogItem,
  CaseItem,
  NewsItem,
  UserItem,
  VisitorItem,
} from '../lib/types';

interface DashboardData {
  usersTotal?: number;
  pendingUsers?: number;
  propertiesTotal?: number;
  receiptsTotal?: number;
  pendingReceipts?: number;
  complaints?: { total: number; items: CaseItem[] };
  observations?: { total: number; items: CaseItem[] };
  suggestions?: { total: number; items: CaseItem[] };
  incidents?: { total: number; items: CaseItem[] };
  visitorsTotal?: number;
  pendingVisitors?: number;
  visitors?: VisitorItem[];
  news?: NewsItem[];
  audit?: AuditLogItem[];
}

async function safe<T>(promise: Promise<T> | null): Promise<T | undefined> {
  if (!promise) return undefined;
  try {
    return await promise;
  } catch {
    return undefined;
  }
}

const CASE_LINKS: Record<string, { label: string; base: string }> = {
  complaints: { label: 'Reclamo', base: '/admin/reclamos' },
  observations: { label: 'Observación', base: '/admin/observaciones' },
  suggestions: { label: 'Recomendación', base: '/admin/recomendaciones' },
  incidents: { label: 'Incidencia', base: '/admin/incidencias' },
};

export default function Dashboard() {
  const { user, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const can = hasPermission;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [
          usersTotal,
          pendingUsers,
          propertiesTotal,
          receiptsTotal,
          pendingReceipts,
          complaints,
          observations,
          suggestions,
          incidents,
          visitorsTotal,
          pendingVisitors,
          visitors,
          news,
          audit,
        ] = await Promise.all([
          safe(can('users.read') ? apiRequest<Paginated<UserItem>>('/users', { query: { limit: 1 } }) : null),
          safe(
            can('users.read')
              ? apiRequest<Paginated<UserItem>>('/users', { query: { limit: 1, status: 'PENDING' } })
              : null,
          ),
          safe(
            can('properties.read')
              ? apiRequest<Paginated<unknown>>('/properties', { query: { limit: 1 } })
              : null,
          ),
          safe(
            can('receipts.read') ? apiRequest<Paginated<unknown>>('/receipts', { query: { limit: 1 } }) : null,
          ),
          safe(
            can('receipts.read')
              ? apiRequest<Paginated<unknown>>('/receipts', { query: { limit: 1, status: 'pendiente' } })
              : null,
          ),
          safe(
            can('complaints.read')
              ? apiRequest<Paginated<CaseItem>>('/complaints', { query: { limit: 5 } })
              : null,
          ),
          safe(
            can('observations.read')
              ? apiRequest<Paginated<CaseItem>>('/observations', { query: { limit: 5 } })
              : null,
          ),
          safe(
            can('suggestions.read')
              ? apiRequest<Paginated<CaseItem>>('/suggestions', { query: { limit: 5 } })
              : null,
          ),
          safe(
            can('incidents.read')
              ? apiRequest<Paginated<CaseItem>>('/incidents', { query: { limit: 5 } })
              : null,
          ),
          safe(
            can('visitors.read') ? apiRequest<Paginated<VisitorItem>>('/visitors', { query: { limit: 1 } }) : null,
          ),
          safe(
            can('visitors.read')
              ? apiRequest<Paginated<VisitorItem>>('/visitors', { query: { limit: 1, status: 'PENDING' } })
              : null,
          ),
          safe(
            can('visitors.read')
              ? apiRequest<Paginated<VisitorItem>>('/visitors', { query: { limit: 5 } })
              : null,
          ),
          safe(can('news.read') ? apiRequest<Paginated<NewsItem>>('/news', { query: { limit: 4 } }) : null),
          safe(can('audit.read') ? apiRequest<Paginated<AuditLogItem>>('/audit-logs', { query: { limit: 6 } }) : null),
        ]);

        if (!active) return;
        setData({
          usersTotal: usersTotal?.meta.total,
          pendingUsers: pendingUsers?.meta.total,
          propertiesTotal: propertiesTotal?.meta.total,
          receiptsTotal: receiptsTotal?.meta.total,
          pendingReceipts: pendingReceipts?.meta.total,
          complaints: complaints ? { total: complaints.meta.total, items: complaints.items } : undefined,
          observations: observations ? { total: observations.meta.total, items: observations.items } : undefined,
          suggestions: suggestions ? { total: suggestions.meta.total, items: suggestions.items } : undefined,
          incidents: incidents ? { total: incidents.meta.total, items: incidents.items } : undefined,
          visitorsTotal: visitorsTotal?.meta.total,
          pendingVisitors: pendingVisitors?.meta.total,
          visitors: visitors?.items,
          news: news?.items,
          audit: audit?.items,
        });
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'No se pudo cargar el resumen.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [hasPermission, reloadKey]);

  const today = new Date().toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const stats: Array<{
    label: string;
    value: number;
    hint?: string;
    tone: 'navy' | 'turquoise' | 'gold' | 'danger';
    to?: string;
  }> = [];

  if (data?.usersTotal !== undefined) {
    stats.push({
      label: 'Usuarios registrados',
      value: data.usersTotal,
      hint: data.pendingUsers ? `${data.pendingUsers} por aprobar` : 'Sin solicitudes pendientes',
      tone: 'navy',
      to: '/admin/residentes',
    });
  }
  if (data?.propertiesTotal !== undefined) {
    stats.push({
      label: 'Propiedades',
      value: data.propertiesTotal,
      hint: 'Registradas en la intranet',
      tone: 'turquoise',
      to: '/admin/propiedades',
    });
  }
  if (data?.visitorsTotal !== undefined) {
    stats.push({
      label: 'Invitados',
      value: data.visitorsTotal,
      hint: data.pendingVisitors ? `${data.pendingVisitors} pendientes de autorizar` : 'Sin pendientes',
      tone: 'gold',
      to: '/admin/invitados',
    });
  }
  if (data?.receiptsTotal !== undefined) {
    stats.push({
      label: 'Recibos',
      value: data.receiptsTotal,
      hint: data.pendingReceipts !== undefined ? `${data.pendingReceipts} pendientes de pago` : undefined,
      tone: 'turquoise',
      to: '/admin/recibos',
    });
  }
  if (data?.complaints) {
    stats.push({
      label: 'Reclamos',
      value: data.complaints.total,
      hint: 'Total registrados',
      tone: 'navy',
      to: '/admin/reclamos',
    });
  }
  if (data?.incidents) {
    stats.push({
      label: 'Incidencias',
      value: data.incidents.total,
      hint: 'Total reportadas',
      tone: 'danger',
      to: '/admin/incidencias',
    });
  }

  const recentCases: Array<{ kind: keyof typeof CASE_LINKS; item: CaseItem }> = [];
  if (data?.complaints) data.complaints.items.forEach((item) => recentCases.push({ kind: 'complaints', item }));
  if (data?.incidents) data.incidents.items.forEach((item) => recentCases.push({ kind: 'incidents', item }));
  if (data?.observations) data.observations.items.forEach((item) => recentCases.push({ kind: 'observations', item }));
  if (data?.suggestions) data.suggestions.items.forEach((item) => recentCases.push({ kind: 'suggestions', item }));
  recentCases.sort((a, b) => new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime());
  const latestCases = recentCases.slice(0, 6);

  return (
    <div className="page">
      <PageHeader
        title={`Hola, ${user?.firstName ?? 'equipo'}`}
        subtitle={<span className="capitalize">{today}</span>}
        actions={
          <button type="button" className="btn btn-outline" onClick={() => setReloadKey((value) => value + 1)}>
            Actualizar
          </button>
        }
      />

      {error ? <ErrorBanner message={error} onRetry={() => setReloadKey((value) => value + 1)} /> : null}
      {loading && !data ? <Loading label="Cargando resumen…" /> : null}

      {data ? (
        <>
          {stats.length > 0 ? (
            <div className="stats-grid">
              {stats.map((stat) => (
                <StatCard
                  key={stat.label}
                  label={stat.label}
                  value={stat.value}
                  hint={stat.hint}
                  tone={stat.tone}
                  onClick={stat.to ? () => navigate(stat.to as string) : undefined}
                />
              ))}
            </div>
          ) : null}

          <div className="dashboard-grid">
            {latestCases.length > 0 ? (
              <section className="card">
                <div className="card-header">
                  <h2>Atención reciente</h2>
                  <span className="card-hint">Últimos casos registrados</span>
                </div>
                <div className="list-rows">
                  {latestCases.map(({ kind, item }) => {
                    const meta = CASE_LINKS[kind];
                    const title =
                      kind === 'observations'
                        ? `${item.category ?? 'Observación'} · ${item.location ?? 'Sin ubicación'}`
                        : item.subject ?? item.title ?? item.type ?? `#${item.id}`;
                    return (
                      <Link className="list-row" key={`${kind}-${item.id}`} to={`${meta.base}/${item.id}`}>
                        <div className="list-row-main">
                          <span className="list-row-kicker">
                            {meta.label} #{item.id}
                          </span>
                          <strong>{truncate(title, 70)}</strong>
                          <small>{formatDateTime(item.createdAt)}</small>
                        </div>
                        <div className="list-row-side">
                          {item.priority ? (
                            <span className={`badge badge-${tonePriority(item.priority)}`}>
                              {labelPriority(item.priority)}
                            </span>
                          ) : null}
                          <StatusBadge status={item.status} />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <div className="dashboard-col">
              {data.news && data.news.length > 0 ? (
                <section className="card">
                  <div className="card-header">
                    <h2>Últimos comunicados</h2>
                    <Link className="link-more" to="/admin/comunicados">
                      Ver todos
                    </Link>
                  </div>
                  <div className="list-rows">
                    {data.news.map((item) => (
                      <Link className="list-row" key={item.id} to={`/admin/comunicados/${item.id}`}>
                        <div className="list-row-main">
                          <span className="list-row-kicker">
                            {labelNewsCategory(item.category)} · {formatDateTime(item.publishedAt ?? item.createdAt)}
                          </span>
                          <strong>{truncate(item.title, 70)}</strong>
                        </div>
                        <div className="list-row-side">
                          <StatusBadge status={item.status} />
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}

              {data.visitors && data.visitors.length > 0 ? (
                <section className="card">
                  <div className="card-header">
                    <h2>Invitados recientes</h2>
                    <Link className="link-more" to="/admin/invitados">
                      Ver todos
                    </Link>
                  </div>
                  <div className="list-rows">
                    {data.visitors.map((visitor) => (
                      <div className="list-row" key={visitor.id}>
                        <div className="list-row-main">
                          <span className="list-row-kicker">
                            {visitor.visitDate} · {visitor.propertyCode ?? 'Sin propiedad'}
                          </span>
                          <strong>{visitor.fullName}</strong>
                        </div>
                        <div className="list-row-side">
                          <StatusBadge status={visitor.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {data.audit && data.audit.length > 0 ? (
                <section className="card">
                  <div className="card-header">
                    <h2>Actividad reciente</h2>
                    <Link className="link-more" to="/admin/auditoria">
                      Ver auditoría
                    </Link>
                  </div>
                  <div className="list-rows">
                    {data.audit.map((log) => (
                      <div className="list-row" key={log.id}>
                        <div className="list-row-main">
                          <span className="list-row-kicker">
                            {log.module} · {formatDateTime(log.createdAt)}
                          </span>
                          <strong>{truncate(log.description, 70)}</strong>
                        </div>
                        <div className="list-row-side">
                          <span className="muted small">
                            {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'Sistema'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          </div>

          {stats.length === 0 && latestCases.length === 0 ? (
            <section className="card">
              <p className="muted">
                Tu cuenta no tiene módulos habilitados en este panel. Revisa tus permisos con el
                administrador.
              </p>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
